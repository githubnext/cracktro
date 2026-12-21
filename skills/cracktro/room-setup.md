# Live room: run, join and dot voting

Part of [room.md](room.md).

## Run it

Open the deck's slide map (`G`) and expand **Room mode** for a quick guide to starting a room and inviting participants.
It recommends [Cloudflare Quick Tunnel](#cloudflare-quick-tunnel) when phones can't reach the presenter's local network.
Like **Keyboard and touch**, the guide starts collapsed each time you open the map.

```sh
node <skill-dir>/serve.mjs --dir <deck> --port 0 --room
node <skill-dir>/serve.mjs --dir <skill-dir>/room/examples --serve <skill-dir> --port 0 --room   # demo deck
```

The server prints:

- `presenter:` the deck URL with the presenter token in its fragment (`#room=…`). Open this exact URL on the
  presenting machine; never share it. `engine/room.js` moves the token to `sessionStorage` and strips it from the
  address bar; a presenter window opened from the deck inherits it.
- `room:` the participant origin. Phones scan the join dialog's QR code, or open this URL and type the 6-character
  join code. A short `--room-url` is easier to type.

| Flag | Default | Meaning |
|---|---|---|
| `--room` | off | Start the participant listener and the presenter room API |
| `--room-host <addr>` | `0.0.0.0` (`127.0.0.1` with `--cloudflared-tunnel`) | Participant listener address |
| `--room-port <n>` | `4330` | Participant listener port (`0` picks a free one) |
| `--room-url <origin>` | LAN address | Public origin phones open, such as an `https://` tunnel; no path |
| `--cloudflared-tunnel` | off | Start a temporary public HTTPS tunnel for the participant listener |
| `--room-cert <pem>`, `--room-key <pem>` | none | Serve the participant listener over TLS (both required) |
| `--room-max <n>` | `500` | Participant cap |

Without TLS on venue Wi-Fi the server warns that participant traffic is unencrypted; use `--room-cert`/`--room-key`
or an HTTPS tunnel.

### Cloudflare Quick Tunnel

When phones can't reach the presenter's network, put
[`cloudflared`](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) on `PATH`
and run `serve.mjs --dir <deck> --room --cloudflared-tunnel`.

- `serve.mjs` runs `cloudflared tunnel` against the participant port (including one picked by `--room-port 0`).
- The `room:` URL and QR code use the temporary `https://<name>.trycloudflare.com` address. The phone page is public
  and traffic goes through Cloudflare; joining still needs the key or code. Deck and presenter API stay on loopback.
- Leave `--room-host` unset (or use a loopback/wildcard address) so `cloudflared` connects over loopback. Omit
  `--room-url` and `--room-cert`/`--room-key`: Cloudflare provides the URL and terminates HTTPS.
- Stopping the preview stops the tunnel. If the tunnel fails, the preview exits; it never falls back to a LAN URL.
- For a stable hostname or another provider, run your own tunnel to the participant port and pass its origin as
  `--room-url`.

## Joining with a GitHub username

Participants join with their github.com username; phone and join dialog show `@handle` and avatar. A username
(any case) can be in the room once: a second join gets "@handle is already in the room" (409) until the first leaves
or is kicked.

1. The phone checks `GET https://api.github.com/users/<login>` (unauthenticated). 404 or an organization is refused
   on the phone; a match joins with the canonical login and `resolved: true`.
2. If the phone gets no answer (GitHub allows 60 unauthenticated requests/hour per address, which venue Wi-Fi spends
   fast, or the API is blocked), it joins with the typed `login` alone and the room server resolves it with
   `gh api users/<login>` using the presenter's `gh` login (`room/github.mjs`). Lookups are cached and coalesced per
   username and share a room-wide budget (burst 30, then 2/s). Without a working `gh`, such joins get 503 and the
   phone asks to retry.

Anonymous: `mona` or `ducky` (any case) skip both lookups, any number of people can use them at once, and show as
"Mona"/"Ducky" with the mascot from `engine/assets/avatars/` (the deck loads it beside `engine/room.js`; phones get
`/avatars/<name>.jpg`, which `serve.mjs` reads and passes in). `avatar: null`, `anonymous: true`. The real GitHub
accounts mona and ducky can only join anonymously.

`POST /api/join` takes `{ key | code, login, resolved? }` and returns `{ token, id, login, avatar, anonymous }`.
Usernames are self-declared, not authenticated: anyone with the key or code can claim any username not already in the
room. The presenter can kick an impostor.

## Presence pill and join dialog

Load `room.js` after `runtime.js`. `scaffold.mjs` copies it when the deck mentions `CracktroRoom` or `room.js`, or with
`--with room`:

```html
<script src="./runtime.js"></script>
<script src="./room.js"></script>
```

Without a running room (static export, Pages, PDF, `serve.mjs` without `--room`) `room.js` does nothing and adds no UI.

**Pill** (top-right, room mode only):

- Shows the live count ("12 joined"), "room…" while connecting, "room offline" while reconnecting. Filled dot = live,
  hollow ring = not live (state never relies on colour alone).
- Visible in audience, presenter, tour, kiosk and lobby views; never faded with the idle dock. Hidden in embeds, video
  recordings, print and the reading view. Moves left of the speaker panel (presenter view) and below the tour panel.
- A loopback deck window without the presenter token still shows the count, polled from the token-free `status`
  endpoint. Its status is `locked`; its dialog only explains how to open the presenter URL and never shows the QR
  code, join code or who joined.

**Join dialog** (click the pill):

- QR code encoding the join URL with the 128-bit join key; the join URL and 6-character code as text (grouped,
  "K7P 4QX"); joined count and cap.
- The 24 most recent arrivals, newest first (GitHub avatars and `@handles` or mascots; handles always inserted as text).
- The live priority grid, totals and **Clear votes**, except on quiz slides.
- **New join code**: rotates key and code; people in the room stay; the old code and QR stop working at once.
- A notice under the code when typed codes are paused ([room-security.md](room-security.md)).
- **Close**, Esc or a backdrop click closes it.
- While open it keeps the keyboard (arrows/Space don't change slides). Opening/closing in the audience or presenter
  window mirrors to the other. Kiosk mode holds the current slide while it is open.

## Live dot voting

Every participant gets one dot per slide; no setup, timer or special slide. On the phone tap **+ High priority**
(blue) or **− Low priority** (orange), switch any time, or tap the same choice again to undo (an adaptation of
[red-dot/green-dot voting](https://medium.com/uxr-microsoft/red-dot-green-dot-voting-for-prioritizing-product-investments-ff0237a4d79d)
to one proposal per slide). Dots never affect scores.

- The compact grid under the pill updates live: empty ring = no vote; filled dots carry `+`/`−` so colour isn't
  required. The phone shows its row and column in the ten-column grid.
- Positions stay fixed across votes, clears, navigation and reconnects; a leaver's spot is reused without moving
  anyone. The grid shows no names but positions are stable: don't promise a secret ballot.
- **Clear votes** (in the dialog) needs a second click within three seconds. Changing slides also clears all votes,
  even when coming back.
- A quiz replaces dot voting from the moment its slide appears (including before Start and after reveal); voting
  returns when the quiz is no longer visible. Ordinary polls and leaderboards don't interrupt it.
- Wire format: [room-api.md](room-api.md#dot-input).
