# Live room

Audience members join from their phones and take part in yes/no votes, timed
quizzes and [City simulations](city.md#through-the-live-room) while the presenter's deck reads the room live. Everything runs in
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
- `room:` is the participant origin that phones open. Most participants scan
  the QR code in the join dialog. Anyone who can't scan opens this URL and
  types the 6-character join code shown under it. A short `--room-url` makes
  the URL easier to type.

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

## Joining with a GitHub username

Participants join with their github.com username, and the room shows their
`@handle` and GitHub avatar on the phone and in the join dialog. Each username
can be in the room once: a second join with the same username, in any case,
gets "@handle is already in the room" (409) until the first one leaves or is
kicked.

1. The phone checks the username against the unauthenticated GitHub API
   (`GET https://api.github.com/users/<login>`). A 404 or an organization is
   refused on the phone; a match joins with the canonical login and
   `resolved: true`.
2. When the phone can't get an answer (GitHub's unauthenticated limit is 60
   requests an hour per address, which a venue's shared Wi-Fi spends quickly,
   or the API is blocked), it joins with the typed `login` alone, and the room
   server resolves it with `gh api users/<login>` using the presenter's `gh`
   login (`room/github.mjs`). Results are cached and coalesced per username,
   and these lookups share a room-wide budget (a burst of 30, then 2/s).
   Without a working `gh`, such joins get 503 and the phone asks to try again.

To stay anonymous, a participant enters `mona` or `ducky` (any case) instead.
These names skip both lookups, any number of people can use them at once, and
they show as "Mona" or "Ducky" with the mascot from `engine/assets/avatars/`:
the deck loads it beside `engine/room.js`, and phones load it from the room
server at `/avatars/<name>.jpg` (`serve.mjs` reads the files and passes them
in). Their `avatar` is `null` and `anonymous` is `true`. The GitHub accounts
named mona and ducky can only join anonymously.

`POST /api/join` takes `{ key | code, login, resolved? }` and returns
`{ token, id, login, avatar, anonymous }`. Usernames are self-declared, not
authenticated: anyone with the join key or code can claim any username that is
not already in the room. The presenter can kick an impostor.

## Presence pill and join dialog

Add `room.js` to the deck after `runtime.js`. `scaffold.mjs` copies it when the
deck mentions `CracktroRoom` or `room.js`, or when run with `--with room`:

```html
<script src="./runtime.js"></script>
<script src="./room.js"></script>
```

Without a running room (a static export, Pages, a PDF, or `serve.mjs` without
`--room`), `room.js` does nothing and adds no UI.

While the deck runs in room mode, a presence pill in the top-right corner shows
the live count, for example "12 joined", at all times. It stays visible in the
audience, presenter, tour, kiosk and lobby views, and isn't faded with the idle
dock. Embeds, video recordings, print and the reading view leave it out. It
shows "room…" while connecting and "room offline" while reconnecting. A filled
dot means live and a hollow ring means not live, so the state never relies on
colour alone. The pill moves left of the speaker panel in the presenter view
and below the tour panel during a tour.

A deck window on the loopback preview that was opened without the presenter
token (for example the plain deck URL) still shows the pill with the joined
count, which it polls from the token-free `status` endpoint. Its status is
`locked` and its dialog only explains how to open the presenter URL; it never
shows the QR code, the join code or who joined.

Clicking the pill opens the join dialog, which shows:

- the QR code, which encodes the join URL with the 128-bit join key;
- the join URL and the 6-character join code (grouped, as in "K7P 4QX"), as
  text;
- the joined count and the cap;
- the 24 most recent arrivals, newest first, as GitHub avatars and `@handles`,
  or the Mona and Ducky mascots for anonymous participants (handles are always
  inserted as text);
- **New join code**, which rotates the join key and code. People already in
  the room stay in; the old code and QR code stop working at once;
- **Close**. Esc and a click on the backdrop also close the dialog.

When too many wrong codes were typed and typed codes are paused, the dialog
says so under the code (see the security model).

