---
keywords: room setup, join code, QR, GitHub username, presence, dot voting
---

# Live room: run, join and dot voting

Part of [room.md](room.md).

## Run it

Open `G` → **Room mode** for setup and invitations (collapsed on each open).
Use [Cloudflare Quick Tunnel](#cloudflare-quick-tunnel) if phones can't reach the local network.

```sh
node <skill-dir>/serve.mjs --dir <deck> --port 0 --room
node <skill-dir>/serve.mjs --dir <skill-dir>/room/examples --serve <skill-dir> --port 0 --room   # demo deck
```

- `presenter:` open exact URL (`#room=…`) on presenting machine only. Never share.
  `engine/room.js` moves token to `sessionStorage`, strips fragment; presenter window inherits token.
- `room:` phones scan join QR or enter URL + 6-character code. Keep `--room-url` short.

| Flag | Default | Meaning |
|---|---|---|
| `--room` | off | Start the participant listener and the presenter room API |
| `--room-host <addr>` | `0.0.0.0` (`127.0.0.1` with `--cloudflared-tunnel`) | Participant listener address |
| `--room-port <n>` | `4330` | Participant listener port (`0` picks a free one) |
| `--room-url <origin>` | LAN address | Public origin phones open, such as an `https://` tunnel; no path |
| `--cloudflared-tunnel` | off | Start a temporary public HTTPS tunnel for the participant listener |
| `--room-cert <pem>`, `--room-key <pem>` | none | Serve the participant listener over TLS (both required) |
| `--room-max <n>` | `500` | Participant cap |

Venue Wi-Fi without TLS → unencrypted participant traffic warning. Use `--room-cert`/`--room-key` or HTTPS tunnel.

### Cloudflare Quick Tunnel

Put
[`cloudflared`](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) on `PATH`
and run `serve.mjs --dir <deck> --room --cloudflared-tunnel`.

- `serve.mjs` targets participant port with `cloudflared tunnel` (supports `--room-port 0`).
- `room:` and QR → temporary `https://<name>.trycloudflare.com`. Public phone page,
  traffic via Cloudflare; key/code still required. Deck and presenter API stay loopback.
- Leave `--room-host` unset or loopback/wildcard for loopback connection.
  Omit `--room-url`, `--room-cert`/`--room-key`; Cloudflare supplies URL and terminates HTTPS.
- Stop preview → tunnel stops. Tunnel failure → preview exits, no LAN fallback.
- Stable hostname/other provider → tunnel participant port; pass origin via `--room-url`.

## Joining with a GitHub username

Join with github.com username → phone/dialog show `@handle` and avatar.
Duplicate (case-insensitive) → "@handle is already in the room" (409) until leave/kick.

1. Phone: `GET https://api.github.com/users/<login>` (unauthenticated, 60/hour/address).
   404 or organization → refuse. Match → canonical login, `resolved: true`.
2. No response → send typed `login` alone. Server: `gh api users/<login>` via presenter's
   `gh` (`room/github.mjs`). Cache/coalesce per username; room burst 30, then 2/s.
   No working `gh` → 503, retry prompt.

Anonymous only: `mona`/`ducky` (any case, unlimited, no lookups, even real accounts).
`avatar: null`, `anonymous: true`. Show "Mona"/"Ducky" with `engine/assets/avatars/`
mascots beside `engine/room.js`; phones get `/avatars/<name>.jpg` via `serve.mjs`.

`POST /api/join` takes `{ key | code, login, resolved? }` and returns `{ token, id, login, avatar, anonymous }`.
Self-declared, not authenticated: any key/code holder can claim unused names. Kick impostors.

## Presence pill and join dialog

Load `room.js` after `runtime.js`. `scaffold.mjs` copies it when the deck mentions `CracktroRoom` or `room.js`, or with
`--with room`:

```html
<script type="module" src="./runtime.js"></script>
<script type="module" src="./room.js"></script>
```

No room → `room.js` idle, no UI (static export, Pages, PDF, `serve.mjs` without `--room`).

**Pill** (top-right, room mode only):

- Live → "12 joined", filled dot. Connecting → "room…"; reconnecting → "room offline".
  Not live → hollow ring. Never rely on colour alone.
- Show in audience, presenter, tour, kiosk and lobby even with idle dock. Hide in embeds,
  recordings, print and reading view. Position left of speaker panel, below tour panel.
- Tokenless loopback → `locked`. Poll public `status` for count only.
  Dialog: presenter URL instructions only; never QR, join code or names.

**Join dialog** (click the pill):

- QR code encoding the join URL with the 128-bit join key; the join URL and 6-character code as text (grouped,
  "K7P 4QX"); joined count and cap.
- The 24 most recent arrivals, newest first (GitHub avatars and `@handles` or mascots; handles always inserted as text).
- The live priority grid, totals and **Clear votes**, except on quiz slides.
- **New join code**: rotates key and code; people in the room stay; the old code and QR stop working at once.
- A notice under the code when typed codes are paused ([room-security.md](room-security.md)).
- **Close**, Esc or a backdrop click closes it.
- Mirror open/close across presenter and audience. While open, trap keys
  (arrows/Space stay local); hold kiosk slide.

## Live dot voting

One [dot](https://medium.com/uxr-microsoft/red-dot-green-dot-voting-for-prioritizing-product-investments-ff0237a4d79d)
per participant per slide; no setup, timer or scoring. On the phone, tap **+ High priority**
(blue) or **− Low priority** (orange). Switch anytime; tap again to undo.

- Live ten-column grid below pill: empty ring = undecided; dots show `+`/`−` independent
  of colour. Phone shows row/column.
- Reuse vacant slots; preserve positions across votes, clears, navigation and reconnects.
  No names, but stable positions: never promise secret ballots.
- **Clear votes** → click twice within three seconds. Slide change clears votes, even on return.
- Visible quiz → suspend dots, including before Start and after reveal. Resume on exit.
  Polls and leaderboards leave dots active.
- Wire format: [room-api.md](room-api.md#dot-input).
