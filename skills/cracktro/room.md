---
keywords: live room, phone, participants, serve.mjs, tunnel, audience interaction
---

# Live room

Run `serve.mjs` in Node.js (no dependencies; optional tunnel) for live phone participation:
slide following, dot voting, quizzes, unscored polls, a cumulative leaderboard and
[Repotown games](repotown.md#shared-rooms-and-participants).

```sh
node <skill-dir>/serve.mjs --dir <deck> --port 0 --room
```

| Task | Load |
|---|---|
| Flags, TLS, Cloudflare tunnel, GitHub-username joins, presence pill, join dialog, dot voting | [room-setup.md](room-setup.md) |
| `window.CracktroRoom`, presenter view shape, commands, dot input wire format | [room-api.md](room-api.md) |
| Quiz, vote and leaderboard slides (`CracktroQuiz`); activity lifecycle, timer, scoring, operator toolbar, new activity types | [room-activities.md](room-activities.md) |
| Relaying game or custom protocol frames between the presenter window and phones; transports | [room-pipe.md](room-pipe.md) |
| Security model, limits, headers, tests | [room-security.md](room-security.md) |

Rules for every room change:

- Phone/client/participant inputs: data only. Never run deck or phone code. Distrust pipe frames.
- Deck and presenter API: loopback only. Phones → participant listener only, never deck files.
- Room server: no file reads/writes or subprocesses.
- Never share `presenter:` URL; contains presenter token.
- No room → `room.js` adds no UI; local quizzes, no scoring.

Preview without `--room`; run `node <skill-dir>/verify/smoke.mjs <preview-url>`.
Expect status `{"room":false}`. Other missing APIs/resources still fail.

