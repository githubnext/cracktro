# Live room: security model and tests

Part of [room.md](room.md).

## Security model

- **Two listeners.** The deck and presenter API stay on the loopback preview server (`127.0.0.1`). Phones reach only
  the participant listener: the phone page plus `/api/join`, `/api/input`, `/api/leave`, `/api/events`, never deck
  files.
- **No file access.** The room server (`room/server.mjs` and its imports) never reads or writes files. The phone page
  is built into `room/phone/page.mjs` and served from memory; all room state is in memory and ends with the process.
  The only file read is the `--room-cert`/`--room-key` pair, which `serve.mjs` loads once and passes as PEM contents.
- **Presenter token.** 256-bit random bearer token, carried only in the URL fragment, the `Authorization` header or
  the first WebSocket message. Constant-time comparisons. Presenter requests also need a same-origin `Origin` and a
  loopback `Host`.
- **Join key (QR code).** 128-bit random key in the QR fragment (`#k=…`), so it stays out of server logs and
  `Referer` headers.
- **Join code (typed).** 6 characters of A-Z/0-9 (36^6 ≈ 2.2 billion); accepted in any case, with spaces or dashes.
  Safe only because guessing is online, against one room, with a room-wide budget:
  - every wrong typed code counts, whatever address or tunnel sent it;
  - after 100 wrong codes the code rotates (the dialog shows the new one live);
  - after 10 automatic rotations typed codes pause until the presenter picks **New join code**; the QR code keeps
    working.

  Between presenter rotations an attacker gets at most 1,100 guesses (≈ 1 in 2 million). Per-address and room-wide join
  limits also apply. Tradeoff: someone can deliberately spend the budget to pause typed joins, but scanning still works
  and **New join code** resumes them. A code grants only participant rights, never presenter rights.
- **Removing a rogue participant.** Kicking ends their session and issues a new join key and code; the kicked phone
  holds the old key so can't rejoin. Others stay; new arrivals use the QR code and code now on screen. **New join
  code** does the same without removing anyone (e.g. after a photo of the QR code leaks).
- **Room status.** `GET /.cracktro/room/api/status` on the loopback preview needs no token and returns only
  `{ room: true, count }`, with the same `Host` and `Origin` checks as the presenter API.
- **Participants.**
  - Each gets a random token; the server stores only its SHA-256 digest.
  - Usernames must match GitHub login syntax (1-39 letters, digits or single inner hyphens; a leading `@` is dropped).
    Duplicates are refused, except the anonymous `mona` and `ducky`.
  - Avatar URLs are built by the server from the validated login, never taken from phones.
  - Pipe owners must validate participant data separately. Repotown shows comments and steering messages as plain
    text; set `players: false` on a Repotown slide to turn off participant control.
- **GitHub.** Phones contact `api.github.com` and `avatars.githubusercontent.com` directly (no credentials or
  `Referer`), so GitHub sees their addresses. The deck loads avatars from `avatars.githubusercontent.com`. The room
  server never spawns processes; `serve.mjs` passes it the `gh` lookup, which runs only for a syntactically valid login
  after the join key or code checked out.
- **Limits.**
  - Join attempts: per address burst 20, then 2/s; room-wide burst 200, then 50/s.
  - With `--cloudflared-tunnel` or a local tunnel behind `--room-url`, every phone connects through loopback, so
    loopback requests on the tunnel host skip the per-address limit; only the room-wide limit applies.
  - Request bodies, header counts, stream counts, activity configs and the activity registry are capped; each
    participant's answers are rate limited.
  - Unknown `Host` headers get 421; cross-origin POSTs are rejected; WebSocket upgrades check allowed hosts and origins.
- **Activities.** The server owns timers, submissions and scores. Phones never get the correct answer, the distribution
  or other phones' answers before the reveal. Answers after the deadline, during a pause, for an older round or another
  activity are refused.
- **Pipe.** The room only relays frames and never parses them. The owner sees each frame with the sender's
  authenticated participant id; receiving code must treat frames as untrusted participant input and act on that id,
  not ids inside frames. Participants reach only the owner, never each other; the owner can send only to participants.
- **Headers.** Every response sends a strict CSP (`default-src 'none'`; scripts and styles only same-origin;
  `connect-src` adds only `https://api.github.com`; `img-src` only `https://avatars.githubusercontent.com`), `nosniff`,
  `no-referrer`, `frame-ancestors 'none'`, COOP/CORP and `no-store`. HSTS under TLS.

## Tests

```sh
node --test skills/cracktro/room/room.test.mjs skills/cracktro/room/activity.test.mjs skills/cracktro/serve.test.mjs
node --test skills/cracktro/room/room.browser.test.mjs skills/cracktro/room/quiz.browser.test.mjs   # needs Chrome or Chromium (CHROME_PATH)
```

| Test | Covers |
|---|---|
| `room.test.mjs` | Code normalization; wrong-guess budget (auto-rotation, pause, resume on **New join code**); token-free status; GitHub usernames (phone- or lookup-resolved, orgs/unknown refused, duplicates refused before lookup); anonymous `mona`/`ducky` (never looked up, unlimited, mascot served); kicked phone can't rejoin; pipe channel ownership, relay, leave notices; `room/server.mjs` and its imports never touch the file system |
| `activity.test.mjs` | Room on a fake clock over HTTP: lifecycle, operator authorization, slide sync, stretched deadline, scoring, answer locking, reset, repeated commands, late joins, reconnection, participant visibility, 64 simultaneous answers |
| `quiz.browser.test.mjs` | Quiz demo deck: toolbar only in the presenter window; phone at mobile viewport with labelled buttons and no horizontal scroll; reveal on every screen; without a room, local countdown, reading view and print |
| `room.browser.test.mjs` | Serves `room/examples/` with `--room`: token leaves the address bar; pill counts key and code joins; pill stays on tours/kiosk and leaves embeds/recordings; tokenless window shows count and a `locked` dialog without code; QR decodes (`BarcodeDetector`) to the join URL; only GitHub usernames join, once, handles as text with avatars; deck keys stay with the dialog; open state syncs between windows; **New join code** revokes old key and code; a city server in the presenter's Web Worker serves participants over the pipe (replicas converge, no impersonation, leavers reconnect) |
