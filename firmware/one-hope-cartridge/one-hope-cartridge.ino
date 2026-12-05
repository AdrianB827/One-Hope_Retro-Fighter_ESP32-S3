/*
  One Hope — party cartridge firmware (ESP32-S3 N16R8)

  What the cartridge does (option B, "the cartridge is the hub"):
    1. Makes its own Wi-Fi network  OneHope-XXXX  (password: letsplay). No router or internet needed.
    2. Captive portal: any phone that joins gets the game page popped up automatically.
    3. Serves the whole game (one file, gzip) from flash (LittleFS) to every phone and the big screen.
    4. Runs the live WebSocket hub at /ws that carries every tap, joystick move and game state between
       up to 4 phones and the big screen (~33 updates/second in the fast games).
    5. Drives the RGB light from the game (character turns, outcomes, and connectivity).

  The game rules run in the big screen's browser (the "referee"), using the same party/party-rules.js
  file the Node server and the tests use. Unplug the cartridge and the party stops: no Wi-Fi, no hub.

  Relay protocol (see docs/Cartridge.md):
    phone  → cartridge : the normal party messages (hello, pick, ready, tap, stick, …) — unchanged
    cartridge → screen : {"t":"join","id","name"}  {"t":"msg","id","msg":{…}}  {"t":"left","id"}
    screen → cartridge : "@<id> <json>"  (send <json> to one phone)
    screen hello       : {"t":"hello","role":"screen"}  →  cartridge replies {"t":"relay",…}

  Libraries (Arduino Library Manager): "ESP Async WebServer" + "Async TCP" (ESP32Async), "Adafruit NeoPixel".
  Board: ESP32S3 Dev Module, Flash 16MB, use the sketch partitions.csv (3MB APP/9.875MB LittleFS),
         PSRAM "OPI PSRAM". Upload the data/ folder with the LittleFS uploader (docs/Cartridge.md).
*/
#include <WiFi.h>
#include <esp_wifi.h>
#include <DNSServer.h>
#include <LittleFS.h>
#include <AsyncTCP.h>
#include <ESPAsyncWebServer.h>
#include <Adafruit_NeoPixel.h>
#include "GameLight.h"

// ---------- settings Adrian may change ----------
#define WIFI_PASS        "letsplay"
#define LED_PIN          48      // Candidate for v1.0; v1.1 uses 38. Confirm on this board.
#define LED_ORDER        NEO_GRB
#define LED_COUNT        1
#define LED_BRIGHTNESS   77      // 0-255
#define MAX_PHONES       8       // sockets: 4 players + reconnects + spare
// ------------------------------------------------

static const byte DNS_PORT = 53;
DNSServer dns;
AsyncWebServer server(80);
AsyncWebSocket ws("/ws");
Adafruit_NeoPixel led(LED_COUNT, LED_PIN, LED_ORDER + NEO_KHZ800);

String ssid;
uint32_t screenClient = 0;                 // the referee (big screen) websocket id, 0 = none
struct Phone { uint32_t client; String id; String name; bool joined; };
Phone phones[MAX_PHONES];
uint32_t relayed = 0, bootMs = 0;

