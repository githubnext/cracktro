# Live room: quizzes, votes, leaderboard and activities

Part of [room.md](room.md). For question design, timing and room-free delivery, see [Survey design](survey-design.md).

## Live quizzes

`engine/quiz.js` (`CracktroQuiz`, needs `room.js`) turns a question into a slide. Load it after `room.js`;
`scaffold.mjs` adds both when a deck uses `CracktroQuiz`. Demo deck with three quizzes, a vote and a leaderboard:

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

- Each answer has a name, `#rrggbb` accent colour, silhouette (`triangle`, `diamond`, `circle`, `square`, `star`,
  `hexagon`) and text, so none depends on colour alone; screen readers read "Claude: Nothing else".
- Defaults: Claude (orange triangle), Copilot (purple diamond), Codex (white circle), Pi (electric-green square);
  votes with 5-6 answers add a yellow star and a blue hexagon.
- No logos are drawn. Per [brand.md](brand.md), bundle official artwork only after checking its usage terms, then pass
  it as an `icon` file in the deck.
- For new quiz designs, avoid Kahoot's signature shape-based answer treatment; use a distinct Cracktro design.

**Running it.**

- In the projected window → drives the question: Start, Reveal, next slide. A question always waits for Start.
- The presenter window (P) shows the [operator toolbar](#operator-toolbar).
- Without a room (Pages, PDF, a second viewer) the slide runs a local countdown and reveal with no scoring; ← resets.
- While the room reconnects, → moves on instead of sending a command.
- The reading view lists question, answers, correct answer and scoring rule; a PDF shows the revealed answer.

**Music.** `CracktroQuiz.synth(def, { volume })` is `CracktroDeck.synth` plus `sound.quiz`: an original procedural
theme with seamless loops for lobby, question (tempo and layers rise with the countdown), final seconds (snare roll and
break-timer ticks), pause, reveal stinger and leaderboard celebration; every transition lands on the next sixteenth.

- Plays only in the audience window, never the presenter window or phones; follows mute (M); starts after the first
  key or click (browser autoplay rules). Level: `sound.quiz.volume(v)`.
- Reduced motion stops the countdown pulse, reveal animation and confetti.

## Activities

An activity is shared state the room server owns: a live quiz, an unscored vote or the leaderboard. The server keeps
the timer, takes submissions, closes answers at the deadline and scores; deck windows and phones only render state and
send inputs. Decks build them with `CracktroQuiz.slide`/`vote`/`leaderboard`; the deck sends commands with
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

- Commands are idempotent; one that doesn't fit the phase is a no-op (two windows and double clicks are safe).
- A command for a non-current activity or an older `round` is ignored. Every reset increments `round`, so nothing sent
  before a reset lands after it.
- Re-registering the same `id` keeps its state; a new config replaces it only while `ready`. The registry keeps the
  200 most recent activities.
- An activity can name its `slide`; phones then see it only while the audience window shows that slide, so a late
  reporter never leaks the next question. The server tracks the slide through the `slide` command, sent by the
  audience window on each `cracktro:slide` (not the presenter window, an embed or an export).
- Phones show "Slide n of N" and the title. A late joiner or reconnecting phone gets the current slide, activity,
  timer and its own answer in its first snapshot.

### Timer

- A timed quiz sends its parameters once (`{ seconds, slow, factor, elapsed, running }`), never ticks; each screen
  counts down from the snapshot's elapsed time.
- The final seconds live in the shared function `shownLeft` (`room/activity.mjs`, copied verbatim into the phone page
  and `engine/quiz.js`): the last `slow` displayed seconds (default 5) each take `factor` real seconds (default 2).
- Server deadline = `(seconds - slow) + slow × factor`: a 20-second question shows 20 → 5 in 15 s, 5 → 0 in 10 s,
  and closes 25 s after **Start** on the server clock, exactly when every screen reaches 0.
- `slow: false` disables the slowdown. Pausing stops the clock everywhere.

### Scoring

- Correct quiz answer: `round(500 + 500 × shownLeft / seconds)`, using the displayed time left when the answer reached
  the server. Untimed quiz: 1000. Wrong or missing: 0. Votes never score.
- Points are awarded at lock, remembered per question and taken back by `reset`, so scores never double. The
  leaderboard ranks cumulative scores; ties share a rank.
- A quiz answer is final; a vote may change until lock (`change: false` makes it final). Resending the same answer is
  a no-op.

### What phones get

- Each update computes one shared projection for all phones (question, answers, phase, timer, answered count) plus a
  small per-phone part (your answer, points, rank).
- Before the reveal it holds neither the correct answer, the distribution nor any slide ids.
- The presenter view holds everything, including `correct`, live `counts` and `actions` (commands valid now).
- Phones answer with `POST /api/input { activity, round, choice }`; only that phone's view refreshes until the next
  shared change (so a 500-phone burst doesn't fan out 500 × 500 updates). The answered count reaches phones at the
  next shared change and the presenter at once.

### Operator toolbar

- The presenter window (and the kiosk's private presenter view) shows a compact toolbar for the current activity: its
  status (`quiz open · 12/40 answered`) and a button per command the type declares. Buttons the phase disallows are
  disabled; **Reset** needs a second click.
- Never shown on the projected audience window, embeds, recordings, the reading view, print or phones. The server
  checks the presenter token on every command anyway.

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
- Activities needing free-form messages (such as a multiplayer game) use the [Pipe](room-pipe.md) and keep their rules
  in the deck's own files.