While the dialog is open it keeps the keyboard, so arrow keys and Space don't
change slides behind it. Opening or closing it in the audience window or the
presenter window does the same in the other window. Kiosk mode holds the
current slide while the dialog is open.

## `window.CracktroRoom`

| Member | Description |
|---|---|
| `status()` | `off` (no room), `locked` (a room runs but this window has no token; only the count is known), `connecting`, `live`, `offline` (reconnecting) or `denied` (the server rejected the token, which is then discarded) |
| `state()` | The latest presenter view, or `null` |
| `on(fn)` | Calls `fn(state, status)` now and on every update; returns an unsubscribe function |
| `command(body)` | Sends a presenter command and resolves to the new state |
| `openJoin()`, `closeJoin()`, `joinOpen()` | Open, close or query the join dialog |
| `pipe(channel, handlers)` | Own a pipe channel in this window; returns `{ send(to, frame), close() }` (see [Pipe](#pipe)) |

The presenter view has this shape:

```js
{ version, max, count,
  join: { url, base, key, code, paused, qr: { size, path } },
  participants: [{ id, login, avatar, anonymous, score }],   // avatar: https://avatars.githubusercontent.com/<login>?s=96, null when anonymous
  poll }                      // the current poll with its live counts, or null
```

Commands are idempotent, so both windows can send the same one:

| `op` | Fields | Effect |
|---|---|---|
| `poll` | `poll: { id, question, kind, choices, correct, seconds, lock }` | Make this poll current (registering it once). `kind` is `yesno` or `choice` (2-6 choices); `correct` is a choice index for quizzes; `seconds` (1-3600) sets a timer |
| `open` / `close` / `clear` | `id` | Open voting, close it, or stop showing the poll; ignored unless `id` is the current poll |
| `rotate` | | Issue a new join key and code, and resume typed codes if they were paused |
| `kick` | `participant` | Remove a participant and issue a new join key and code, so the removed phone can't join again |

## Pipe

The pipe lets deck code, such as a game server, exchange messages with phones
over the connections the room already holds open: the presenter's event stream
and each participant's `/api/events` stream. It relays opaque string frames on
named channels and never reads them, so any protocol can ride on it. The
[city engine](city.md#server-and-clients) uses it to serve participants from
the presenter window.

The presenter, phone page and City clients prefer **WebSocket** (`ws:` on
HTTP, `wss:` on HTTPS). Join and leave still use HTTP. If a socket cannot be
established, the clients try **server-sent events (SSE)**, then **HTTP long
polling** if the event stream is unavailable or buffered. Both HTTP modes
use the existing POST endpoints for writes. Each connection negotiates
independently, so a phone behind a restrictive proxy can play with a
presenter on WebSocket. A rejected token or channel claim is an error, not
a reason to switch transports. In-flight writes are not replayed on disconnect.

For custom clients, the HTTP API below remains available:

- Upgrade the same `events?pipe=…` URL to use WebSocket. Send the bearer
  token alone as the first text message, never in the URL. The server sends
  complete SSE blocks as text messages. Send writes as
  `<numeric id> <operation>\n<JSON body>` (`command` or `pipe` for presenters,
  `vote` or `send` for participants). Replies are JSON `{ id, status, result }`,
  with `retry` in seconds when throttled; id `0` reports subscription errors.
- For long polling, send `X-Room-Poll: new` with the authenticated events
  GET, then repeat the GET with the returned `X-Room-Poll` header value.
  Read each response as a batch of SSE blocks. Only one poll may be pending
  per subscription. Send `X-Room-Close: 1` with that header to release it;
  an abandoned subscription expires 15 seconds after its last response.

```js
const link = CracktroRoom.pipe("city", {
  message(from, frame) {},   // a participant sent a frame; from is its participant id
  leave(from) {},            // that participant's link is gone (it left, was removed or frames were lost)
  reset() {},                // every link is gone (the presenter stream reconnected)
  error(err) {},             // the channel was refused (another window owns it, or the token was rejected)
});
link.send("p1", "hello");    // false once the pipe is closed
link.close();
```

- **Channels.** A channel name is 1-32 lowercase letters, digits, `_`, `.` or
  `-`, starting with a letter. One presenter window owns a channel: a second
  window that asks for it gets `error`. A stream subscribes to at most 4
  channels.
- **Presenter side.** `CracktroRoom.pipe` reopens the presenter stream as
  `GET events?pipe=<channels>`, which claims the channels. Frames to phones go
  in batches to `POST pipe` with `{ ch, messages: [[participantId, frame], …] }`,
  one request in flight per channel, which keeps them in order. The reply
  lists recipients with no stream on the channel as `gone`.
- **Participant side.** A phone or custom client opens
  `GET /api/events?pipe=<channels>` and receives `event: pipe` messages
  `{ ch, data: [frames] }`, or `{ ch, closed: true }` when the owner goes away.
  The built-in phone subscribes to `city-play`; on this reserved channel
  `{ ch, open: true }` announces an active City slide, including to late joiners.
  **Play City** creates a temporary actor for that participant ID. The
  presenter uses the room roster for its GitHub photo or anonymous mascot,
  not an identity or avatar supplied by a game command.
  It sends with `POST /api/send` and `{ ch, data: [frames] }` (1-64 strings,
  at most 16 KiB), which needs its own stream on that channel and an owner.
  The owner receives `{ ch, from, data }`, then `{ ch, from, closed: true }`
  once the participant has no stream on the channel (it closed, or the
  participant left or was kicked).
- **Limits.** Participant sends are rate limited (a burst of 40, then 20/s per
  participant, and 500/s across the room). A presenter `pipe` body is at most
  1 MiB. A participant stream that falls more than 256 KiB behind is closed,
  so keep frames well under that.
- **Compatibility.** Streams without `?pipe=` never see `event: pipe`
  messages, and the phone page ignores event types it does not know.

## Security model

- **Two listeners.** The deck and the presenter API stay on the loopback
  preview server (`127.0.0.1`). Phones reach only the participant listener,
  which serves the phone page and `/api/join`, `/api/vote`, `/api/leave` and
  `/api/events`, never deck files.
- **No file access.** The room server (`room/server.mjs` and its imports)
  never reads or writes files. The phone page is built into
  `room/phone/page.mjs` and served from memory, and all room state lives in
  memory and ends with the process. The only file read is the
  `--room-cert`/`--room-key` key pair, which `serve.mjs` loads once at
  startup and passes to the room as PEM contents.
- **Presenter token.** It is a 256-bit random bearer token and travels only in
  the URL fragment, the `Authorization` header or the first WebSocket message. Comparisons are
  constant-time. Presenter requests also need a same-origin `Origin` and a
  loopback `Host`.
- **Join key (QR code).** It is a 128-bit random key carried in the QR
  fragment (`#k=…`), so it stays out of server logs and `Referer` headers.
- **Join code (typed).** For people who can't scan, the dialog also shows a
  6-character code of capital letters and digits (A-Z, 0-9: 36^6, about 2.2
  billion codes). Phones accept it in any case, with spaces or dashes. A short
  code is safe only because it can be guessed only online, against one room,
  with a room-wide budget:
  - every wrong typed code counts, whichever address or tunnel sent it;
  - after 100 wrong codes, the code rotates, and the dialog shows the new one
    live;
  - after 10 such automatic rotations, typed codes pause until the presenter
    picks **New join code**; the QR code keeps working.

  Between presenter rotations, an attacker gets at most 1,100 guesses, a
  chance of about 1 in 2 million. The per-address and room-wide join limits
  also apply. The tradeoff: someone can spend the budget on purpose to pause
  typed joins, but scanning still works and **New join code** resumes them.
  A code grants only participant rights, never presenter rights.
- **Removing a rogue participant.** Kicking someone ends their session and
  issues a new join key and code. The kicked phone still holds the old key,
  so it can't join again; people already in the room stay in, and new
  arrivals use the QR code and code now on screen. **New join code** does the
  same without removing anyone, for example after a photo of the QR code
  leaks.
- **Room status.** `GET /.cracktro/room/api/status` on the loopback preview
  needs no token and returns only `{ room: true, count }`, so deck windows
  without the token can show the pill. It has the same `Host` and `Origin`
  checks as the rest of the presenter API.
- **Participants.** Each participant gets a random token, and the server
  stores only its SHA-256 digest. Usernames must match GitHub's login syntax
  (1-39 letters, digits or single inner hyphens; a leading `@` is dropped).
  Pipe owners must validate participant data separately. City shows comments
  and steering messages as plain text; set `players: false` on a City slide
  to turn off participant control. Avatar URLs are built by the
  server from the validated login, never taken from phones. Duplicate
  usernames are refused, except the anonymous `mona` and `ducky`.
- **GitHub.** Phones contact `api.github.com` and
  `avatars.githubusercontent.com` directly (without credentials or a
  `Referer`), so GitHub sees their addresses. The deck loads avatars from
  `avatars.githubusercontent.com`. The room server itself never spawns
  processes; `serve.mjs` passes it the `gh` lookup, which runs only for a
  syntactically valid login after the join key or code checked out.
- **Limits.**
  - Join attempts are limited per address (a burst of 20, then 2/s) and
    across the room (a burst of 200, then 50/s).
  - Behind `--room-url`, a tunnel reaches the server from loopback for every
    phone. Requests on the tunnel host from loopback therefore skip the
    per-address limit, and only the room-wide limit applies.
  - Request bodies, header counts, stream counts and the poll history are
    capped.
  - Unknown HTTP `Host` headers get 421; cross-origin POSTs are rejected.
    WebSocket upgrades also check the listener's allowed hosts and origins.
- **Pipe.** The room only relays frames and never parses them. The owner sees
  each frame with the sender's authenticated participant id, so the receiving
  code must treat frames as untrusted participant input and act on that id,
  not on ids inside the frames. Participants reach only the owner, never each
  other, and the owner can send only to participants.
- **Headers.** Every response sends a strict CSP (`default-src 'none'`, with
  scripts and styles only from the same origin, `connect-src` adding only
  `https://api.github.com` and `img-src` only
  `https://avatars.githubusercontent.com`), `nosniff`, `no-referrer`,
  `frame-ancestors 'none'`, COOP/CORP and `no-store`. HSTS is added under TLS.

## Tests

```sh
node --test skills/cracktro/room/room.test.mjs skills/cracktro/serve.test.mjs
node --test skills/cracktro/room/room.browser.test.mjs   # needs Chrome or Chromium (CHROME_PATH)
```

The browser test serves `room/examples/` with `--room` and checks:

- the token leaves the address bar;
- the pill counts participants who join, by join key or typed code;
- the pill stays visible on a tour and in kiosk mode, and leaves embeds and
  recordings;
- a window without the token shows the count and a `locked` dialog with no
  join code;
- the dialog's QR code decodes (with `BarcodeDetector`, where available) to
  the join URL;
- only GitHub usernames join, a username joins once, and handles render as
  text with their avatars;
- deck keys stay with the dialog;
- the open state syncs between windows;
- **New join code** revokes the old key and code;
- a city server in the presenter page's Web Worker serves participants over
  the pipe: replicas converge, a participant can't act as another, and a
  participant who leaves can reconnect.

`room.test.mjs` also checks code normalization, the wrong-guess budget
(automatic rotation, the pause and resuming on **New join code**) and the
token-free status endpoint. It also checks GitHub usernames (resolved by the
phone or by the lookup, organizations and unknown users refused, duplicates
refused before any lookup), anonymous `mona` and `ducky` joins (never looked
up, any number of times, mascot served to phones), that a kicked phone can't join again, the pipe's channel ownership, relay and leave notices, and that `room/server.mjs` and everything it imports never touch the
file system.