// ---------------- helpers ----------------
static bool safeId(const String &s) {          // ids are short [A-Za-z0-9-]; keeps the JSON we build safe
  if (s.length() == 0 || s.length() > 40) return false;
  for (char c : s) if (!isalnum((unsigned char)c) && c != '-') return false;
  return true;
}
static String jsonEsc(const String &s) {
  String o; o.reserve(s.length() + 2);
  for (char c : s) { if (c == '"' || c == '\\') o += '\\'; if ((unsigned char)c >= 0x20) o += c; }
  return o;
}
// tiny field reader for the few flat fields we need from phone messages ("t", "id", "name", "role")
static String field(const String &msg, const char *key) {
  String k = String("\"") + key + "\"";
  int i = msg.indexOf(k); if (i < 0) return "";
  i = msg.indexOf(':', i + k.length()); if (i < 0) return "";
  i++; while (i < (int)msg.length() && msg[i] == ' ') i++;
  if (i >= (int)msg.length() || msg[i] != '"') return "";
  int j = i + 1; String out;
  while (j < (int)msg.length() && msg[j] != '"') { if (msg[j] == '\\' && j + 1 < (int)msg.length()) j++; out += msg[j++]; }
  return out;
}
static Phone *byClient(uint32_t c) { for (auto &p : phones) if (p.client == c) return &p; return nullptr; }
static Phone *byId(const String &id) { for (auto &p : phones) if (p.client && p.id == id) return &p; return nullptr; }
static void toScreen(const String &s) { if (screenClient && ws.client(screenClient)) ws.text(screenClient, s); }
// One writer owns a game until release or disconnect. Network callbacks change
// logical state only. The main loop is the sole writer to the physical pixel.
AsyncWebSocket lightSocket("/light");
GameLight light;
portMUX_TYPE lightLock = portMUX_INITIALIZER_UNLOCKED;
uint32_t lightOwner = 0;
bool hardwareFault = false;
bool relayFault = false;
uint32_t relayFaultAt = 0;
static void refreshRelayLight() {
  bool waiting = false;
  for (const auto &phone : phones) if (phone.joined && phone.client) waiting = true;
  portENTER_CRITICAL(&lightLock);
  bool missing = waiting && !screenClient;
  if (missing && !relayFault) relayFaultAt = millis();
  if (!missing && relayFault && screenClient && !light.fault) light.connection(false,millis());
  relayFault = missing;
  portEXIT_CRITICAL(&lightLock);
}

static void lightEvent(AsyncWebSocket *, AsyncWebSocketClient *client, AwsEventType type,
                       void *arg, uint8_t *data, size_t len) {
  const uint32_t id = client->id(), now = millis();
  if (type == WS_EVT_DISCONNECT) {
    portENTER_CRITICAL(&lightLock);
    if (lightOwner == id) { lightOwner = 0; light.connection(true, now); }
    portEXIT_CRITICAL(&lightLock);
    return;
  }
  if (type != WS_EVT_DATA || len > 24) return;
  auto *frame = static_cast<AwsFrameInfo *>(arg);
  if (!frame->final || frame->index || frame->len != len || frame->opcode != WS_TEXT) return;
  char command[25] = {}; memcpy(command, data, len);
  char *space = strchr(command, ' ');
  uint32_t rgb = 0; LightMode mode = LightMode::Menu;
  if (space) {
    *space++ = 0;
    if (strlen(space) != 6 || strspn(space,"0123456789abcdefABCDEF") != 6) return;
    rgb = strtoul(space,nullptr,16);
    if (!strcmp(command,"active")) mode = LightMode::Active;
    else if (!strcmp(command,"win")) mode = LightMode::Win;
    else if (!strcmp(command,"loss")) mode = LightMode::Loss;
    else return;
  }
  portENTER_CRITICAL(&lightLock);
  const bool busy = lightOwner && lightOwner != id && space;
  if (space && (!lightOwner || lightOwner == id)) {
    if (!lightOwner) {
      light.set(LightMode::Menu, 0x0000FF, now);
      light.connection(false,now); lightOwner = id;
    }
    light.set(mode,rgb,now);
  } else if (lightOwner == id) {
    if (!strcmp(command,"release")) {
      lightOwner = 0; light.fault = false; light.set(LightMode::Menu,0x0000FF,now);
    } else if (!strcmp(command,"fault")) light.connection(true,now);
    else if (!strcmp(command,"ok") && light.fault) light.connection(false,now);
  }
  portEXIT_CRITICAL(&lightLock);
  if (busy) client->close(); // publisher retries with its current snapshot
}
static void tickLight() {
  static uint32_t last=0, previous=0xFFFFFFFF, testAt=0;
  static bool testing=false;
  static unsigned stations=0;
  uint32_t now=millis();
  if (now-last < 16) return;
  last=now;
  if (Serial.available() && Serial.read()=='t') { testAt=now; testing=true; }
  // Station changes are infrequent. Keep radio queries off the animation clock.
  static uint32_t stationCheckAt = 0;
  unsigned count = stations;
  if (now - stationCheckAt >= 250) {
    stationCheckAt = now;
    count = WiFi.softAPgetStationNum();
  }
  portENTER_CRITICAL(&lightLock);
  if (stations != count) {
    if (!lightOwner) light.set(count ? LightMode::Menu : LightMode::Standby,0x0000FF,now);
    if (count > stations && (!lightOwner || !light.fault)) light.connection(false,now);
    stations=count;
  }
  uint32_t rgb=relayFault ? (GameLight::doubleFlash((now-relayFaultAt)%2000) ? 0xFF0000 : 0) : light.sample(now);
  portEXIT_CRITICAL(&lightLock);
  if (hardwareFault) rgb=GameLight::doubleFlash(now%2000) ? 0xFF0000 : 0;
  if (testing) {
    const uint32_t elapsed=now-testAt;
    if (elapsed<3000) rgb=elapsed<1000 ? 0xFF0000 : elapsed<2000 ? 0x00FF00 : 0x0000FF;
    else testing=false;
  }
  if (rgb!=previous) { led.setPixelColor(0,rgb); led.show(); previous=rgb; }
}
static void phoneError(uint32_t c, const char *code) { ws.text(c, String("{\"t\":\"error\",\"code\":\"") + code + "\"}"); }

