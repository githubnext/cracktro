# Cracktro release notes

Use these notes with the [deck update playbook](../skills/cracktro/update.md). Apply entries for
releases after your current pin through your target release, oldest first.
These notes track breaking changes documented here; also review the release
notes for the full upgrade range.

## Recording a breaking change

Add new entries at the top of `Unreleased`. When the Release workflow cuts a
tag, it runs `node skills/cracktro/release.mjs notes <tag>`, which renames that
section to the tag and starts a new empty `Unreleased`. Entries therefore stay
under the release that introduced them; a tagged release never has entries
under `Unreleased`. Cover documented runtime and build APIs, CLI flags and
commands, configuration and data formats, and other public contracts that
existing decks or integrations depend on.

Each entry should tell an upgrading agent:

- **What broke and who is affected:** name the old API or behavior and where to
  find usages in a consuming repository.
- **How to migrate:** give the replacement and exact edits or commands. Include
  a short before/after example where it clarifies the change. Distinguish what
  scaffolding regenerates from what must be edited by hand.
- **How to verify:** give a targeted check and its expected result.

## Unreleased

### Release notes and bibliographies moved out of the skill

Installed skills no longer contain `release-notes.md`, `references.md`,
`learning/references.md`, `visual-language-references.md` or
`data-story-sources.md`. They live in the repository's `docs/` folder, and skill
guides link to them on GitHub. Agents updating a deck read the target tag's
`docs/release-notes.md` from GitHub as described in `update.md` step 3. Older
tags keep it at `skills/cracktro/release-notes.md`. The learning evidence
rules moved into `learning/SKILL.md#evidence-rules`. Repoint any integration
that read these files from the installed skill directory.

### gh-aw deck copies removed from the skill

The skill no longer ships the gh-aw talk deck's per-slide refresh recipes
(`refresh/<slug>.md`, `.sh`, `.mjs`), its `refresh/deck.json`, its slide list in
`slides.md`, the "Exact references" table in `workflow-prompts.md` or the
"gh-aw reference deck only" exceptions in `default-deck.md`. github/gh-aw owns
the current versions under `docs/src/cracktro/`. `slides.md` remains the
format reference (`#format`, `#editing`), and the shared helpers stay in
`refresh/` (`repo.sh`, `repo.mjs`, `evidence.mjs`, `outcomes.mjs`, `brand.mjs`,
`uas-recordings.mjs`).

