# Public One Hope server (Google Cloud Run)

**Live:** <https://one-hope-43012481156.us-central1.run.app> (project `dsproject-508818`, region `us-central1`). Redeploy after new pushes: open Cloud Shell and run `cd ~/onehope && git pull -q && bash tools/cloudrun.sh` (first time only: `bash tools/cloudrun-setup.sh`).

Runs the same Node server Nic built (game page, online Retro Fighter, party hub on `/ws`) at a public HTTPS address, so anyone can play from anywhere — no cartridge or shared Wi-Fi needed.

## Deploy (about 5 minutes, from the browser)

1. Open **Google Cloud Shell**: <https://shell.cloud.google.com> (signed in to the Google account that owns the project).
2. Paste, replacing `YOUR_PROJECT_ID`:

```bash
git clone -b feature/party-pack https://github.com/AdrianB827/One-Hope_Retro-Fighter_ESP32-S3.git onehope && cd onehope
gcloud config set project YOUR_PROJECT_ID
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
gcloud run deploy one-hope --source . --region us-central1 --allow-unauthenticated \
  --max-instances 1 --min-instances 0 --session-affinity --timeout 3600 --cpu 1 --memory 512Mi
```

3. Answer **Y** if it asks to create an Artifact Registry repository. When it finishes it prints a **Service URL** like `https://one-hope-abc123-uc.a.run.app`. That's the public game.

## Play

- **Browser (any phone or laptop):** open the Service URL. **Play** = same screen; **Join Party** = two devices against each other.
- **Android app:** on the start screen open **ONLINE / LAPTOP SERVER**, paste the Service URL (or just `one-hope-abc123-uc.a.run.app`) and tap **GO**. The app remembers it.

## Update after new pushes

### Play on a shared Wi-Fi network with a computer as the host

1. On the computer, install Node.js 22 or newer. From the repository folder run `npm ci --prefix server` once, then `npm start --prefix server` each time you host.
2. Open the **LAN client** address printed by the server on the computer itself. Choose the address for the Wi-Fi network the phones joined. Opening that address on the computer makes its invite QR code point the phones to the computer.
3. Choose **Party Mode**, then **Use this device as the big screen**. On each phone, scan the QR code or open the same LAN address and join as a player. If Windows prompts for network access, allow the server on your trusted private network.
4. Player one picks the game and both players press **Ready**. For Retro Fighter, each phone then locks in a fighter. Keep the server terminal open throughout play. The cartridge is optional for this setup.

### Redeploy the public service

```bash
cd ~/onehope && git pull && gcloud run deploy one-hope --source . --region us-central1
```

## Why these settings

- `--max-instances 1`: matches and party rooms live in the server's memory, so every player must reach the same instance.
- `--timeout 3600`: WebSocket connections (party games) may stay open up to an hour; the client reconnects after that.
- `--min-instances 0`: costs nothing when nobody is playing (the first visit after a quiet period takes a few seconds to wake up, and any unfinished game is cleared). Use `--min-instances 1` before a demo to keep it warm (small daily cost).

## Limits

- **One room per game:** one party room (2 players) and one Retro Fighter match (2 players) at a time, for everyone on the internet. A third player gets "room full".
- No accounts or passwords: anyone with the link can join an open seat.
- The LED forwarding (`LED_URL`) is off; LED colors are only logged.