// ---------------- websocket ----------------
static void onPhoneText(AsyncWebSocketClient *client, const String &msg) {
  const String t = field(msg, "t");
  Phone *p = byClient(client->id());

  const String role = t == "hello" ? field(msg, "role") : "";
  if (t == "hello" && (role == "screen" || role == "phone-host")) {           // the big screen becomes the referee
    if (screenClient && screenClient != client->id()) { phoneError(client->id(), "screen_in_use"); client->close(); return; }
    if (p) { p->client = 0; }
    screenClient = client->id();
    refreshRelayLight();
    String roster = "[";
    bool first = true;
    for (auto &q : phones) if (q.client && q.joined) { roster += String(first ? "" : ",") + "{\"id\":\"" + q.id + "\",\"name\":\"" + jsonEsc(q.name) + "\"}"; first = false; }
    roster += "]";
    client->text(String("{\"t\":\"relay\",\"ssid\":\"") + ssid + "\",\"pass\":\"" WIFI_PASS "\",\"chip\":\"ESP32-S3\",\"players\":" + roster + "}");
    return;
  }
  if (client->id() == screenClient) return;                       // screen text handled in onScreenText

  if (t == "hello") {
    const String id = field(msg, "id");
    if (!safeId(id)) { phoneError(client->id(), "invalid_request"); return; }
    Phone *old = byId(id); if (old && old->client != client->id()) { ws.close(old->client); old->client = 0; }
    if (!p) { for (auto &q : phones) if (!q.client) { p = &q; break; } }
    if (!p) { phoneError(client->id(), "room_full"); client->close(); return; }
    p->client = client->id(); p->id = id; p->name = field(msg, "name").substring(0, 16); p->joined = true;
    refreshRelayLight();
    if (!screenClient) { phoneError(client->id(), "no_screen"); return; }
    toScreen(String("{\"t\":\"join\",\"id\":\"") + id + "\",\"name\":\"" + jsonEsc(p->name) + "\"}");
    return;
  }
  if (!p || !p->joined) { phoneError(client->id(), "not_joined"); return; }
  if (t == "ping") { client->text("{\"t\":\"pong\"}"); return; }
  if (!screenClient) { phoneError(client->id(), "no_screen"); return; }
  // forward the phone's message to the referee untouched (no re-parsing on the chip)
  toScreen(String("{\"t\":\"msg\",\"id\":\"") + p->id + "\",\"msg\":" + msg + "}");
  relayed++;
}