Affected hosts read or ran a per-slide recipe from the installed skill, for
example `.github/skills/cracktro/refresh/<slug>.md` in a refresh plan, prompt
or workflow. Move each plan the deck uses to the `refresh/` folder beside the
layout's `slides` file and keep sourcing the shared helpers from the skill.
Copy gh-aw recipes only from
[github/gh-aw `docs/src/cracktro/refresh`](https://github.com/github/gh-aw/tree/main/docs/src/cracktro/refresh),
then re-measure their baselines for your repository. Verify with
`git grep -nE "skills/cracktro/refresh/[a-z0-9-]+\.(md|sh|mjs)"`: only the
shared helpers above should match.

## v0.7.3

### GitHub skin follows the deck's colour scheme

The built-in `github` skin no longer forces light mode. New tutorial and light
starters select it by default; scaffolding does not overwrite existing decks.
If an existing deck relied on the skin to force light, replace its skins entry
with `github: { ...CracktroDeck.skins.github, scheme: "light" }`. Move any
GitHub light token overrides to `lightTokens`. Verify with
`?skin=github` under a dark system preference: an auto deck uses the `#0d1117`
canvas, or keeps `#f1f5f2` if the skin still forces light.

### Statistical worker snapshots and batch limits

The six [statistical factories](../skills/cracktro/sim/catalog.md) still accept their existing
examples. Re-scaffold `sim` and the worker modules together. Snapshots add
`state.report`, samples include a design, and dataset columns can include
empty repeated fields. Compare the domain fields you consume instead of
requiring exact object keys. `report.step` differs across batch sizes even
when the estimates agree. Monte Carlo now limits both trials and total input
draws per batch to 1,000,000,000. Multiply `batch` by the sum of all experiments'
input counts. If above the limit, split the trials across steps without resetting
the worker (e.g. two inputs allow 500,000,000 trials per step).
Check the final `state.samples` and paired estimates for the same seed.

## v0.7.2

### Built-in GitHub skin and skin CSS

Not breaking. The runtime exports built-in skins on `CracktroDeck.skins`;
`github` is the GitHub Universe light look. Skins also accept `css`, applied
only while the skin is active. New tutorial and light decks list `github`;
rerunning the scaffold preserves an existing `deck.js`, so to adopt it add
`github: CracktroDeck.skins.github` to that deck's skins (see the
[theme guide](../skills/cracktro/theme-skins.md#built-in-skins)). Verify with `?skin=github`: the
canvas is `#f1f5f2` and `document.documentElement.dataset.skin` is `github`.

## v0.7.0

### Opt-in WebGL slide layers

Slides can import `loadShaderLayer` from `shaders.js` to draw a reviewed
GLSL fragment file with the slide clock. Scaffolding copies the helper only
when requested or referenced. Keep accessible HTML/SVG as the fallback; see
the [shader authoring guide](../skills/cracktro/shaders.md). The starter adds
`#feature-shaders`, a factory burst board drawn with
`assets/shaders/factory-burst.frag`, with an F* proof of its shader decoding
and queue model; existing decks are unchanged.

### Evidence repin no longer writes partial updates

`refresh/evidence.mjs repin` used to update excerpts it could locate even when
others were stale or missing. Repin now leaves all deck and configured test
files unchanged when an excerpt fails. If a script calls `repin`, handle the
failure before consuming any updates: fix or remove the blocking excerpts and rerun
`node <skill-dir>/refresh/evidence.mjs repin <ref> --json`. Consumers of
`check --json` should treat `skipped` snapshots as not compared, not verified or
failed, and handle per-excerpt diagnostics for invalid or unverifiable configs.
Verify that a stale excerpt blocks updates to a second, movable excerpt, then
fix the stale excerpt and rerun to confirm both pins update.

### Displayed numbers use the Cracktro formatter (`deck/use-cracktro-formatter`)

- **What broke and who is affected:** `build/cli.mjs --lint` (and `lintDeck` /
  `verify/ci.mjs`) now reports `deck/use-cracktro-formatter` as an error for
  `Intl.NumberFormat` and `.toLocaleString(...)` in deck code: `deck.js`,
  `deck/<id>.js`, inline scripts and other deck-owned scripts loaded by
  `index.html`. Engine files and deck tests are exempt, and
  `new Date(...).toLocaleString(...)` is allowed. Find usages with
  `grep -rnE "Intl\.NumberFormat|toLocaleString\(" <deck>/deck.js <deck>/deck`.
- **How to migrate:** Replace each call with
  `window.CracktroMeasurements.format({ value, unit, digits })`, and delete
  per-slide `fmt`/`nf` wrappers:

  ```js
  // before
  const fmt = n => n.toLocaleString("en-US");
  label.textContent = `${fmt(runs)} runs · ${Math.round(share).toLocaleString("en-US")}%`;
  // after
  const { format } = window.CracktroMeasurements;
  label.textContent = `${format({ value: runs })} runs · ${format({ value: share, unit: "%", digits: 0 })}`;
  ```

  Use `digits` where the old code rounded (`Math.round` → `digits: 0`,
  `toFixed(1)` → `digits: 1`). `format` throws on missing or non-finite values,
  so show a dash (`—`) before calling it when a value can be absent. Load the
  module by adding `<script defer src="./measurements.js"></script>` after
  `runtime.js` in `<deck>/index.html`; scaffolding copies `measurements.js` once
  the deck mentions `CracktroMeasurements` but does not edit an existing
  `index.html`. Format dates with `Intl.DateTimeFormat` or
  `toLocaleDateString()` instead.
- **How to verify:** Run `node <skill-dir>/scaffold.mjs` and
  `node <skill-dir>/build/cli.mjs --lint`; lint must exit 0 with zero
  `deck/use-cracktro-formatter` errors. Open the changed slides and check that
  their numbers still read the same.

## v0.6.0

### Slide organization moves to the slide map

The `--edit` preview no longer exposes the on-slide move buttons or
`/.cracktro/edit/move` endpoint. Refresh the installed runtime with the normal
scaffold update, then open the slide map (`G`) → **Organize slides**. Replace
any direct calls to the old endpoint with the map's staged **Save** workflow.
Verify that dropping a tile changes the draft and only Save updates source.
Keep the saved `cracktro-slide-placement` metadata in `index.html` when
publishing or manually editing a deck that uses these overrides.

## v0.5.13

### MSAGL and reflection are part of the Cracktro skill

The standalone skill paths `skills/msagljs` and `skills/cracktro-reflection`
are no longer installable. Install or update `skills/cracktro` instead; its
MSAGL reference and reflection playbook are now at
`msagl/SKILL.md` and `reflection/SKILL.md`. Replace any `gh skill install`
command that names either old path with the Cracktro skill install command.
For reflection, start a fresh session and use `/cracktro reflect on the
"<session description>" session`; do not invoke the old `/cracktro-reflection`
command. For graph work, run the Cracktro scaffold with `--with graph` and use
`graph.md`, `diagram-layout.md`, and `graph/layout.mjs`; do not install
`@msagl/core` directly in a deck.

Verify by checking that the installed skill contains `msagl/SKILL.md` and
`reflection/SKILL.md`, then scaffold the deck with `--with graph` and run the
reflection digest tests from the Cracktro source checkout.

### The simulator demo now ships the pipeline, not the fractional review queue

Search older decks for `assets/sim/review-queue.js`. The scaffold and runtime
bundle no longer supply that worker. `--with sim-demo` still works and now
copies the same files as `--with pipeline`. Scaffolding does not rewrite slide
code or remove a previously copied worker. Keep that file with your deck if
you need the exact fractional-flow behavior until you migrate.

For the original `#feature-simulation`, adapt the current
[starter slide](../skills/cracktro/starter/deck/feature-simulation.js), keeping the ID. Run
`node <skill-dir>/scaffold.mjs --with pipeline`. For a custom slide, use
[`CracktroSim.pipeline`](../skills/cracktro/simulator-engineering.md#discrete-event-pipelines) with Preparation
and Review stages. Replace `agents`, `arrivals`/`prepRate` and `burst` inputs
with `SetWorkers`, `SetTiming` (interval = time units per hour / hourly rate)
and `Inject`. Plot `stages[i].queued` and `completed` as whole jobs, not
sixteenths; sample history from snapshots. Verify 1 → 2 → 4 agents moves
the backlog to review at the starter defaults and Add work injects ten jobs.
Remove the old file only after all references have been migrated.

## v0.5.6

### Voice synthesis now preserves punctuation

Recorded voice generation now passes caption punctuation through phonemization
to Kokoro, improving pauses and intonation. Existing voice tables are stale;
from the deck checkout, run `node "$SKILL_DIR/tts/voice.mjs" build` and then
`node "$SKILL_DIR/tts/voice.mjs" check`. The rebuild uses the same captions and
voice presets; no deck source edits are needed, and the WebM/Opus format is
unchanged.

## v0.5.5

### Recorded voice generation requires Chromium WebGPU

`tts/voice.mjs build` now uses local Kokoro speech presets on hardware WebGPU.
Remove `--python`, `--device`, `--jobs`, `--threads` and legacy venv settings
from scripts. Replace `tts/voice.mjs voices` and custom Qwen reference clips
with `voice` preset IDs in `tts/voice.json`. Run `node "$SKILL_DIR/tts/bootstrap.mjs"`
once on the GPU-enabled host, then `node "$SKILL_DIR/tts/voice.mjs" build` and
`node "$SKILL_DIR/tts/voice.mjs" check` from the deck checkout. The new voices
invalidate the old fingerprint, so rebuild the whole track. The WebM/Opus files,
caption hashes, and browser playback fallback retain the same format.

### One file per slide (`deck/one-file-per-slide`)

- **What broke and who is affected:** `build/cli.mjs --lint` (and `lintDeck` /
  `verify/ci.mjs`) now enforces `deck/one-file-per-slide` as an error. Decks
  that pass `slides` to `CracktroDeck.create({ slides })`, register slides
  directly inside `<deck>/deck.js`, or register more than one slide in a single
  `<deck>/deck/*.js` module (`CracktroDeck.slide`, `CracktroKinetic.slide`,
  `CracktroQuiz.slide`, `CracktroQuiz.vote`, `CracktroQuiz.leaderboard`) fail
  static lint. `scaffold.mjs` now scaffolds per-slide `<deck>/deck/<id>.js`
  modules by default in `--minimal` and `--scheme light` as well as the
  tutorial (`--modular` remains accepted for compatibility).
- **How to migrate:** Run `node <skill-dir>/split-deck.mjs` (or
  `node <skill-dir>/build/cli.mjs --split`; preview first with `--dry-run`) to
  split declarative `deck.js` `slides` arrays/factories and multi-slide
  `deck/*.js` modules into `<deck>/deck/<id>.js`, lift shared `deck.js` helpers
  into `kit`, and rewrite `<script>` tags in `<deck>/index.html`. Scaffolding
  does not rewrite existing authored decks automatically. If `deck.js` builds
  `slides` imperatively with loops (`slides.push(...)`), move shared builders
  into `kit` in `<deck>/deck.js`, create one `<deck>/deck/<id>.js` module per
  slide calling `CracktroDeck.slide({ id, build })`, and sync `<script>` tags
  with `node <skill-dir>/scaffold.mjs --sync-scripts`.
- **How to verify:** Run `node <skill-dir>/split-deck.mjs --check` and
  `node <skill-dir>/build/cli.mjs --lint`; both must exit 0 with zero
  `deck/one-file-per-slide` errors. Review the generated diff and exercise
  navigation, steps and styling in a browser: `--check` does not verify
  behavioral equivalence, and `scope: true` does not scope styles inserted by
  builders or kept in shared CSS. Reconcile any mismatch between the preserved
  slide registration order and `<slides>`.

  The splitter now refuses invalid (non-kebab-case) IDs, conflicting output
  paths, and an existing `index.html` without the script anchors it must
  replace. Fix the IDs or conflicts and put each relevant script tag on its
  own line before rerunning; use `--dry-run` to inspect the plan.

## v0.5.1

### Content headings must not start with the band title

`story/check.mjs` now fails on repeated band-title prefixes, even with `--no-rank`.
In each flagged slide and its `<slides>` heading, replace e.g. **Security: Tokens
expire** with **Tokens expire**. Preserve the slide id, refresh its rank and
rerun `story/check.mjs` until no band-title errors remain.

## v0.4.1

### City moves to Repotown

**Breaking:** City is no longer implemented or maintained inside Cracktro.
Decks use the checksum-pinned `githubnext/repotown` **v0.0.2** release through
`CracktroRepotown.slide`, or call `RepoTown.mount` with their existing
`CracktroRoom`. The same room roster and authenticated participant pipes power
game play; no second room is created.

Migrate `city.js` to `repotown.js`, `CracktroCity.slide` to
`CracktroRepotown.slide`, and other `CracktroCity` APIs to `RepoTown` after
`await CracktroRepotown.load()`. Replace `--with city` with
`--with repotown`, rerun scaffolding and delete stale City assets from decks.
Keep the entire scaffolded `repotown/` directory together: the release now
uses native browser modules and a module worker. Replace `registerGame` files
with a built-in game ID from `RepoTown.games` and data-only game options.
Slide leave now destroys the mount and releases game channels; re-entering
starts from authored options rather than resuming a parked simulation.
`serve.mjs` City flags and programmatic City modes are removed; use Repotown's
server for standalone play, live GitHub access, cloud tasks and history mining.
The engine sources, game tools, protocol models and City maintenance workflows
now belong upstream. See [Repotown integration](../skills/cracktro/repotown.md) for examples,
participant behavior and release upgrade instructions. Verify with
`node --test skills/cracktro/repotown/repotown.test.mjs` and the room integration
tests; game source tests run upstream.

Game WebMCP tools are release-owned: use `repotown_city_state` and
`repotown_city_query`, not `cracktro_city_*`. They are available by default
while a viewer is mounted in a browser with WebMCP.

### City safe outputs take effect on delivery

**What broke and who is affected:** simulated City workflows now finish
before their couriers arrive. Handlers for `workflow:output` or
`workflow:completed` can no longer assume the target already exists or
has been updated.

**How to migrate:** move code that reads or acts on the changed target to
`world.on("workflow:delivered", e => ...)`. Use `workflow:output` for
departure and match `e.carrier` on `workflow:delivered` or
`workflow:cancelled` to clear pending UI. Live GitHub views are unchanged.
Repo-memory files also change on arrival. Use `workflow:memory-dispatched`
for departure and `workflow:memory` for the write. Filter the latter by
`e.output === "repo-memory"` if the handler requires a branch, since
comment memory lands on a PR or issue instead.

**How to verify:** dispatch a `create-issue` workflow. The courier carries
the issue id before `world.model.byId` contains it; the issue is present
when `workflow:delivered` fires.

### Room polls become activities: live quizzes, votes and a leaderboard

**What broke and who is affected:** the live room's poll API is gone. Decks or
integrations that send `CracktroRoom.command({ op: "poll", poll })` or
`{ op: "open" | "close" | "clear", id }`, read `CracktroRoom.state().poll`, or
post to the participant endpoint `/api/vote` stop working: the server answers
400 for the old ops and 404 for `/api/vote`. Search a consuming repository for
`op: "poll"`, `"open"`, `"close"`, `"clear"`, `.poll` and `/api/vote`. Decks that
only show the presence pill and join dialog are unaffected.

**How to migrate:** prefer the slides in `engine/quiz.js` (`room.md`, "Live
quizzes"), which register and drive their activity for you. Add `quiz.js` after
`room.js` (rerun `scaffold.mjs`, which adds it when a deck uses
`CracktroQuiz`):

```js
// before
CracktroRoom.command({ op: "poll", poll: { id: "q1", question, kind: "choice", choices, correct: 2, seconds: 20 } });
CracktroRoom.command({ op: "open", id: "q1" });
// after: a slide
CracktroQuiz.slide({ id: "q1", question, answers: choices, correct: 2, seconds: 20 });
// or by hand
CracktroRoom.activity({ type: "quiz", id: "q1", question, answers: choices, correct: 2, seconds: 20 });
CracktroRoom.act("q1", "start");
```

`kind: "yesno"` becomes `{ type: "vote", answers: ["Yes", "No"] }` (or a quiz
with two answers). `open` becomes `start`, `close` becomes `lock` (or `reveal`),
and `clear` becomes `{ op: "activity", activity: null }`. Read
`state().activity` instead of `state().poll`; `correct` and `counts` are there,
and `actions` lists the commands valid now. Phones post
`/api/input { activity, round, choice }`. Timed questions now run their last 5
displayed seconds at half speed (a 20 s question closes 25 s after Start); pass
`slow: false` for the old steady timer. Quiz scores are now
`round(500 + 500 × shownLeft / seconds)` per correct answer.

**How to verify:** run `node --test skills/cracktro/room/activity.test.mjs`
and open the deck with `serve.mjs --room`: the quiz slide shows Start in the
presenter window's toolbar, and a phone that joins sees the question after
Start.

### City Ctrl-click opens item details

Ctrl-click on a City map item on Windows or Linux (Command-click on macOS) now opens an in-game
dialog instead of a new tab. Update deck instructions and interaction tests to
use middle-click, select then `O`, or the dialog's linked ID to open GitHub.

## v0.4.0

### City maps reserve `d` for the dependency district

**What broke and who is affected:** the city now draws `dependencies` as
electrical towers and power lines, and the default map legend gains
`d: "dependency"`. A city map that uses `d` as a pin character, or as a custom
tile in `legend`, now throws because pins cannot reuse legend tiles. Search a
consuming repository's `defineMap` calls and map files for a `d` pin or legend
key.

**How to migrate:** rename the custom `d` pin or tile to an unused character
and update the grid rows that use it. Before: `pins: { d: ["#12"] }` with a `d`
in the grid. After: `pins: { k: ["#12"] }` with a `k` in the grid. To zone
dependencies in a custom map, draw `d` blocks. Data without `dependencies` is
unchanged.

**How to verify:** open the city slide. It loads without a map error, and
`CracktroCity.summarize(model).dependencies` matches the number of
`dependencies` rows.

### The city's ♪ sound button is gone; city sound follows the deck's sound

**What broke and who is affected:** `CracktroCity.view` and
`CracktroCity.slide` no longer add a ♪ button (`button.ccity-sound`) to the
city toolbar. In a deck with sound, city sound now follows the deck's own
sound button and `M`, so the deck's choice (not `cracktro-city-sound` in
`localStorage`) decides whether the city plays. `M` on the map and
`viewer.setSound(on)` turn the deck's sound on or off too. Decks or tests that
query, style or click `.ccity-sound` are affected: search a consuming
repository for `ccity-sound`.

**How to migrate:** remove references to `.ccity-sound`. To turn sound on from
script, call `viewer.setSound(true)` or the new `CracktroDeck.deck().sound(true)`
from a user gesture; `CracktroDeck.deck().soundState()` reports `{ available,
on }` and the window event `cracktro:sound` (`detail.on`) announces changes.

**How to verify:** open the city slide: its toolbar shows no ♪ button, and the
deck's sound button starts and stops the city's music.

### City PRs are architectural constructions in dependency order

**What broke and who is affected:** City PRs now use a seeded library of four
distinctive models: house, apartment, high rise and Empire State Building,
including when stacked on features. Feature PRs keep their order in `pulls[]`;
they no longer sort by merged/open/draft state. An earlier draft therefore
blocks an approved open PR above it instead of moving out of its way.
`stack.conflict` identifies this simulated merge conflict, and `stack.blocked`
and `summarize().blocked` now include open PRs waiting for earlier merges.
Heights change to fit each design.

The default branch no longer has a building, label, picking target or entry in
the keyboard building list. Its metadata, status pill, reserved `"branch"` id,
`CracktroCity.HALL`, map `H` origin and routing anchor remain compatible.

**How to migrate:** Search consuming decks for `features`, `pulls`, `stack` and
branch-building UI assertions. List each feature's PRs in dependency order,
bottom first, and preserve that order on updates; do not sort by state.
Remove expectations that the branch has a building or that `blocked` means
only missing approval. Use `stack.conflict` to distinguish dependency conflicts.
No new PR data fields are required; an id consistently chooses its architecture.

**How to verify:** Rebuild the deck and preview the city. Distinct constructions
should retain their designs on updates and stack on supporting platforms.
An approved open PR above a draft must show a merge conflict and reject
`world.merge(id)` until the draft is opened, approved and merged. The branch
must remain absent from the city building list.

### City pull requests are floors that wait for a developer's approval

**What broke and who is affected:** The city gains `features` (buildings) and
`pulls[].feature`, which turns a pull request into a floor of that building,
and `pulls[].health` (0 to 100). Behavior changed for existing data too:

- An open pull request that is not approved is now blocked: it shows a blocked
  sign and a barrier band, and `summarize` returns two new counts, `blocked`
  and `features`.
- Agent pull requests that maintainers adopt now merge, and earn their Value,
  only after a developer approves them (`world.approve(id)`, or a person cast
  as `reviewer` or `developer`). In the default `town` game nobody approves,
  so they stay open and blocked.
- The `reviewer` script now sets the review of the pull requests it visits,
  which changes the data.
- `CracktroCity.scripts` adds `developer`, and `CracktroCity.games` adds
  `build`.

This affects decks and tests that deep-compare `summarize` output or the script
list, or that wait for agent pull requests to merge. Search for `summarize(`,
`CracktroCity.scripts`, `"reviewer"` and `dispatch(`.

**How to migrate:** Add `blocked` and `features` to expected `summarize`
results. Where agent pull requests should still merge on their own, cast a
developer:

```js
// Before
CracktroCity.slide({ id: "city", data, game: { game: "town" } });
// After
CracktroCity.slide({ id: "city", data, game: { game: "town", cast: { mona: "developer" } } });
```

To show feature buildings, add `features: [{ id, title }]` and set `feature`
on their pull requests; give finished ones `review: "approved"` so they do not
look blocked. Tune floor quality with the game option `quality: { copilot: {
mean, spread } }`.

**How to verify:** `CracktroCity.summarize(CracktroCity.normalize({ pulls: [{
id: "p", state: "open" }] })).blocked` is `1`, and with `review: "approved"`
it is `0`.

### City agent factories spend AI Credits and can fail, stall or break

**What broke and who is affected:** City games now run an AI Credits economy
by default. Agentic workflow runs cost AIC, about 14% of runs fail without
delivering their safe outputs, and factories stall at their daily cap. When
the monthly budget runs out, every factory breaks until the next month and
`world.dispatch` returns `false`. `world.addWorkflow` costs 10 AIC and throws
when the budget cannot pay it. Agent pull requests and issues are later merged
or closed by simulated maintainers. This affects decks and tests that pass
agents to `CracktroCity.slide`, `view`, `createWorld` or `createServer` and
expect every run to succeed. Search for `workflow:`, `dispatch(` and
`addWorkflow(`. Workflow specs gain `maxAic` and `maxDailyAic`, which
`toMarkdown` exports as `max-ai-credits` and `max-daily-ai-credits`.

**How to migrate:** To keep the old free and always-successful runs, turn the
economy off in the game options:

```js
// Before
CracktroCity.slide({ id: "city", data, game: { game: "town", seed: "demo" } });
// After
CracktroCity.slide({ id: "city", data, game: { game: "town", seed: "demo", economy: false } });
```

Otherwise tune it with `economy: { budget, maxAic, maxDailyAic, build }`, and
handle `dispatch` returning `false` and `addWorkflow` throwing. Code that
deep-compares `defineWorkflow({})` must add `maxAic: null, maxDailyAic: null`.

**How to verify:** `CracktroCity.createWorld(data, { economy: false }).economy()`
returns `null`. With the economy on, `world.economy().wallet` drops below
`budget` after a dispatched run finishes.

### Simulator models must be files; inline function models are refused

**What broke and who is affected:** `CracktroSim.create` and `CracktroSim.attach`
no longer accept a function as `model` (`model: Sim => Sim.simulator({ ... })`).
They fail with `INVALID_ARGUMENT: inline function models are refused`. A model
URL must also be a same-origin `.js` file, so `blob:`, `data:` and
cross-origin URLs fail the same way. The sim and graph workers are now started
from `sim.js` and `graph.js` themselves, never from a Blob, so a deck can serve
`worker-src 'self'`. In Node, `nodeWorker` accepts only a `.js` path or
`file:` URL. The starter's `#feature-simulation` slide now loads
`assets/sim/review-queue.js`, a new engine file that the scaffold copies.
`CracktroGraph.workerSource` is gone, and `CracktroGraph.nodeSearch(nodes)`
ignores a second `fuzzy` argument. This affects any slide that passed an
inline model. Find usages with
`grep -rnE "model: *\(?[A-Za-z_]*\)? *=>|model: *function" deck deck.js`.

**How to migrate:** move each inline model into its own file in the deck
folder. The file calls `CracktroSim.simulator` directly and keeps its helpers
inside the file. Then pass the file's URL. For a slide in `deck/<id>.js`:

```js
// Before, in deck/queue.js
sims: { q: { model: Sim => Sim.simulator({ service: "my.v1.Queue", ... }) } }

// After: assets/sim/queue.js
/* global CracktroSim */
CracktroSim.simulator({ service: "my.v1.Queue", ... });

// After, in deck/queue.js: resolve the file while the slide script runs
const MODEL = new URL("../assets/sim/queue.js", document.currentScript.src).href;
sims: { q: { model: MODEL } }
```

Capture `document.currentScript` at the slide file's top level, inside an IIFE,
because it is null later in `build` or `enter`. Rerun the scaffold to copy
`assets/sim/review-queue.js` for a deck that keeps the starter's
`#feature-simulation` slide. In Node tests, replace `nodeWorker(fn)` with
`nodeWorker("path/to/model.js")`.

**How to verify:** the grep above prints nothing, and
`node <skill-dir>/verify/smoke.mjs <deck-url>` exits 0. Each simulation slide
reaches its ready state in a browser with the console clear of
`INVALID_ARGUMENT`.

### City game code moves from game options into game files

**What broke and who is affected:** `CracktroCity.defineGame`, `createWorld`,
`view` and `slide` no longer take code in game options. The `scripts` option
(custom generator or hooks NPC scripts) and the `systems` option now throw
`game.scripts is not supported: Cracktro never runs game code from options`,
and so do functions and unknown options. Game code now lives only in a game
file, a deck source file loaded with `<script src>` that calls
`CracktroCity.registerGame`. This affects city slides that defined their own
scripts or systems inline. Find usages with
`grep -rnE "defineGame|scripts:|systems:" deck deck.js index.html`.

**How to migrate:** if a built-in game and built-in scripts cover the behavior,
pick them by name. The games are `town` (everyone patrols, the default),
`stroll` (everyone wanders) and `greet` (patrol and say hi on a `wave` event).
The scripts are `patrol`, `wander`, `idle`, `reviewer` (visits open pull
requests and gives a verdict from their checks) and `greeter`. Otherwise move
`scripts` and `systems` into a game file, give the game an id, load the file
after `engine/city.js` and pass the id as `game`. Keep `seed`, `step`,
`speed`, `cast`, `defaultScript` and `map` in either place:

```js
// before, in deck/city.js
const game = CracktroCity.defineGame({ cast: { mona: "lead" }, scripts: { *lead(npc, api) { … } } });
CracktroCity.slide({ id: "city", data, game });

// after, in deck/city-game.js, loaded with <script src="deck/city-game.js"> after engine/city.js
CracktroCity.registerGame("lead", { cast: { mona: "lead" }, scripts: { *lead(npc, api) { … } } });
// and in deck/city.js
CracktroCity.slide({ id: "city", data, game: "lead" });
```

Call `registerGame` at the top level of the file, not from an inline script,
a timer or the console. Rerun the scaffold to copy the new `engine/city.js`.

**How to verify:** the grep above finds no `scripts:` or `systems:` in
`defineGame`, `slide` or `view` options. `CracktroCity.games` in the browser
console includes your game id, and the city slide loads with no
`CracktroCity:` error.

## v0.3.2

### Scaffold copies optional engine modules only when the deck uses them

**What broke and who is affected:** `scaffold.mjs` used to copy every engine file into every deck: `sim.js`,
`knobs.js`, `kinetic.js`, `treemap.js`, `graph.js`, `msagl.js`, `msagl-LICENSE.txt`, `uas.js`,
`uas-explorer.js`, `uas-modules.js`, and Cracktro's own `#feature-*` demo data (`assets/graph/gh-aw-go.*`,
`assets/uas/synthetic-fan-out.jsonl`). Now it copies each optional module only when the deck's
`index.html`, `deck.js` or `deck/<id>.js` reference its global or file name, or when `--with <names>` asks for it.
A new `index.html` loads `sim.js` only when the deck uses `CracktroSim`. This affects decks that load an
optional module by a computed URL that the scan cannot see, and integrations that expect every engine file in
the deck. The scaffold's `ENGINE` export still lists every shipped file; `CORE_ENGINE`, `OPTIONAL_ENGINE`
and `engineFiles()` describe the split.

**How to migrate:** rerun `node <skill-dir>/scaffold.mjs` and check its `optional: …` summary. If a module
the deck needs is missing, reference its global or file in the slide that loads it, or run
`node <skill-dir>/scaffold.mjs --with graph,uas` (choose from `sim`, `kinetic`, `treemap`, `graph`, `uas`,
`graph-demo`, `uas-demo`). The scaffold never deletes existing files. Optional files left by an older
scaffold that nothing in the deck loads (for example `assets/graph/gh-aw-go.layout.cgl`) can be deleted
by hand.

**How to verify:** the scaffold summary names only the modules your slides use, and
`node <skill-dir>/verify/smoke.mjs <deck-url>` exits 0.

### SVG builders throw on markup-string children

**What broke and who is affected:** `s()`, `aw.svg()` and the other SVG builders now throw
`TypeError: Pass SVG DOM children built with s() instead of markup strings` when a string child looks
like markup (for example `'<rect …/>'`). Before, the string became a text node and the slide silently
rendered literal `<rect …>` text. Decks still building SVG from strings (see the v0.1.15 entry below)
now fail at startup instead. Labels inside `text`, `tspan`, `textPath`, `title` and `desc` stay
literal even when they look like markup, plain text such as `"a < b"` is unaffected, and HTML builders
(`h()`) are unchanged.

**How to migrate:** apply the v0.1.15 migration below to every reported slide.

**How to verify:** `node <skill-dir>/verify/smoke.mjs <deck-url>` exits 0; on failure it now prints the
page error (`Browser errors: …`) above the start-up timeout.

## v0.3.0

### `verify/overflow.mjs` fails on text bleeding out of its box

**What broke and who is affected:** `verify/overflow.mjs` now also exits 1 when visible text
extends past the nearest ancestor with a background, border or box-shadow (for example, a wrapped
caption spilling below a fixed-height card). Decks or CI jobs that passed before can now fail.
Reports gain a `bleeds` array alongside `findings` and `overlaps`; log lines start with `BLEED`.

**How to migrate:** Fix each reported text by shortening it, reducing its size or letting the box
grow (for example, raise or remove a fixed `height`). Only for an intentional effect, add
`data-cracktro-bleed="ignore"` to the text or its box. JSON consumers that count failures should
include `bleeds`.

**How to verify:** Run `node <skill-dir>/verify/overflow.mjs <deck-url>` and expect exit 0 with
`0 text bleed finding(s)` in the summary.

### Graph viewers use WebGL by default, including small graphs

**What broke and who is affected:** `CracktroGraph.view()` and `.slide()` now
select WebGL when `renderer` is omitted, instead of selecting SVG below 1,500
nodes + edges. Consumers inspecting `.cg-n` SVG elements, styling those elements,
or expecting small graph slides to keep an SVG viewer mounted are affected.
WebGL media/icon nodes also remain readable as compact 24 CSS pixel sprites
when zoomed out.

**How to migrate:** leave `renderer` omitted for a consistent renderer from the
first step. Add `renderer: "svg"` to viewers/slides whose integrations need SVG
DOM, or `renderer: "auto"` to preserve the old threshold-based choice, with the
same optional `threshold`. Explicit renderer overrides are unchanged; unavailable
WebGL still falls back to SVG. No layout or `.cgl` rebake is needed. Edit authored
slide/view options by hand; scaffolding does not rewrite existing calls.

**How to verify:** inspect `viewer.renderer` (or `slide.viewer.renderer`) on the
first graph step: it is `"webgl"` on a capable browser, or `"svg"` with a fallback
warning when unsupported. An explicit `"svg"` remains SVG, and `"auto"` chooses
SVG for small graphs.

### Slide animations loop eight times by default, configurable with `animationLoops`

**What broke and who is affected:** decks that rely on the three-loop cap from
the v0.2.3 entry. Infinite CSS and Web Animations in the current slide, and
`aw.process` / `aw.race`, now play **eight** iterations per visit before
holding their last frame, so `flow.cycleIndex` reaches 7. The new
`CracktroDeck.create({ animationLoops })` option sets the cap (a positive
integer, or `Infinity` to never cap); any other value makes `create` throw.
`CracktroDeck.animationLoops()` returns the configured value. Find custom
clamps with `rg "3 \* (cycle|lap)" deck/`.

**How to migrate:**

1. Update the vendored runtime with the rest of the skill (`update.md`).
2. To keep the old behaviour, add `animationLoops: 3` to the deck's
   `CracktroDeck.create({ … })` config; for endless motion, use
   `animationLoops: Infinity`.
3. Replace hard-coded clamps in custom `tick` loops:
   `Math.min(t - start, 3 * cycle - 1)` becomes
   `Math.min(t - start, CracktroDeck.animationLoops() * cycle - 1)`.

**How to verify:** on a looping slide,
`document.querySelector(".slide.active").getAnimations({ subtree: true })`
reports `effect.getTiming().iterations` equal to `CracktroDeck.animationLoops()`
(`8` by default; `Infinity` stays `Infinity`).

## v0.2.5

### `scaffold.mjs --dir` must stay inside the repository or the temp folder

**What broke and who is affected:** integrations that run
`node <skill-dir>/scaffold.mjs --dir <path>` (or a layout `deck`) pointing
outside the current repository root (`git rev-parse --show-toplevel`, or the
working directory outside git) and outside the OS temp folder. The scaffold now
exits 1 with `scaffold: deck directory … is outside the repository … and the
temp folder …` and writes nothing. Absolute paths inside the repository are now
honored as given; previously they were re-rooted under the repository (for
example `--dir /abs/deck` wrote `<repo>/abs/deck`).

**How to migrate:** run the scaffold from inside the repository that will hold
the deck, or build the deck under the temp folder (`$TMPDIR`/`os.tmpdir()`) and
copy it afterwards. Search CI and scripts for `scaffold.mjs --dir`. Nothing is
regenerated for you.

**How to verify:** `node <skill-dir>/scaffold.mjs --dir <deck>` succeeds for a
deck inside the repository, and `--dir /outside/path` exits 1 without creating
files.

## v0.2.3

### Slide animations loop at most three times

**What broke and who is affected:** decks whose slides rely on endless motion.
Every infinite CSS animation or Web Animation inside the current slide
(`animation: … infinite`, `el.animate(…, { iterations: Infinity })`) now plays
three iterations per visit, then holds its last frame (fill extended forwards);
re-entering the slide restarts the count. `aw.process` and `aw.race` stop after
three cycles and hold the final cycle's last frame, so `flow.cycleIndex` never
exceeds 2. Find affected slides with `rg "infinite|aw\.(process|race)" deck/`.
Runtime chrome outside slides is unchanged.

**How to migrate:**

1. Update the vendored runtime with the rest of the skill (`update.md`).
2. Check each looping slide's last keyframe: it is now what the audience sees
   once the loop ends. If it is blank (for example a packet fading out at
   `100%`) and the slide needs a visible resting state, add that state to the
   element's base style or end the keyframes on it.
3. Clamp custom `tick` loops the same way (`mechanics-lifecycle.md`):
   `const e = Math.min(t - start, 3 * cycle - 1)`.
4. Code that counted `aw.process` cycles past 2 (`onCycle`, `cycleIndex`)
   must stop expecting later cycles.

**How to verify:** on a looping slide, after three cycles
`document.querySelector(".slide.active").getAnimations({ subtree: true })`
reports `effect.getTiming().iterations` of `3` and `playState` `"finished"`.

## v0.2.1

### Story Rank needs full motion and the runtime's final-frame capture

**What broke and who is affected:** decks ranked with `story-rank.md`.
`story/rank-extract.js` now reads final frames through the runtime's new
`controller.capture()` and `controller.motionState()`, so it stops with
"update the deck runtime" on a deck whose vendored `runtime.js` predates them.
It also refuses to extract under reduced motion (OS preference or `?motion=0`).
`rank.mjs signals` exits 1 on an `extract.json` without per-record `motion` and
`final` state (from the old extractor) or taken under reduced motion.
`CracktroRank.shoot()` no longer falls back to a mid-build picture: its
`result()` changed from `{ saved }` to `{ saved, indeterminate }`, and a slide
whose final frame the runtime cannot confirm (a `tick()` without `still()`) gets
no JPEG. Stored `#### Rank` fields from earlier passes may have been judged from
reduced-motion or mid-animation text.

**How to migrate:**

1. Update the vendored runtime with the rest of the skill (`update.md`); nothing
   in deck code changes.
2. Open the ranking tab with `?motion=1` and without OS reduced motion (or with
   `prefers-reduced-motion: no-preference` emulated for that tab), then extract
   again: `CracktroDeck.deck().motionState().reduced` must be `false`.
3. Rebuild the baseline once:
   `node <skill-dir>/story/rank.mjs signals --extract <extract.json> --out <records.json> --fresh`,
   judge every listed slide, then `rank` and `store`.
4. Read `result().indeterminate` after `shoot()` and take canvas screenshots
   for those ids, or give those slides a `still()`.
5. In coordinator workflows, children stop committing generated `captions.js`
   and Rank fields; the coordinator regenerates captions after each merge and
   merges diverged `slides.md` with `story/merge-slides.mjs`
   (`story-rank.md` §Parallel sessions).

**How to verify:** in the deck page,
`typeof CracktroDeck.deck().capture === "function"` is `true`, and
`rank.mjs signals` on the new extract exits 0 and prints `judge:`.

## v0.1.15

### `h()`/`s()` take DOM children; `innerHTML`, `outerHTML` and SVG markup strings are gone

**What broke and who is affected:** `aw` drawing helpers return DOM nodes instead of markup strings,
and `h()`/`s()` throw `TypeError: Pass DOM children instead of innerHTML` (or `outerHTML`) for any
nonempty `innerHTML`/`outerHTML` attribute. Decks that concatenate or interpolate helper output,
pass markup strings to `aw.svg(options, …)` or `s("svg", …)`, or set `innerHTML` are affected; the
deck stops with "The talk could not start". Find usages in the consuming repository:

```bash
rg -n 'innerHTML:|outerHTML:' <deck>
rg -n '<(svg|g|rect|circle|line|text|path|tspan|defs|marker)[ >/]' <deck>/deck <deck>/deck.js
```

**How to migrate:** rewrite each match by hand; `scaffold.mjs` refreshes the runtime but never edits
authored slide modules or `deck.js` helpers. Build children with `s()` and pass nodes, never joined
strings:

```js
// before
h("div", { class: "title", innerHTML: `<b>${name}</b> ships` });
aw.svg({ viewBox: "0 0 400 80" }, `<rect width="400" height="80"/>` + aw.box(opts));
// after
h("div", { class: "title" }, h("b", {}, name), " ships");
aw.svg({ viewBox: "0 0 400 80" }, s("rect", { width: 400, height: 80 }), aw.box(opts));
```

Labels stay plain text children (`s("text", { x, y }, label)`). Shared `deck.js` helpers that return
strings must return nodes (or arrays of nodes) too.

**How to verify:** both searches above return no matches in authored code, and
`node <skill-dir>/verify/smoke.mjs <deck-url>` exits 0.
