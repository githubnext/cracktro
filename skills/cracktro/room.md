# Live room

Audience members join from their phones, follow the slides, and take part in dot voting, quizzes, unscored polls, a
cumulative leaderboard and [Repotown games](repotown.md#shared-rooms-and-participants) while the presenter's deck reads
the room live. The room runs in Node.js from `serve.mjs` with no dependencies; a tunnel is optional.

```sh
node <skill-dir>/serve.mjs --dir <deck> --port 0 --room
```

Load only the file for the task:

| Task | Load |
|---|---|
| Flags, TLS, Cloudflare tunnel, GitHub-username joins, presence pill, join dialog, dot voting | [room-setup.md](room-setup.md) |
| `window.CracktroRoom`, presenter view shape, commands, dot input wire format | [room-api.md](room-api.md) |
| Quiz, vote and leaderboard slides (`CracktroQuiz`); activity lifecycle, timer, scoring, operator toolbar, new activity types | [room-activities.md](room-activities.md) |
| Relaying game or custom protocol frames between the presenter window and phones; transports | [room-pipe.md](room-pipe.md) |
| Security model, limits, headers, tests | [room-security.md](room-security.md) |

Rules for every room change:

- Inputs from phones, clients and participants are data only: never run code from a deck or a phone, and treat pipe
  frames as untrusted.
- Keep the deck and presenter API on loopback; phones reach only the participant listener, never deck files.
- The room server never reads or writes files or spawns processes.
- Never share the `presenter:` URL; it carries the presenter token.
- Without a running room, `room.js` adds no UI and quiz slides run locally without scoring.

For local verification, start the preview without `--room` and run
`node <skill-dir>/verify/smoke.mjs <preview-url>`. The room status probe returns
`{"room":false}` normally; other unavailable room APIs and missing resources
still report errors.