static void onScreenText(const String &msg) {
  if (msg.startsWith("@")) {                                      // "@<id> <json>": deliver to one phone
    int sp = msg.indexOf(' '); if (sp < 2) return;
    Phone *p = byId(msg.substring(1, sp));
    if (p && ws.client(p->client) && ws.client(p->client)->canSend()) { ws.text(p->client, msg.substring(sp + 1)); relayed++; }
    return;
  }

}

static void onEvent(AsyncWebSocket *, AsyncWebSocketClient *client, AwsEventType type, void *arg, uint8_t *data, size_t len) {
  if (type == WS_EVT_CONNECT) { client->client()->setNoDelay(true); return; }   // LAG FIX: send each tiny game message now, don't batch (Nagle)
  if (type == WS_EVT_DISCONNECT) {
    if (client->id() == screenClient) { screenClient = 0; refreshRelayLight();
      for (auto &q : phones) if (q.client && q.joined) phoneError(q.client, "no_screen");
      return; }
    Phone *p = byClient(client->id());
    if (p) { toScreen(String("{\"t\":\"left\",\"id\":\"") + p->id + "\"}"); p->client = 0; p->joined = false; refreshRelayLight(); }
    return;
  }
  if (type != WS_EVT_DATA) return;
  AwsFrameInfo *info = (AwsFrameInfo *)arg;
  if (info->opcode != WS_TEXT && info->opcode != WS_CONTINUATION) return;
  // big snapshots can arrive in pieces: collect them per client until the frame is complete
  static uint32_t bufClient[MAX_PHONES + 2]; static String buf[MAX_PHONES + 2];
  int slot = -1;
  for (int i = 0; i < MAX_PHONES + 2; i++) if (bufClient[i] == client->id()) { slot = i; break; }
  if (slot < 0) for (int i = 0; i < MAX_PHONES + 2; i++) if (!bufClient[i] || !ws.client(bufClient[i])) { slot = i; bufClient[i] = client->id(); buf[i] = ""; break; }
  if (slot < 0) return;
  if (info->index == 0) buf[slot] = "";
  if (buf[slot].length() + len > 16384) { buf[slot] = ""; return; }      // drop anything absurdly large
  for (size_t i = 0; i < len; i++) buf[slot] += (char)data[i];
  if (!(info->final && info->index + len == info->len)) return;
  String msg = buf[slot]; buf[slot] = "";
  if (msg.length() == 0) return;
  if (client->id() == screenClient && msg[0] != '{') onScreenText(msg);
  else onPhoneText(client, msg);
}

