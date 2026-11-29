import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { networkInterfaces } from 'node:os';
import { Match, MatchError } from './match.js';

const page = readFileSync(new URL('../public/index.html', import.meta.url));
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

export function createHost(options) {
  const match = new Match(options);
  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json');
    const send = (status, data) => { res.writeHead(status); res.end(JSON.stringify(data)); };
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      if (req.method === 'GET' && path === '/') {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(page); return;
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
  return { server, match };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 8080);
  const host = process.env.HOST ?? '0.0.0.0';
  const { server } = createHost();
  server.listen(port, host, () => {
    const actualPort = server.address().port;
    console.log(`Development match host: http://localhost:${actualPort}`);
    if (host === '0.0.0.0') for (const addresses of Object.values(networkInterfaces())) {
      for (const address of addresses ?? []) if (address.family === 'IPv4' && !address.internal) {
        console.log(`LAN client: http://${address.address}:${actualPort}`);
      }
    }
  });
}
