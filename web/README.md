# Integrated browser client

Imported from Mina's `feature/battle-layout` commit `36e8632`. The original interface, art, animation, character selection, and online session client are preserved. Combat configuration and engine now live in `shared/combat.cjs` and are shared with Nicholas's Node host.

Run `npm start` from `server`, then open `http://localhost:8080/play`. Two devices on the laptop's Wi-Fi can open `http://<laptop-ip>:8080/play`. Choose **Connect to Player** for online play or **Start Game** for a two-player same-screen match. No separate route patch is necessary. Same-origin audio files are served by the host. The browser and server require no internet during play.

Online mode supports all five fighters and all 20 current moves with provisional balance. It sends move choices through Match Protocol v1 and displays the server's HP, MP, effects, turn, and winner. Backstab randomness is rolled only on the host. Wait is available if no move is affordable. HP-consuming moves are disabled if their cost would defeat the actor. An interrupted match offers Reset Match.

Mina's legacy `development-xslash-v1` fallback remains supported. The default is now `development-roster-v1`, which uses the full roster including Mother's Rosaria. Edit shared configuration rather than maintaining independent browser/server balance tables.

Provisional extras include damage pacing, late-match healing suppression, and low-resource recovery. Same-screen Blood Pact remains local-only. Hidden passives and transformations from the evolving character specs are not implemented. These are development rules requiring Adrian's review.

Validation on November 30: the actual OnlineSession code completed a match against the HTTP host and reset it; all 19 server tests pass. Browser script syntax was checked. Native browser access failed during visual QA, so rendered desktop/mobile layout and click-through checks remain pending. ESP32 and physical-phone checks also remain pending.
