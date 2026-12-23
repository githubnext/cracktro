---
keywords: CracktroRoom, presenter commands, room API, dot input, slide sync
---

# Live room: `window.CracktroRoom` and presenter commands

Part of [room.md](room.md).

## `window.CracktroRoom`

| Member | Description |
|---|---|
| `status()` | `off` (no room), `locked` (no token; count only), `connecting`, `live`, `offline` (reconnecting), `denied` (token rejected and discarded) |
| `state()` | The latest presenter view, or `null` |
| `on(fn)` | Calls `fn(state, status)` now and on every update; returns an unsubscribe function |
| `command(body)` | Sends a presenter command; resolves to the new state |
| `openJoin()`, `closeJoin()`, `joinOpen()` | Open, close or query the join dialog |
| `activity(config)`, `act(id, action, round)` | Register an activity and make it current; run an operator command on it ([room-activities.md](room-activities.md#activities)) |
| `pipe(channel, handlers)` | Own a pipe channel in this window; returns `{ send(to, frame), close() }` ([room-pipe.md](room-pipe.md)) |

Presenter view:

```js
{ version, max, count,
  join: { url, base, key, code, paused, qr: { size, path } },
  participants: [{ id, login, avatar, anonymous, score }],   // avatar: https://avatars.githubusercontent.com/<login>?s=96, null when anonymous
  slide,                      // { index, total, id, title } the audience window last showed, or null
  dots,                       // { round, slots } or null during a visible quiz
  leaders,                    // the top 10 cumulative scores: [{ id, login, avatar, anonymous, score, rank }]
  activity }                  // the current activity, or null
```

## Commands

Idempotent; safe from both windows.

| `op` | Fields | Effect |
|---|---|---|
| `activity` | `activity`, `id`, `action`, `round` | Register and activate `activity` (`type`, `id`); run `action` only for current `id` and matching `round` if given. Either operation alone allowed. `activity: null` clears current activity |
| `slide` | `index`, `total`, `id`, `title` | The slide the audience window shows; `engine/room.js` sends it and phones follow it |
| `dots` | `action: "clear"`, `round` | Reset the current slide's dots using `dots.round`, keeping everyone in place |
| `rotate` | | Issue a new join key and code; resume typed codes if paused |
| `kick` | `participant` | Remove a participant and issue a new join key and code, so the removed phone can't rejoin |

## Dot input

- `dots.slots` holds `"high"`, `"low"`, `"none"` (undecided) or `null` (vacant) in grid order.
- Phones get only `dots: { round }`, their zero-based `you.slot` and their own `you.dot`.
- Vote with `POST /api/input { dot: "high" | "low" | "none", round }` (`"none"` undoes).
- Use dot round, never activity round. Clear/navigation increments it; stale votes ignored.
