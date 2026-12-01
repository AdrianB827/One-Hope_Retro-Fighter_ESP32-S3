# The One Hope cartridge (ESP32-S3)

**The cartridge is the hub.** It makes the Wi-Fi, serves the game to every phone, carries every tap, joystick move and game state between up to 4 phones and the big screen (~33 updates/s in the fast games), and drives the RGB light. The big screen's browser runs the game rules (the same `party/party-rules.js` the tests use). Unplug the cartridge and the party stops.

```
 phones (2–4)  ──Wi-Fi──►  ONE HOPE CARTRIDGE (ESP32-S3)  ◄──Wi-Fi──  big screen (laptop / TV)
   buttons only            • Wi-Fi network OneHope-XXXX              • shows the game
                           • captive portal (page pops up)           • runs the rules (referee)
                           • serves the game from flash
                           • WebSocket hub /ws (relays everything)
                           • RGB light
```

## Flash it (Arduino IDE 2)
1. Board manager: **esp32 by Espressif**. Board: **ESP32S3 Dev Module**; Flash Size **16MB**; Partition **16M Flash (3MB APP/9.9MB FATFS)**; PSRAM **OPI PSRAM**.
2. Library manager: **ESP Async WebServer** and **Async TCP** (both by ESP32Async), **Adafruit NeoPixel**.
3. Open `firmware/one-hope-cartridge/one-hope-cartridge.ino`. Set `LED_PIN` to the external RGB data pin (48 = onboard RGB). Upload.
4. Upload the game page: install the **LittleFS uploader** plugin (arduino-littlefs-upload), close Serial Monitor, then `Ctrl+Shift+P → Upload LittleFS to Pico/ESP8266/ESP32`. It sends `data/index.html.gz`.
5. Serial Monitor (115200) prints `One Hope cartridge ready: Wi-Fi OneHope-XXXX / letsplay`.

GitHub Actions compiles the firmware on every change (Actions → *Cartridge firmware*) and offers the `.bin` files as a download.

## Play
1. **Big screen:** join `OneHope-XXXX` (password `letsplay`) on a laptop, open http://192.168.4.1 → **Party · Phones** → **Use this device as the big screen**. It shows two QR codes and "HOSTED BY THE ONE HOPE CARTRIDGE · ESP32-S3".
2. **Phones:** scan QR 1 (joins the Wi-Fi), then QR 2 (opens the game) → type a name → Join. The Android app's **Join Cartridge** does both in one tap.
3. Player 1 picks a game; everyone taps Ready. The RGB light follows the game.

## Test without the board
```bash
cd server && npm ci && cd .. && node tools/cartridge-sim.mjs     # → http://localhost:8090
```
`tools/cartridge-sim.mjs` speaks the exact same relay protocol as the firmware.

## Relay protocol (firmware ↔ big screen)
| Direction | Message |
| --- | --- |
| phone → cartridge | normal party messages (`hello`, `pick`, `ready`, `tap`, `stick`, …), unchanged |
| big screen → cartridge | `{"t":"hello","role":"screen"}` → reply `{"t":"relay","ssid","pass","chip","players":[…]}` |
| cartridge → big screen | `{"t":"join","id","name"}` · `{"t":"msg","id","msg":{…}}` · `{"t":"left","id"}` |
| big screen → cartridge | `@<id> <json>` (deliver to that phone) · `!led #RRGGBB` |
| any → cartridge | `GET /cartridge.json` → chip, Wi-Fi, phones, messages relayed (shown on the big screen) |

Retro Fighter on the cartridge: play it with **Play Here** on the big screen (turn-based, one device). Online Retro Fighter stays on the Node/Cloud server.
