// Cartridge simulator: behaves exactly like firmware/one-hope-cartridge (same relay protocol), on a laptop.
// Use it to test the big-screen referee + phones without an ESP32:
//   cd server && npm ci && cd .. && node tools/cartridge-sim.mjs      → http://localhost:8090
// Open one window as the big screen (Party · Phones → Use this device as the big screen), others as phones.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(path.join(path.dirname(fileURLToPath(import.meta.url)), "../server/package.json"));
const { WebSocketServer } = require("ws");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT || 8090), SSID = "OneHope-SIM", PASS = "letsplay", MAX = 8;
let screen = null, relayed = 0; const phones = new Map();   // socket → {id, name, joined}
const safeId = s => typeof s === "string" && /^[A-Za-z0-9-]{1,40}$/.test(s);
const send = (ws, o) => { if (ws && ws.readyState === 1) ws.send(typeof o === "string" ? o : JSON.stringify(o)); };
const byId = id => [...phones].find(([, p]) => p.joined && p.id === id)?.[0];

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/cartridge.json") {
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    return res.end(JSON.stringify({ chip: "ESP32-S3 (simulator)", ssid: SSID, pass: PASS, phones: [...phones.values()].filter(p => p.joined).length, screen: !!screen, stations: phones.size + !!screen, uptime: Math.round(process.uptime()), heap: 0, relayed }));
  }
  if (url.pathname === "/" || url.pathname === "/index.html") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" });
    return fs.createReadStream(path.join(ROOT, "web/index.html")).pipe(res);
  }
  res.writeHead(302, { location: "/" }); res.end();
});
const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 16384 });
wss.on("connection", ws => {
  ws.on("message", (data, binary) => {
    if (binary) return;
    const text = data.toString();
    if (ws === screen && text[0] !== "{") {                    // "@<id> <json>" or "!led #RRGGBB"
      if (text.startsWith("@")) { const sp = text.indexOf(" "); const to = byId(text.slice(1, sp)); if (to) { send(to, text.slice(sp + 1)); relayed++; } }
      else if (text.startsWith("!led ")) process.env.SIM_LED_LOG && console.log("LED", text.slice(5));
      return;
    }
    let m; try { m = JSON.parse(text); } catch { return send(ws, { t: "error", code: "invalid_request" }); }
    if (m.t === "hello" && (m.role === "screen" || m.role === "phone-host")) {   // same as the firmware
      phones.delete(ws); screen = ws;
      return send(ws, { t: "relay", ssid: SSID, pass: PASS, chip: "ESP32-S3 (simulator)", players: [...phones.values()].filter(p => p.joined).map(({ id, name }) => ({ id, name })) });
    }
    if (ws === screen) return;
    if (m.t === "hello") {
      if (!safeId(m.id)) return send(ws, { t: "error", code: "invalid_request" });
      const old = byId(m.id); if (old && old !== ws) { phones.delete(old); old.close(); }
      if (!phones.has(ws) && phones.size >= MAX) { send(ws, { t: "error", code: "room_full" }); return ws.close(); }
      const p = { id: m.id, name: String(m.name || "").slice(0, 16), joined: true }; phones.set(ws, p);
      if (!screen) return send(ws, { t: "error", code: "no_screen" });
      return send(screen, { t: "join", id: p.id, name: p.name });
    }
    const p = phones.get(ws);
    if (!p?.joined) return send(ws, { t: "error", code: "not_joined" });
    if (m.t === "ping") return send(ws, { t: "pong" });
    if (!screen) return send(ws, { t: "error", code: "no_screen" });
    send(screen, `{"t":"msg","id":"${p.id}","msg":${text}}`); relayed++;
  });
  ws.on("close", () => {
    if (ws === screen) { screen = null; return; }
    const p = phones.get(ws); phones.delete(ws);
    if (p?.joined) send(screen, { t: "left", id: p.id });
  });
});
server.listen(PORT, () => console.log(`Cartridge simulator: http://localhost:${PORT}  (Wi-Fi ${SSID} / ${PASS})`));
