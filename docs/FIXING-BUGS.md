# Found a bug? How to fix it

Everything lives in this repo (branch `feature/party-pack`). Fixes go live on the website with one command, and the Android app rebuilds itself.

## 1. Find where it lives

| Bug is in… | Edit this file | Then |
| --- | --- | --- |
| How a party game **plays** (scoring, timing, who wins, physics) | `party/party-rules.js` (numbers are in `PARTY_CONFIG` at the top) | `cd party && node --test`, then rebuild the page |
| Retro Fighter **combat** (damage, MP, moves) | `shared/combat.cjs` | `cd server && npm test`, then rebuild the page |
| Anything you **see** (screens, buttons, animations, text, sounds) | `web/src/template.html` | rebuild the page |
| Online play / the party hub server | `server/src/*.js` | `cd server && npm test` |
| The Android app shell (Wi-Fi join, vibration, start screen) | `android/app/src/main/...` | push: GitHub builds the APK |

**Never edit `web/index.html` by hand.** It is generated. Rebuild it with:

```bash
python3 web/build.py        # from the repo root, only needs Python 3
```

## 2. Try it

```bash
cd server && npm ci && npm start      # then open http://localhost:8080 (two browser windows = two players)
```

## 3. Ship it (pull request)

```bash
git switch -c fix/<short-name> origin/feature/party-pack
# …make the fix, run the tests, python3 web/build.py…
git add -A && git commit -m "Fix: <what was wrong>" && git push -u origin fix/<short-name>
```

Open a pull request into **`feature/party-pack`** (GitHub shows a checklist to fill in). The checks run on the pull request; Mina reviews and merges when they're green.

- **GitHub checks** run on every push (Actions tab): the rule tests, the server tests, and a check that `web/index.html` was rebuilt. A red ✗ means something broke: open it to see which test.
- **Android app:** rebuilds automatically; the new APK appears at Releases → *Android (latest build)*.
- **Public website:** open <https://shell.cloud.google.com> (Mina's Google account, project `dsproject-508818`) and run
  `cd ~/onehope && git pull -q && bash tools/cloudrun.sh` (2–4 minutes). Undo a bad release in the Cloud Run console:
  service `one-hope` → Revisions → pick the previous one → *Manage traffic* → 100%.

## Using an AI assistant

Tell it: "Read docs/FIXING-BUGS.md, then fix <the bug>. Run the tests and `python3 web/build.py` before committing."
