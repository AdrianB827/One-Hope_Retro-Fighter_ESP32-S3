import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { networkInterfaces } from 'node:os';
import { Match, MatchError } from './match.js';
import { attachPartyHub } from './party-hub.js';
import { rules } from './rules.js';

const publicFiles = new Map([
  ['/', ['web/index.html', 'text/html; charset=utf-8']],
  ['/play', ['web/index.html', 'text/html; charset=utf-8']],
  ['/play/', ['web/index.html', 'text/html; charset=utf-8']],
  ['/diagnostics', ['server/public/index.html', 'text/html; charset=utf-8']],
  ['/shared/combat.cjs', ['shared/combat.cjs', 'text/javascript; charset=utf-8']],
  ['/assets/battle-background.png', ['assets/battle-background.png', 'image/png']],
]);
for (const name of readdirSync(new URL('../../audio/', import.meta.url))) {
  if (name.endsWith('.mp3')) publicFiles.set(`/audio/${name}`, [`audio/${name}`, 'audio/mpeg']);
}
for (const name of readdirSync(new URL('../../assets/party-art/', import.meta.url))) {
  const mime = name.endsWith('.png') ? 'image/png' : name.endsWith('.webp') ? 'image/webp' : null;
  if (mime) publicFiles.set(`/assets/party-art/${name}`, [`assets/party-art/${name}`, mime]);
}
async function readBody(req) {
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] ?? '')) {
    throw new MatchError('json_required', 415);
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 8192) throw new MatchError('body_too_large', 413);
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString());
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw Error();
    return body;
  } catch { throw new MatchError('invalid_json', 400); }
}

export function createHost({ party, ...matchOptions } = {}) {
  const match = new Match(matchOptions);
  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json');
    const send = (status, data) => { res.writeHead(status); res.end(JSON.stringify(data)); };
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      let decoded;
      try { decoded = decodeURIComponent(path); } catch { throw new MatchError('invalid_path', 400); }
      if (req.method === 'GET' && publicFiles.has(decoded)) {
        const [file, mime] = publicFiles.get(decoded);
        const content = readFileSync(new URL(`../../${file}`, import.meta.url));
        res.setHeader('Content-Type', mime);
        res.end(content); return;
      }
      // Read the body before authentication so timeout/revision checks use current state.
      const body = req.method === 'POST' ? await readBody(req) : null;
      if (req.method === 'POST' && path === '/join') { send(201, match.join()); return; }
      const player = match.authenticate(req.headers.authorization?.replace(/^Bearer /, ''));
      if (req.method === 'GET' && path === '/state') send(200, match.state());
      else if (req.method === 'POST' && path === '/command') send(200, match.command(player, body));
      else if (req.method === 'POST' && path === '/leave') {
        match.disconnect(player); send(200, match.state());
      } else if (req.method === 'POST' && path === '/reset') {
        if (!['finished', 'disconnected'].includes(match.phase)) throw new MatchError('match_in_progress');
        if (body.matchId !== match.matchId || body.expectedRevision !== match.revision) {
          throw new MatchError('stale_revision');
        }
        match.reset(); send(200, match.state());
      } else throw new MatchError('not_found', 404);
    } catch (error) {
      if (error instanceof MatchError) send(error.status, { error: { code: error.code } });
      else { console.error(error); send(500, { error: { code: 'internal_error' } }); }
    }
  });
  const timer = setInterval(() => match.expire(), 1000);
  timer.unref();
  server.on('close', () => clearInterval(timer));
  const partyHub = attachPartyHub(server, party);
  return { server, match, partyHub };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 8080);
  const host = process.env.HOST ?? '0.0.0.0';
  // RULESET=xslash keeps the original one-move X-Slash fixture for regression checks.
  const { server, partyHub } = createHost(process.env.RULESET === 'xslash' ? { rules } : undefined);
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => {
    partyHub.close(); server.close(); server.closeAllConnections();
  });
  server.listen(port, host, () => {
    const actualPort = server.address().port;
    console.log(`Party hub + Retro Fighter: http://localhost:${actualPort}`);
    console.log(`Diagnostics: http://localhost:${actualPort}/diagnostics`);
    if (host === '0.0.0.0') for (const addresses of Object.values(networkInterfaces())) {
      for (const address of addresses ?? []) if (address.family === 'IPv4' && !address.internal) {
        console.log(`LAN client: http://${address.address}:${actualPort}`);
      }
    }
  });
}
