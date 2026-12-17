# Live room

Audience members join from their phones, follow the slides and take part in
[live dot voting](#live-dot-voting), quizzes, unscored polls, a cumulative leaderboard and
[Repotown games](repotown.md#shared-rooms-and-participants) while the presenter's deck
reads the room live. The LAN room runs in Node.js from `serve.mjs`, with no
dependencies or tunnel service required.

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
| `--room-host <addr>` | `0.0.0.0` (`127.0.0.1` with `--cloudflared-tunnel`) | Participant listener address |
| `--room-port <n>` | `4330` | Participant listener port (`0` picks a free one) |
| `--room-url <origin>` | LAN address | Public origin phones open, such as an `https://` tunnel; it must have no path |
| `--cloudflared-tunnel` | off | Start a temporary public HTTPS tunnel for the participant listener |
| `--room-cert <pem>`, `--room-key <pem>` | none | Serve the participant listener over TLS (both are required) |
| `--room-max <n>` | `500` | Participant cap |

On venue Wi-Fi without TLS, the server warns that participant traffic is
unencrypted. Use `--room-cert`/`--room-key` or an HTTPS tunnel.

### Cloudflare Quick Tunnel

When phones can't reach the presenter's network, install
[`cloudflared`](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/)
on `PATH` and run:

```sh
node <skill-dir>/serve.mjs --dir <deck> --room --cloudflared-tunnel
```

`serve.mjs` runs `cloudflared tunnel` against the local participant port
(including one picked by `--room-port 0`). The printed `room:` URL and join
QR code use the temporary `https://<name>.trycloudflare.com` address. The phone
page is public and participant traffic goes through Cloudflare. Joining still
requires the key or code. The deck and presenter API stay on loopback.

Leave `--room-host` unset to keep the local listener on loopback. If you
override it, use a loopback or wildcard address so `cloudflared` can connect
over loopback. Omit `--room-url` and `--room-cert`/`--room-key`: Cloudflare
provides the URL and terminates HTTPS. Stopping the preview stops the tunnel.
If the tunnel fails, the preview exits instead of switching to a LAN URL.
For a stable hostname or another provider, run your own tunnel to the
participant port and pass its origin as `--room-url` instead.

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
- the live priority grid, totals and **Clear votes** except on quiz slides;
- **New join code**, which rotates the join key and code. People already in
  the room stay in; the old code and QR code stop working at once;
- **Close**. Esc and a click on the backdrop also close the dialog.

When too many wrong codes were typed and typed codes are paused, the dialog
says so under the code (see the security model).

While the dialog is open it keeps the keyboard, so arrow keys and Space don't
change slides behind it. Opening or closing it in the audience window or the
presenter window does the same in the other window. Kiosk mode holds the
current slide while the dialog is open.

## Live dot voting

Every person who joins gets one dot for the current slide. No setup, timer or
special slide is needed. On the phone, tap **+ High priority** (blue) or
**− Low priority** (orange), switch at any time, or tap the same choice again
to undo. This adapts the [red-dot/green-dot method](https://medium.com/uxr-microsoft/red-dot-green-dot-voting-for-prioritizing-product-investments-ff0237a4d79d)
to one proposal per slide. Dots never affect scores.

The compact grid below the joined-count pill updates live. An empty ring
means no vote; filled dots carry a plus or minus, so colour isn't required.
The phone shows its row and column in the ten-column grid. Positions stay
fixed across votes, clears, navigation and reconnects. Leaving or being
removed frees that spot for a new arrival without moving anyone else.
The grid shows no names, but a person's position is consistent, so don't
promise a secret ballot.

Click the pill to see the totals and **Clear votes** (click again within
three seconds to confirm). Moving to another slide also clears all votes,
even on the way back. A quiz replaces dot voting from the moment its slide
appears, including while waiting for Start and after reveal. Voting returns
automatically when the quiz is no longer visible. Ordinary polls and
leaderboards don't interrupt it.

## `window.CracktroRoom`

| Member | Description |
|---|---|
| `status()` | `off` (no room), `locked` (a room runs but this window has no token; only the count is known), `connecting`, `live`, `offline` (reconnecting) or `denied` (the server rejected the token, which is then discarded) |
| `state()` | The latest presenter view, or `null` |
| `on(fn)` | Calls `fn(state, status)` now and on every update; returns an unsubscribe function |
| `command(body)` | Sends a presenter command and resolves to the new state |
| `openJoin()`, `closeJoin()`, `joinOpen()` | Open, close or query the join dialog |
| `activity(config)`, `act(id, action, round)` | Register an activity and make it current; run an operator command on it (see [Activities](#activities)) |
| `pipe(channel, handlers)` | Own a pipe channel in this window; returns `{ send(to, frame), close() }` (see [Pipe](#pipe)) |

The presenter view has this shape:

```js
{ version, max, count,
  join: { url, base, key, code, paused, qr: { size, path } },
  participants: [{ id, login, avatar, anonymous, score }],   // avatar: https://avatars.githubusercontent.com/<login>?s=96, null when anonymous
  slide,                      // { index, total, id, title } the audience window last showed, or null
  dots,                       // { round, slots } or null during a visible quiz
  leaders,                    // the top 10 cumulative scores: [{ id, login, avatar, anonymous, score, rank }]
  activity }                  // the current activity (see Activities), or null
```

Commands are idempotent, so both windows can send the same one:

| `op` | Fields | Effect |
|---|---|---|
| `activity` | `activity`, `id`, `action`, `round` | Register `activity` (a config with `type` and `id`) and make it current; then run `action` on activity `id` if it is current and `round` (when given) matches. Either part may come alone; `activity: null` clears the current activity. See [Activities](#activities) |
| `slide` | `index`, `total`, `id`, `title` | The slide the audience window shows; engine/room.js sends it, and phones follow it |
| `dots` | `action: "clear"`, `round` | Reset the current slide's dots using `dots.round`, keeping everyone in place |
| `rotate` | | Issue a new join key and code, and resume typed codes if they were paused |
| `kick` | `participant` | Remove a participant and issue a new join key and code, so the removed phone can't join again |

`dots.slots` holds `"high"`, `"low"`, `"none"` (undecided) or `null` (vacant)
in grid order. Phones get only `dots: { round }`, their zero-based `you.slot`
and their own `you.dot`. Send `POST /api/input { dot: "high", round }` to
vote, using `"low"` for low priority or `"none"` to undo. Use the dot round,
not the activity round. Clearing or navigating increments it, so late inputs
cannot restore a previous vote.

## Live quizzes

`engine/quiz.js` (`CracktroQuiz`, needs `room.js`) turns a question into a
slide. Load it after `room.js`; `scaffold.mjs` adds both when a deck uses
`CracktroQuiz`. The demo deck `room/examples/quiz/` has three quizzes, a vote
and a leaderboard:

```sh
node <skill-dir>/serve.mjs --dir <skill-dir>/room/examples/quiz --serve <skill-dir> --port 0 --room
```

```js
const Q = window.CracktroQuiz;
Q.slide({ id: "q-infra", question: "What does the live room need besides Node.js?",
  answers: ["A database", "Redis", "Nothing else", "Docker"], correct: 2, seconds: 20 });
Q.vote({ id: "v-next", question: "Which agent will you try next?", answers: ["Claude Code", "Copilot", "Codex", "Pi"] });
Q.leaderboard({ id: "leaders", title: "Leaderboard" });
CracktroDeck.create({ sound: Q.synth({}, { volume: 0.8 }) });   // the quiz soundtrack; optional
```

| Option | Default | Notes |
|---|---|---|
| `id`, `question`, `answers` | | Slide and activity id; 1-280 characters; 2-4 answers for a quiz, 2-6 for a vote (strings or `{ text, name, color, shape, icon }`) |
| `correct` | | Quiz only: the index of the right answer. Phones never see it before the reveal |
| `seconds` | 20 (quiz), none (vote) | 5-600, or `null` for no timer |
| `slow` | `{ seconds: 5, factor: 2 }` | The dramatic final seconds; `false` for a steady countdown |
| `timer` | `"bar"` | `"bar"` (horizontal bar and big number), `"ring"`, `"digits"`, or `false` to hide it |
| `identities` | Claude, Copilot, Codex, Pi | An array of `{ name, color, shape, icon }` in answer order, or `"letters"` for A-D |
| `music` | `true` | `true` uses `sound.quiz` from `CracktroQuiz.synth` (else the built-in techno bed), `"techno"` forces the bed, `false` is silent |
| `kicker`, `notes`, `group` | | The small label above the question; speaker notes; tour group |
| `change` | `true` | Vote only: `false` makes a vote final like a quiz answer |

**Answer identities.** Each answer has a name, an accent colour, a
silhouette (`triangle`, `diamond`, `circle`, `square`, `star`, `hexagon`) and
its text, so no answer depends on colour alone; screen readers read "Claude:
Nothing else". The defaults are Claude (orange triangle), Copilot (purple
diamond), Codex (white circle) and Pi (electric-green square); votes with five
or six answers add a yellow star and a blue hexagon. They draw no logos: per
[brand.md](brand.md), bundle official artwork only after checking its usage
terms, then pass it as an `icon` file in the deck. Colours must be `#rrggbb`.

**Visual direction.** For new quiz designs, avoid Kahoot's signature
shape-based answer treatment; use a distinct Cracktro visual design instead.

**Running it.** In the projected window → drives the question: Start, then
Reveal, then the next slide. The presenter window (press P) shows the
[operator toolbar](#operator-toolbar) with every command, and a question
always waits for Start. Without a room (Pages, PDF, a second viewer) the
slide runs a local countdown and reveal with no scoring; ← resets it. While
the room is reconnecting, → moves on instead of sending a command. The
reading view lists the question, the answers, the correct answer and the
scoring rule, and a PDF shows the revealed answer.

**Music.** `CracktroQuiz.synth(def, { volume })` is `CracktroDeck.synth` plus
`sound.quiz`, an original procedural Cracktro theme with seamless loops for
the lobby, the question (tempo and layers rise with the countdown), the final
seconds (a snare roll and the break timer's ticks), a pause, the reveal
stinger and a celebration over the leaderboard. Every transition lands on the
next sixteenth. It plays only in the audience window, never in the presenter
window or on phones; it follows the deck's mute (M) and starts after the first
key or click, as browsers require. Set the level with `sound.quiz.volume(v)`.
Reduced motion stops the countdown pulse, the reveal animation and confetti.

## Activities

An activity is shared state the room server owns: a live quiz, an unscored
vote or the leaderboard. The server keeps the timer, takes submissions, closes
answers at the deadline and scores; deck windows and phones only render the
state they receive and send inputs. Decks build them with
`CracktroQuiz.slide`, `CracktroQuiz.vote` and `CracktroQuiz.leaderboard`
(`engine/quiz.js`, see [Live quizzes](#live-quizzes)); the deck side
sends commands with `CracktroRoom.activity(config)` and
`CracktroRoom.act(id, action, round)`.

### Lifecycle

Quizzes and votes run `ready → open ⇄ paused → locked → revealed`, and a quiz
can then show the `leaderboard`. A question waits in `ready` for an explicit
**Start**. The leaderboard activity runs `ready → revealed`.

| Command | Valid in | Effect |
|---|---|---|
| `start` | `ready` | Open answers and start the timer |
| `pause` / `resume` | `open` / `paused` | Stop and restart the timer; no answers while paused |
| `lock` | `open`, `paused` | Close answers and award points (quiz) |
| `reveal` | `open`, `paused`, `locked` | Lock if needed, then show the correct answer and the distribution |
| `leaderboard` | `revealed` (quiz) | Show the cumulative top 10 on phones |
| `reset` | any but `ready` | Back to `ready`: drop every submission and take back the points this question awarded |

Commands are idempotent. A command that does not fit the phase is a no-op, so
two deck windows and double clicks are safe. A command for an activity that is
not current, or with an older `round`, is ignored: every reset increments the
`round`, so a command or answer sent before a reset can never land after it.
Re-registering the same `id` keeps its state; a new config replaces it only
while it is `ready`. The registry keeps the 200 most recent activities.

An activity can name its slide (`slide`); phones then see it only while the
audience window shows that slide, so a late reporter never leaks the next
question. The server tracks the slide through the `slide` command, which the
audience window sends on each `cracktro:slide` (not the presenter window, an
embed or an export). Phones show "Slide n of N" and the slide title, and a
late joiner or a reconnecting phone gets the current slide, activity, timer
and its own answer in its first snapshot.

### Timer

A timed quiz sends its parameters once (`{ seconds, slow, factor, elapsed,
running }`), never ticks: each screen counts down from the elapsed time in the
snapshot it received. The dramatic final seconds are part of the shared
function `shownLeft` (`room/activity.mjs`, copied verbatim into the phone
page and `engine/quiz.js`): the last `slow` displayed seconds (default 5) each
take `factor` real seconds (default 2). The server's deadline is the stretched
real length, `(seconds - slow) + slow × factor`, so a 20-second question shows
20 → 5 in 15 s, then 5 → 0 in 10 s, and closes 25 s after **Start** on the
server clock, exactly when every screen reaches 0. `slow: false` disables the
slowdown. Pausing stops the clock everywhere.

### Scoring

A correct quiz answer scores `round(500 + 500 × shownLeft / seconds)`: 500
for being right plus up to 500 for speed, using the displayed time left when
the answer reached the server. An untimed quiz gives 1000. Wrong or missing
answers score 0. Points are awarded when answers lock, remembered per
question and taken back by `reset`, so scores never double. The leaderboard
ranks cumulative scores; ties share a rank. Votes never score.

A quiz answer is final; a vote may change until it locks (`change: false`
makes it final too). Sending the same answer again is a no-op.

### What phones get

Every update computes one shared projection for all phones (the question,
answers, phase, timer, answered count) plus a small per-phone part (your
answer, your points, your rank). Before the reveal it holds neither the
correct answer nor the distribution, nor any slide ids. The presenter view
holds everything, including `correct`, live `counts` and `actions`, the
commands valid right now. Phones answer with `POST /api/input { activity,
round, choice }`; only that phone's own view refreshes until the next shared
change, which keeps a 500-phone burst of answers from fanning out 500 × 500
updates. The answered count reaches phones at the next shared change and the
presenter at once.

### Operator toolbar

The presenter window (the kiosk's private presenter view) shows a compact
toolbar for the current activity with its status (`quiz open · 12/40
answered`) and a button for each command the activity type declares; buttons
the phase does not allow are disabled, and **Reset** needs a second click. The
toolbar never shows on the projected audience window, in embeds, recordings,
the reading view, print, or on phones, and the server checks the presenter
token on every command anyway.

### Adding an activity type

Add an object to `ACTIVITIES` in `room/activity.mjs`, with its phone view in
`room/phone/page.mjs`:

```js
{ type, commands,          // id, and every operator command (the toolbar shows these)
  create(config),          // validate the deck's config; return the initial state (throw ActivityError)
  actions(state),          // the commands valid now
  command(state, action, ctx), input(state, who, data, ctx),   // true when the state changed
  view(state, ctx),        // presenter projection (may be privileged)
  shared(state, ctx),      // every phone's projection: never privileged
  you(state, who, ctx),    // one phone's small private part
  deadline(state, ctx), expire(state, ctx), reset(state, ctx) }
```

`ctx` is `{ now, participants, award(pid, points), leaders(), rank(pid) }`.
Inputs are data only: an activity never runs code from a deck or a phone.
Activities that need free-form messages, such as a multiplayer game, use the
[Pipe](#pipe) instead and keep their rules in the deck's own files.

## Pipe

The pipe lets deck code, such as a game server, exchange messages with phones
over the connections the room already holds open: the presenter's event stream
and each participant's `/api/events` stream. It relays opaque string frames on
named channels and never reads them, so any protocol can ride on it. The
[Repotown release](repotown.md) uses it to serve participants from
the presenter window.

The presenter, phone page and Repotown clients prefer **WebSocket** (`ws:` on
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
  `input` or `send` for participants). Replies are JSON `{ id, status, result }`,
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
  `{ ch, open: true }` announces an owned channel, including to late joiners.
  The built-in phone subscribes to Repotown's upstream `city-play` channel.
  **Play Repotown** opens the release-owned controls on this same listener,
  reusing the participant credential, not creating another room or identity.
  Use the back link to return to quizzes, votes and scores. Joining a game
  creates a temporary actor for that participant ID. The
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
  which serves the phone page and `/api/join`, `/api/input`, `/api/leave` and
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
  Pipe owners must validate participant data separately. Repotown shows comments
  and steering messages as plain text; set `players: false` on a Repotown slide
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
  - With `--cloudflared-tunnel` or a local tunnel behind `--room-url`, every
    phone connects through loopback. Requests on the tunnel host from
    loopback therefore skip the per-address limit, and only the room-wide
    limit applies.
  - Request bodies, header counts, stream counts, activity configs and the
    activity registry are capped. Each participant's answers are rate
    limited.
  - Unknown HTTP `Host` headers get 421; cross-origin POSTs are rejected.
    WebSocket upgrades also check the listener's allowed hosts and origins.
- **Activities.** The server owns timers, submissions and scores. Phones
  never get the correct answer, the distribution or other phones' answers
  before the reveal, and an answer after the deadline, during a pause, for
  an older round or for another activity is refused.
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
node --test skills/cracktro/room/room.test.mjs skills/cracktro/room/activity.test.mjs skills/cracktro/serve.test.mjs
node --test skills/cracktro/room/room.browser.test.mjs skills/cracktro/room/quiz.browser.test.mjs   # needs Chrome or Chromium (CHROME_PATH)
```

`activity.test.mjs` drives the room on a fake clock over HTTP: the lifecycle
and operator authorization, slide sync, the timer's stretched deadline,
scoring and answer locking, reset and repeated commands, late joins and
reconnection, what participants can see, and 64 participants answering at
once. `quiz.browser.test.mjs` runs the quiz demo deck (`room/examples/quiz/`):
the toolbar only in the presenter window, a phone at a mobile viewport with
labelled answer buttons and no horizontal scrolling, the reveal on every
screen, and, without a room, the local countdown, the reading view and print.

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
