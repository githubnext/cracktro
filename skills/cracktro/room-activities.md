---
keywords: live room, quiz, vote, leaderboard, activities, scoring, timer
---

# Live room: quizzes, votes, leaderboard and activities

[Room](room.md) · [Survey design, timing and room-free delivery](survey-design.md)

## Live quizzes

Load `engine/quiz.js` after `room.js`; `scaffold.mjs` adds both for `CracktroQuiz`.
Demo (three quizzes, vote, leaderboard):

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
| `correct` | | Quiz only: index of the right answer. Phones never see it before the reveal |
| `seconds` | 20 (quiz), none (vote) | 5-600, or `null` for no timer |
| `slow` | `{ seconds: 5, factor: 2 }` | Dramatic final seconds; `false` for a steady countdown |
| `timer` | `"bar"` | `"bar"` (bar and big number), `"ring"`, `"digits"`, or `false` to hide |
| `identities` | Claude, Copilot, Codex, Pi | Array of `{ name, color, shape, icon }` in answer order, or `"letters"` for A-D |
| `music` | `true` | `true` uses `sound.quiz` from `CracktroQuiz.synth` (else the built-in techno bed), `"techno"` forces the bed, `false` is silent |
| `kicker`, `notes`, `group` | | Small label above the question; speaker notes; tour group |
| `change` | `true` | Vote only: `false` makes a vote final like a quiz answer |

**Answer identities.**

- Supply name, `#rrggbb` accent, silhouette (`triangle`, `diamond`, `circle`, `square`, `star`,
  `hexagon`) and text. Never colour alone. Screen reader: "Claude: Nothing else".
- Defaults: Claude (orange triangle), Copilot (purple diamond), Codex (white circle), Pi (electric-green square);
  votes with 5-6 answers add a yellow star and a blue hexagon.
- No built-in logos. Check usage terms per [brand.md](brand.md) before bundling official `icon` files.
- Use distinct Cracktro designs; avoid Kahoot's signature answer shapes.

**Running it.**

- Projected window: press → for Start, Reveal, next slide. No autostart.
- Presenter (P): [operator toolbar](#operator-toolbar).
- No room (Pages, PDF, second viewer) → local countdown/reveal, no scoring; ← resets.
- Reconnecting → advance without sending command.
- Reading: question, choices, correct answer, scoring rule. PDF: revealed answer.

**Music.** `CracktroQuiz.synth(def, { volume })` is `CracktroDeck.synth` plus `sound.quiz`: an original procedural
theme with seamless loops for lobby, question (tempo and layers rise with the countdown), final seconds (snare roll and
break-timer ticks), pause, reveal stinger and leaderboard celebration; every transition lands on the next sixteenth.

- Plays only in the audience window, never the presenter window or phones; follows mute (M); starts after the first
  key or click (browser autoplay rules). Level: `sound.quiz.volume(v)`.
- Reduced motion stops the countdown pulse, reveal animation and confetti.

## Activities

Leave activity state, timing, submissions, deadline enforcement and scoring to the room server.
Windows and phones only render state and send inputs. Build with
`CracktroQuiz.slide`/`vote`/`leaderboard`; send deck commands with
`CracktroRoom.activity(config)` and `CracktroRoom.act(id, action, round)` ([room-api.md](room-api.md)).

### Lifecycle

Quizzes and votes run `ready → open ⇄ paused → locked → revealed`; a quiz can then show the `leaderboard`. A question
waits in `ready` for an explicit **Start**. The leaderboard activity runs `ready → revealed`.

| Command | Valid in | Effect |
|---|---|---|
| `start` | `ready` | Open answers and start the timer |
| `pause` / `resume` | `open` / `paused` | Stop and restart the timer; no answers while paused |
| `lock` | `open`, `paused` | Close answers and award points (quiz) |
| `reveal` | `open`, `paused`, `locked` | Lock if needed, then show the correct answer and distribution |
| `leaderboard` | `revealed` (quiz) | Show the cumulative top 10 on phones |
| `reset` | any but `ready` | Back to `ready`: drop every submission and take back this question's points |

- Idempotent. Ignore invalid phases, inactive activities and stale `round` values.
  Reset increments `round`.
- Same `id` → retain state. Replace config only while `ready`. Keep latest 200 activities.
- Set `slide` to restrict phone visibility to matching audience slide. Only audience window
  sends `slide` on `cracktro:slide`; never presenter, embeds or exports.
- Phones: "Slide n of N" + title. Join/reconnect snapshot: current slide, activity, timer, own answer.

### Timer

- Send `{ seconds, slow, factor, elapsed, running }` once; never ticks. Count down locally from `elapsed`.
- Copy `shownLeft` (`room/activity.mjs`) verbatim into phone page and `engine/quiz.js`.
  Last `slow` displayed seconds (default 5) each take `factor` real seconds (default 2).
- Server deadline = `(seconds - slow) + slow × factor`: a 20-second question shows 20 → 5 in 15 s, 5 → 0 in 10 s,
  and closes 25 s after **Start** on the server clock, exactly when every screen reaches 0.
- `slow: false` disables the slowdown. Pausing stops the clock everywhere.

### Scoring

- Correct quiz answer: `round(500 + 500 × shownLeft / seconds)`, using the displayed time left when the answer reached
  the server. Untimed quiz: 1000. Wrong or missing: 0. Votes never score.
- Award once per question at lock; `reset` revokes. Rank cumulative scores; share tied ranks.
- Quiz answers final. Votes editable until lock unless `change: false`. Ignore duplicates.

### What phones get

- Shared: question, choices, phase, timer, answered count. Private: own answer, points, rank.
- Before reveal: no correct answer, distribution or slide ids.
- Presenter: full state including `correct`, live `counts` and valid `actions`.
- `POST /api/input { activity, round, choice }` → refresh sender only.
  Presenter gets count immediately; phones on next shared change.

### Operator toolbar

- Presenter/private kiosk only: status (`quiz open · 12/40 answered`), button per command.
  Disable invalid commands; confirm **Reset** with second click.
- Never project, embed, record, print or show on phones or in Reading.
  Verify presenter token server-side on every command.

### Adding an activity type

Add an object to `ACTIVITIES` in `room/activity.mjs`, with its phone view in `room/phone/page.mjs`:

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

- `ctx` is `{ now, participants, award(pid, points), leaders(), rank(pid) }`.
- Inputs are data only: an activity never runs code from a deck or a phone.
- Free-form messages → [Pipe](room-pipe.md). Keep rules in deck files.
