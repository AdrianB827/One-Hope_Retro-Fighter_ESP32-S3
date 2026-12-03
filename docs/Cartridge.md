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
3. Open `firmware/one-hope-cartridge/one-hope-cartridge.ino` with its accompanying `partitions.csv`. The sketch partition table supplies a LittleFS-compatible partition at `0x610000`. Upload the sketch with its onboard RGB settings.
4. Upload the full `data/` folder with the **LittleFS uploader** plugin (arduino-littlefs-upload). Close Serial Monitor and choose `Ctrl+Shift+P → Upload LittleFS to Pico/ESP8266/ESP32`. This installs the page and the four tracks in `data/music/`.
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
| big screen → cartridge | `@<id> <json>` (deliver to that phone) |
| any → cartridge | `GET /cartridge.json` → chip, Wi-Fi, phones, messages relayed (shown on the big screen) |

Retro Fighter on the cartridge: play it with **Play Here** on the big screen (turn-based, one device). Online Retro Fighter stays on the Node/Cloud server.

## Onboard lighting and the bench check

The cartridge streams menu, selection, battle and victory music from its own flash. The files in `data/music/` are full-length stereo MP3s encoded at 80 kb/s and 32 kHz from the corresponding originals in `audio/`. The standalone Android package includes the originals for offline play. Sound effects are synthesized on the phone.

The cartridge game page discovers the board through `/cartridge.json` and sends ordered state changes on `/light`. The local engine drives same-screen and CPU games. For network play the party referee (or host player without a screen) and the P1 browser for a server-authoritative fighter match translate shared snapshots. Other players do not publish competing results. The board renders at most one LED frame per 16 ms while continuing to service the network.

The Android cartridge launcher opens the same game over the board network. Download and flash the matching sketch and LittleFS page together. A public HTTPS game or bundled offline page has no automatic path to a private board. An HTTP LAN host with a route to the board can set the lighting socket in Options. Use cartridge mode for the class demo.

Connect USB-C to the COM/UART port with a data cable. After flashing, open Serial Monitor at 115200 and send a lowercase **t**. Expect one second each of red, green and blue, followed by the normal indicator. The starting settings are GPIO48, GRB, 800 kHz and 77/255 brightness. If the pixel stays dark, confirm the exact board revision and its schematic (DevKitC-1 v1.1 uses GPIO38). If the pixel responds with permuted colors, change LED_ORDER to match the observed sequence, recompile and repeat. Color order and pin are confirmed only after observation on the actual board.

On December 1, 2026, the project board on COM5 booted with the game page in LittleFS. The team observed the square onboard LED display red, then green, then blue. This confirms GPIO48 and GRB on this cartridge.

Test the blue waiting pulse, green connection flashes and blue menu with no game running. Then test both versus winners, a CPU defeat, a party result, unplugged-client recovery and a new match. During a running party game the screen should show the remaining players while the LED reports a lost connection. Check brightness and radio performance again with the printed lid closed.
