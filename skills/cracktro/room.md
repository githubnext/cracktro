# Live room

Audience members join from their phones and take part in yes/no votes and timed
quizzes while the presenter's deck reads the room live. Everything runs in
Node.js from `serve.mjs`, with no dependencies and no external service.

## Run it

```sh
node <skill-dir>/serve.mjs --dir <deck> --port 0 --room
```

The server prints two URLs:

- `presenter:` opens the deck with the presenter token in its fragment
  (`#room=…`). Open this exact URL on the presenting machine and do not share
  it. `engine/room.js` moves the token to `sessionStorage` and removes it from
  the address bar on load. The presenter window opened from the deck inherits
  it.
- `room:` is the participant origin that phones open. Participants never type
  it; they scan the QR code in the join dialog.

Try it on the demo deck in `room/examples/`:

```sh
node <skill-dir>/serve.mjs --dir <skill-dir>/room/examples --serve <skill-dir> --port 0 --room
```

| Flag | Default | Meaning |
|---|---|---|
| `--room` | off | Start the participant listener and the presenter room API |
| `--room-host <addr>` | `0.0.0.0` | Participant listener address |
| `--room-port <n>` | `4330` | Participant listener port (`0` picks a free one) |
| `--room-url <origin>` | LAN address | Public origin phones open, such as an `https://` tunnel; it must have no path |
| `--room-cert <pem>`, `--room-key <pem>` | none | Serve the participant listener over TLS (both are required) |
| `--room-max <n>` | `500` | Participant cap |

On venue Wi-Fi without TLS, the server warns that participant traffic is
unencrypted. Use `--room-cert`/`--room-key`, or put an HTTPS tunnel in front
(for example `cloudflared` or `devtunnel` forwarding to the room port) and
pass its origin as `--room-url`.

## Presence pill and join dialog

Add `room.js` to the deck after `runtime.js`. `scaffold.mjs` copies it when the
deck mentions `CracktroRoom` or `room.js`, or when run with `--with room`:

```html
<script src="./runtime.js"></script>
<script src="./room.js"></script>
```

Without a presenter token (any normal viewing, a static export or a PDF),
`room.js` does nothing and adds no UI.

With a token, a presence pill in the top-right corner shows the live count,
for example "12 joined". It shows "room…" while connecting and "room offline"
while reconnecting. A filled dot means live and a hollow ring means not live,
so the state never relies on colour alone. The pill moves left of the speaker
panel in the presenter view and hides during tours and in the reading view.

Clicking the pill opens the join dialog, which shows:

- the QR code, which encodes the join URL with the current join code;
- the join URL and the join code, as text;
- the joined count and the cap;
- the 24 most recent nicknames, newest first (always inserted as text);
- **New join code**, which rotates the join code. People already in the room
  stay in; the old code and QR code stop working at once;
- **Close**. Esc and a click on the backdrop also close the dialog.

While the dialog is open it keeps the keyboard, so arrow keys and Space don't
change slides behind it. Opening or closing it in the audience window or the
presenter window does the same in the other window. Kiosk mode holds the
current slide while the dialog is open.

## `window.CracktroRoom`

| Member | Description |
|---|---|
| `status()` | `off` (no token), `connecting`, `live`, `offline` (reconnecting) or `denied` (the server rejected the token, which is then discarded) |
| `state()` | The latest presenter view, or `null` |
| `on(fn)` | Calls `fn(state, status)` now and on every update; returns an unsubscribe function |
| `command(body)` | Sends a presenter command and resolves to the new state |
| `openJoin()`, `closeJoin()`, `joinOpen()` | Open, close or query the join dialog |

The presenter view has this shape:

```js
{ version, max, count,
  join: { url, base, key, qr: { size, path } },
  participants: [{ id, nick, score }],
  poll }                      // the current poll with its live counts, or null
```

Commands are idempotent, so both windows can send the same one:

| `op` | Fields | Effect |
|---|---|---|
| `poll` | `poll: { id, question, kind, choices, correct, seconds, lock }` | Make this poll current (registering it once). `kind` is `yesno` or `choice` (2-6 choices); `correct` is a choice index for quizzes; `seconds` (1-3600) sets a timer |
| `open` / `close` / `clear` | `id` | Open voting, close it, or stop showing the poll; ignored unless `id` is the current poll |
| `rotate` | | Issue a new join code |
| `kick` | `participant` | Remove a participant |

## Security model

- **Two listeners.** The deck and the presenter API stay on the loopback
  preview server (`127.0.0.1`). Phones reach only the participant listener,
  which serves the phone page and `/api/join`, `/api/vote`, `/api/leave` and
  `/api/events`, never deck files.
- **Presenter token.** It is a 256-bit random bearer token and travels only in
  the URL fragment and the `Authorization` header. Comparisons are
  constant-time. Presenter requests also need a same-origin `Origin` and a
  loopback `Host`.
- **Join code.** It is a 128-bit random code carried in the QR fragment
  (`#k=…`), so it stays out of server logs and `Referer` headers. **New join
  code** revokes the old one.
- **Participants.** Each participant gets a random token, and the server
  stores only its SHA-256 digest. Nicknames are NFKC-normalized, stripped of
  control, format and bidi characters, and capped at 24 code points.
  Duplicates get a numeric suffix.
- **Limits.**
  - Join attempts are limited per address (a burst of 20, then 2/s) and
    across the room (a burst of 200, then 50/s).
  - Behind `--room-url`, a tunnel reaches the server from loopback for every
    phone. Requests on the tunnel host from loopback therefore skip the
    per-address limit, and only the room-wide limit applies.
  - Request bodies, header counts, stream counts and the poll history are
    capped.
  - Unknown `Host` headers get 421; cross-origin POSTs are rejected.
- **Headers.** Every response sends a strict CSP (`default-src 'none'`, with
  scripts and styles only from the same origin), `nosniff`, `no-referrer`,
  `frame-ancestors 'none'`, COOP/CORP and `no-store`. HSTS is added under TLS.

## Tests

```sh
node --test skills/cracktro/room/room.test.mjs skills/cracktro/serve.test.mjs
node --test skills/cracktro/room/room.browser.test.mjs   # needs Chrome or Chromium (CHROME_PATH)
```

The browser test serves `room/examples/` with `--room` and checks:

- the token leaves the address bar;
- the pill counts participants who join;
- the dialog's QR code decodes (with `BarcodeDetector`, where available) to
  the join URL;
- nicknames render as text;
- deck keys stay with the dialog;
- the open state syncs between windows;
- **New join code** revokes the old code.
