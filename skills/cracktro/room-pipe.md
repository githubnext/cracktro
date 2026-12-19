# Live room: Pipe

Part of [room.md](room.md).

The pipe lets deck code (such as a game server) exchange messages with phones over connections the room already holds:
the presenter's event stream and each participant's `/api/events` stream. It relays opaque string frames on named
channels and never reads them, so any protocol can ride on it. The [Repotown release](repotown.md) uses it to serve
participants from the presenter window.

## Transports

- Presenter, phone page and Repotown clients prefer **WebSocket** (`ws:` on HTTP, `wss:` on HTTPS); join and leave
  still use HTTP. If a socket fails they fall back to **SSE**, then **HTTP long polling** if the event stream is
  unavailable or buffered. Both HTTP modes write through the existing POST endpoints.
- Each connection negotiates independently (a phone behind a restrictive proxy can play with a presenter on WebSocket).
- A rejected token or channel claim is an error, not a reason to switch transports. In-flight writes are not replayed
  on disconnect.

Custom clients:

- **WebSocket:** upgrade the same `events?pipe=…` URL. Send the bearer token alone as the first text message, never in
  the URL. The server sends complete SSE blocks as text messages. Writes are `<numeric id> <operation>\n<JSON body>`
  (`command` or `pipe` for presenters, `input` or `send` for participants). Replies are JSON `{ id, status, result }`,
  with `retry` in seconds when throttled; id `0` reports subscription errors.
- **Long polling:** send `X-Room-Poll: new` with the authenticated events GET, then repeat the GET with the returned
  `X-Room-Poll` value; each response is a batch of SSE blocks. One pending poll per subscription. Send
  `X-Room-Close: 1` with that header to release it; an abandoned subscription expires 15 s after its last response.

## API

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

- **Channels.** 1-32 lowercase letters, digits, `_`, `.` or `-`, starting with a letter. One presenter window owns a
  channel; a second window asking for it gets `error`. A stream subscribes to at most 4 channels.
- **Presenter side.** `CracktroRoom.pipe` reopens the presenter stream as `GET events?pipe=<channels>`, claiming the
  channels. Frames to phones go in batches to `POST pipe` with `{ ch, messages: [[participantId, frame], …] }`, one
  request in flight per channel (keeps order). The reply lists recipients with no stream on the channel as `gone`.
- **Participant side.**
  - Open `GET /api/events?pipe=<channels>`; receive `event: pipe` messages `{ ch, data: [frames] }`, or
    `{ ch, closed: true }` when the owner goes away. `{ ch, open: true }` announces an owned channel, including to
    late joiners.
  - Send with `POST /api/send` and `{ ch, data: [frames] }` (1-64 strings, at most 16 KiB); needs its own stream on
    that channel and an owner. The owner receives `{ ch, from, data }`, then `{ ch, from, closed: true }` once the
    participant has no stream on the channel (closed, left or kicked).
  - The built-in phone subscribes to Repotown's upstream `city-play` channel. **Play Repotown** opens the
    release-owned controls on this listener, reusing the participant credential (no new room or identity); the back
    link returns to quizzes, votes and scores. Joining a game creates a temporary actor for that participant id. The
    presenter uses the room roster for the GitHub photo or anonymous mascot, never an identity or avatar from a game
    command.
- **Limits.** Participant sends: burst 40, then 20/s per participant, 500/s room-wide. Presenter `pipe` body ≤ 1 MiB.
  A participant stream more than 256 KiB behind is closed; keep frames well under that.
- **Compatibility.** Streams without `?pipe=` never see `event: pipe`; the phone page ignores unknown event types.
- **Trust.** Frames are untrusted participant input: act on the authenticated `from` id, never ids inside frames (see
  [room-security.md](room-security.md)).