// ---------------- setup / loop ----------------
void setup() {
  Serial.begin(115200);
  bootMs = millis();
  led.begin(); led.setBrightness(LED_BRIGHTNESS); led.clear(); led.show();

  WiFi.mode(WIFI_AP);
  uint8_t mac[6]; WiFi.softAPmacAddress(mac);
  char name[20]; snprintf(name, sizeof(name), "OneHope-%02X%02X", mac[4], mac[5]);
  ssid = name;
  WiFi.softAPConfig(IPAddress(192, 168, 4, 1), IPAddress(192, 168, 4, 1), IPAddress(255, 255, 255, 0));
  hardwareFault = !WiFi.softAP(ssid.c_str(), WIFI_PASS, 6, 0, 8);
  WiFi.setTxPower(WIFI_POWER_19_5dBm);
  // LAG FIX: the ESP32 radio naps between packets by default (modem power save), which adds
  // ~100-200 ms to every hop. A game hub stays awake. Costs battery, not a problem on USB power.
  WiFi.setSleep(false);
  esp_wifi_set_ps(WIFI_PS_NONE);
  dns.start(DNS_PORT, "*", IPAddress(192, 168, 4, 1));                       // every hostname → the cartridge

  if (!LittleFS.begin(false) || !LittleFS.exists("/index.html.gz")) {
    hardwareFault = true;
    Serial.println("LittleFS game page unavailable");
  } else {
    File page = LittleFS.open("/index.html.gz");
    Serial.printf("Cartridge game page: %u bytes\n", (unsigned)page.size());
  }

  lightSocket.onEvent(lightEvent); server.addHandler(&lightSocket);
  ws.onEvent(onEvent);
  server.addHandler(&ws);
  // what the page asks to show the cartridge badge and the Wi-Fi QR code
  server.on("/cartridge.json", HTTP_GET, [](AsyncWebServerRequest *r) {
    int n = 0; for (auto &p : phones) if (p.client && p.joined) n++;
    String j = String("{\"chip\":\"ESP32-S3\",\"ssid\":\"") + ssid + "\",\"pass\":\"" WIFI_PASS "\",\"phones\":" + n +
               ",\"screen\":" + (screenClient ? "true" : "false") + ",\"stations\":" + WiFi.softAPgetStationNum() +
               ",\"uptime\":" + (millis() - bootMs) / 1000 + ",\"heap\":" + ESP.getFreeHeap() + ",\"relayed\":" + relayed + "}";
    AsyncWebServerResponse *res = r->beginResponse(200, "application/json", j);
    res->addHeader("Cache-Control", "no-store"); r->send(res);
  });
  // the game page (gzip in flash; the browser unzips it)
  server.on("/", HTTP_GET, [](AsyncWebServerRequest *r) {
    AsyncWebServerResponse *res = r->beginResponse(LittleFS, "/index.html.gz", "text/html");
    res->addHeader("Content-Encoding", "gzip"); res->addHeader("Cache-Control", "no-cache"); r->send(res);
  });
  for (const char *path : {"/music/menu.mp3", "/music/select.mp3", "/music/battle.mp3", "/music/victory.mp3"}) {
    server.on(path, HTTP_GET, [path](AsyncWebServerRequest *request) {
      if (!LittleFS.exists(path)) { request->send(404); return; }
      auto *response = request->beginResponse(LittleFS, path, "audio/mpeg");
      response->addHeader("Cache-Control", "public, max-age=86400");
      request->send(response);
    });
  }
  // captive-portal checks from Android / iOS / Windows → open the game
  // Serve a small sign-in page directly to captive-network assistants.
  auto portal = [](AsyncWebServerRequest *r) {
    auto *response = r->beginResponse(200, "text/html; charset=utf-8",
      "<!doctype html><meta name='viewport' content='width=device-width,initial-scale=1'>"
      "<title>One Hope</title><h1>One Hope</h1><p>You are connected to the cartridge.</p>"
      "<p><a href='http://192.168.4.1/?join'>Open Party Mode</a></p>"
      "<p>You can also open http://192.168.4.1/ in Safari or Chrome.</p>");
    response->addHeader("Cache-Control", "no-store");
    r->send(response);
  };
  for (const char *path : {"/generate_204", "/gen_204", "/hotspot-detect.html", "/library/test/success.html", "/ncsi.txt", "/connecttest.txt", "/fwlink", "/redirect"})
    server.on(path, HTTP_ANY, portal);
  server.onNotFound([](AsyncWebServerRequest *r) { r->redirect("http://192.168.4.1/"); });
  server.begin();

  Serial.println("LED channel check: send t for red, green, blue (one second each).");
  Serial.printf("One Hope cartridge ready: Wi-Fi %s / %s  ->  http://192.168.4.1/\n", ssid.c_str(), WIFI_PASS);
}

void loop() {
  tickLight();
  dns.processNextRequest();
  static uint32_t last = 0;
  if (millis() - last > 1000) { last = millis(); ws.cleanupClients(MAX_PHONES + 2); lightSocket.cleanupClients(); }
}
