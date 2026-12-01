// Demo-only party hub for recording the ad (Nic owns the real one).
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { WebSocketServer } from "ws";
import { PartyRoom } from "/home/claude/one-hope_retro-fighter_esp32-s3/party/party-rules.js";
const ROOT = "/home/claude/one-hope_retro-fighter_esp32-s3/web";
const room = new PartyRoom(); room.random = () => 0.1;
const srv = http.createServer((q, r) => { const f = path.join(ROOT, q.url === "/" ? "index.html" : q.url.split("?")[0]); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": f.endsWith(".html") ? "text/html" : "application/octet-stream" }); r.end(d); }); });
const wss = new WebSocketServer({ server: srv, path: "/ws" }); const socks = new Map();
const push = () => { for (const [ws, id] of socks) if (ws.readyState === 1) ws.send(JSON.stringify(room.snapshot(id))); };
wss.on("connection", ws => {
  ws.on("message", raw => { let m; try { m = JSON.parse(raw); } catch { return; } const id = socks.get(ws);
    try { if (m.t === "hello") { socks.set(ws, m.id); room.join(m.id, m.name || ""); }
      else if (m.t === "pick") room.pick(id, m.game); else if (m.t === "ready") room.ready(id); else if (m.t === "leave") room.leave(id); else if (id) room.input(id, m); }
    catch (e) { ws.send(JSON.stringify({ t: "error", code: e.code || "invalid_request" })); } push(); });
  ws.on("close", () => { const id = socks.get(ws); socks.delete(ws); if (id) { room.disconnect(id); push(); } });
});
setInterval(() => { if (room.tick()) push(); }, 20);
srv.listen(8099, () => console.log("demo hub on 8099"));
