---
keywords: room pipe, transport, participant messages, relay, frames
---

# Live room: Pipe

Part of [room.md](room.md).

Relay opaque string frames on named channels over the presenter's event stream
and each phone's `/api/events` stream. The room never interprets frames.
See [Repotown](repotown.md) for a presenter-hosted game server.

## Transports

- Negotiate per connection: **WebSocket** (`ws:` HTTP, `wss:` HTTPS) → **SSE**
  → **HTTP long polling** if stream unavailable/buffered. Join/leave via HTTP;
  both HTTP transports write via POST.
- Rejected token/channel claim → error, never fallback. Never replay in-flight writes on disconnect.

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

- **Channels.** 1-32 lowercase letters, digits, `_`, `.` or `-`; letter first.
  ≤ 4 per stream. One presenter owner per channel; second claim → `error`.
- **Presenter side.** `CracktroRoom.pipe` claims channels by reopening `GET events?pipe=<channels>`.
  Batch `POST pipe` with `{ ch, messages: [[participantId, frame], …] }`.
  One in-flight request/channel for ordering. No recipient stream → `gone`.
- **Participant side.**
  - Open `GET /api/events?pipe=<channels>`; receive `event: pipe` messages `{ ch, data: [frames] }`, or
    `{ ch, closed: true }` when the owner goes away. `{ ch, open: true }` announces an owned channel, including to
    late joiners.
  - Send with `POST /api/send` and `{ ch, data: [frames] }` (1-64 strings, at most 16 KiB); needs its own stream on
    that channel and an owner. The owner receives `{ ch, from, data }`, then `{ ch, from, closed: true }` once the
    participant has no stream on the channel (closed, left or kicked).
  - Built-in phone → `city-play`. **Play Repotown** opens release controls on same listener;
    reuse participant credential, room and identity. Back → quizzes, votes and scores.
    Join → temporary actor per participant id. Use roster for GitHub photo/anonymous
    mascot; never trust identity or avatar from game commands.
- **Limits.** Participant sends: burst 40, then 20/s per participant, 500/s room-wide. Presenter `pipe` body ≤ 1 MiB.
  A participant stream more than 256 KiB behind is closed; keep frames well under that.
- **Compatibility.** Streams without `?pipe=` never see `event: pipe`; the phone page ignores unknown event types.
- **Trust.** Frames are untrusted participant input: act on the authenticated `from` id, never ids inside frames (see
  [room-security.md](room-security.md)).
