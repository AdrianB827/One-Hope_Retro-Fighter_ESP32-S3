import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:math';

import 'turn_test.dart';

const canHost = true;

String _token() {
  final random = Random.secure();
  return base64Url.encode(List.generate(12, (_) => random.nextInt(256)));
}

class TestHost {
  TestHost._(this._server, this._changed, this.urls);
  final HttpServer _server;
  final void Function() _changed;
  final List<String> urls;
  final game = TurnTest();
  final _session = _token();

  static Future<TestHost> start(void Function() changed) async {
    final interfaces = await NetworkInterface.list(
      type: InternetAddressType.IPv4,
    );
    final addresses = interfaces.expand((i) => i.addresses).toList();
    if (addresses.isEmpty) {
      throw StateError('Connect this phone to Wi-Fi first.');
    }
    final server = await HttpServer.bind(InternetAddress.anyIPv4, 0);
    final host = TestHost._(server, changed, [
      for (final a in addresses) 'http://${a.address}:${server.port}',
    ]);
    server.listen(host._handle);
    return host;
  }

  Timer? _expiry;
  Future<void>? _closing;
  Future<void> close() {
    _expiry?.cancel();
    return _closing ??= _server.close(force: true).then((_) {});
  }

  void changed() {
    if (game.winner != null) {
      _expiry ??= Timer(const Duration(seconds: 30), close);
    }
    _changed();
  }

  Future<void> _handle(HttpRequest request) async {
    final response = request.response;
    response.headers.set('Cache-Control', 'no-store');
    final path = request.uri.path;
    final guest = request.cookies.any(
      (c) => c.name == 'player' && c.value == _session,
    );
    var finish = false;
    try {
      if (request.method == 'GET' && path == '/') {
        response.headers.contentType = ContentType.html;
        response.write(_page);
      } else if (request.method == 'POST' &&
          request.headers.value('X-Turn-Test') == '1' &&
          path == '/join') {
        if (game.joined && !guest) {
          response.statusCode = 409;
          response.write('Both player slots are in use.');
        } else {
          game.joined = true;
          response.cookies.add(
            Cookie('player', _session)
              ..httpOnly = true
              ..sameSite = SameSite.strict
              ..path = '/',
          );
          _changed();
        }
      } else if (!guest) {
        response.statusCode = 403;
        response.write('Join as Player 2 first.');
      } else if (request.method == 'GET' && path == '/state') {
        response.headers.contentType = ContentType.json;
        response.write(jsonEncode(game.view(2)));
      } else if (request.method == 'POST' &&
          request.headers.value('X-Turn-Test') == '1' &&
          (path == '/move' || path == '/choose' || path == '/finish')) {
        final params = request.uri.queryParameters;
        if (path == '/finish' && game.winner != null) {
          finish = true;
          return;
        }
        final accepted = path == '/choose'
            ? game.choose(2, params['fighter'] ?? '')
            : path == '/move' &&
                  game.select(
                    2,
                    params['move'] ?? '',
                    int.tryParse(params['revision'] ?? '') ?? -1,
                  );
        if (!accepted) {
          response.statusCode = 409;
        } else {
          changed();
        }
      } else {
        response.statusCode = 404;
      }
    } finally {
      await response.close();
      if (finish) await close();
    }
  }
}

final _page =
    '''<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>One Hope: Retro Fighter</title>
<style>
body{font:1rem/1.5 system-ui;background:#f3f8ff;color:#122b49;max-width:32rem;margin:2rem auto;padding:0 1rem;text-align:center}
button{font:inherit;margin:.3rem;padding:.65rem 1rem;border:0;border-radius:.65rem;color:white;background:#0066cc}
button:disabled{background:#d8e3ed;color:#46576b}
table{width:100%;table-layout:fixed;background:white;border-collapse:collapse;margin:.6rem 0}
th,td{border:1px solid #c4d6eb;padding:.3rem}
</style>
<h1>Start Demo</h1><button id="join">Join as Player 2</button>
<section id="select" hidden><h2>Choose your fighter</h2>
${roster.map((f) => '<button data-fighter="${f.name}">${f.name}</button>').join()}
</section><section id="battle" hidden><h2 id="name"></h2><div id="tables"></div>
<p id="opponent"></p><p id="power"></p><div id="moves"></div><p id="action"></p></section>
<strong id="status" role="status"></strong>
<script>
const el = id => document.getElementById(id);
const post = path => fetch(path,{method:'POST',headers:{'X-Turn-Test':'1'}});
let revision = -1, finished = false, busy = false;
function table(values) {
  const t = document.createElement('table'), labels = t.insertRow(), numbers = t.insertRow();
  for (const [key,value] of Object.entries(values)) {
    const th = document.createElement('th'); th.textContent = key; labels.append(th);
    numbers.insertCell().textContent = value;
  }
  return t;
}
async function refresh() {
  const res = await fetch('/state',{cache:'no-store'});
  if (!res.ok) throw Error('Session ended.');
  const s = await res.json();
  if (finished || s.revision < revision) return;
  revision = s.revision;
  el('select').hidden = !!s.self; el('battle').hidden = !s.self;
  el('status').textContent = !s.self ? '' : s.status;
  if (!s.self) return;
  const f = s.self;
  el('name').textContent = f.name; el('power').textContent = 'First move · $demoPower '+f.attackType+' · $demoCost MP';
  el('tables').replaceChildren(table({HP:f.hp,MP:f.mp}),table(f.stats));
  el('opponent').textContent = s.opponent ? 'Opponent · '+s.opponent.name+' · HP '+s.opponent.hp : '';
  el('action').textContent = s.lastMove;
  el('moves').replaceChildren(...f.moves.map((move,i) => {
    const b = document.createElement('button'); b.textContent = move;
    b.disabled = i !== 0 || !s.active;
    b.onclick = () => submit('/move?revision='+revision+'&move='+encodeURIComponent(move));
    return b;
  }));
  if (s.finished) { finished = true; await post('/finish').catch(()=>{}); }
}
async function submit(path) {
  if (busy || finished) return;
  busy = true;
  try { await post(path); await refresh(); }
  catch { if (!finished) el('status').textContent = 'Connection lost. Check Wi-Fi.'; }
  finally { busy = false; }
}
async function poll() {
  if (!busy) {
    try { await refresh(); }
    catch { if (!finished) { el('status').textContent = 'Connection lost. Check Wi-Fi.'; el('moves').querySelectorAll('button').forEach(b=>b.disabled=true); } }
  }
  if (!finished) setTimeout(poll,700);
}
el('join').onclick = async () => {
  el('join').disabled = true;
  try {
    const r = await post('/join'); if (!r.ok) throw Error(await r.text());
    el('join').hidden = true; poll();
  } catch(e) { el('status').textContent = e.message; el('join').disabled = false; }
};
document.querySelectorAll('[data-fighter]').forEach(b=>b.onclick=()=>submit('/choose?fighter='+encodeURIComponent(b.dataset.fighter)));
</script></html>''';
