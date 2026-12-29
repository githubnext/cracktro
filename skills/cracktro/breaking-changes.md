---
keywords: breaking changes, migration, compatibility, release notes, upgrade, Pages URLs, ESM
---

# Cracktro breaking changes

When upgrading, apply entries after your current pin through your target tag,
oldest first. Update authored code by hand; scaffolding refreshes engine files.
Use [the update playbook](update.md) for verification. Maintainers: put one
short migration bullet per incompatible public change under `Unreleased`.
The Release workflow files those bullets under the new tag.

## Unreleased

## v0.16.2

- Generated metadata sources now use `captions.json`, `reading.json` and
  `voice/index.json`; `images.json` remains the image source. Run
  `node <skill-dir>/migrate-data.mjs --dir <deck> --write` and, for an external
  voice folder, `node <skill-dir>/migrate-data.mjs --voice <dir> --write`.
  Keep the existing script tags and publish with Cracktro staging or a build
  adapter, which generates the JavaScript files. Bare static hosts must stage
  first. Legacy data scripts still load but are linted for migration.

## v0.16.0

- In [spatial layout](mechanics-spatial.md#direct-the-camera), Left/Right and
  horizontal swipes now zoom out and select one visible slide. Update key
  bindings and walkthroughs to use Shift+Left/Right for whole spreads,
  Enter or Space to open the selection, and Space/Backspace for live steps.
  Grid and controller navigation are unchanged.

## v0.15.2

- Deck-local Brand Grid is an ES module. Load it with
  `<script type="module" src="./brand-grid.js"></script>` after the runtime.
  Workspace validation reports a classic tag for the shipped ESM engine; run
  `node <skill-dir>/brand-grid/upgrade.mjs --write <deck-dir>` to update matching
  tags. Custom Brand Grid engines and unrelated classic scripts are unchanged.

## v0.15.0

- The starter tutorial no longer includes the `feature-demos` directory slide.
  In an existing starter deck, remove `feature-demos` from `slides.md`, its
  chapter in `deck.js`, and any `#feature-demos` links. `scaffold.mjs
  --sync-scripts` does not delete the unlisted slide files; remove them after
  reviewing the deck. Replace deep links with a direct demo URL or a remaining
  slide ID.

- JavaScript now uses ES modules. Refresh the runtime and run `scaffold.mjs --sync-scripts`.
  Use `<script type="module" src="..."></script>` for custom scripts in dependency order,
  replace `document.currentScript.src` with `import.meta.url`, and explicitly export/import
  shared bindings or register them on `globalThis`. Serve over HTTP(S), not `file://`.
  Node integrations should use default imports for engine APIs and `room/transport.mjs`;
  run `reflection/audit.mjs` instead of `reflection/audit.js`.

## v0.13.2

- The slide map no longer has break timer presets or a B shortcut for them.
  Open the timer with Ctrl+3 or **More tools → Break timer**, then adjust the
  length with the arrow keys. Open **Tours** or press T before selecting a
  tour in the slide map; D still opens **Design a view** directly.
- [Spatial previews](mechanics-spatial.md#responsive-thumbnails-for-large-decks)
  can discard and rebuild unvisited panels. Move one-time side effects out
  of `build` and into the appropriate lifecycle hook. For builders that
  require exactly one construction, use `presentation: { preview: false }`.
- [Automatic spatial spreads](mechanics-spatial.md#design-a-spread) can now
  combine short bands. If a page turn must coincide with a band boundary,
  set `breakBefore: true` on the incoming band's first panel in `spatial.panels`.
- `card/finish.mjs` adds an `engines` step after `story-check`. A non-frozen slide
  script with 20 or more hand-drawn SVG or Canvas call sites and no runtime engine
  besides icons now fails unless its dossier has
  `"engines": {"considered":["viz","sketch"],"reason":"..."}` with at least two
  [runtime engine IDs](engine-first.md#record-and-check) and a non-`TODO` reason.
  Move the drawing onto an engine or add that record. Scripts that parse finish
  output should expect the extra `PASS engines` or `SKIP engines` line.

## v0.13.1

- `I` now switches layouts when switching is enabled, and `Shift+I` toggles
  zoom in spatial layout. Both shortcuts run before slide `onKey` hooks.
  Remap affected hooks or set `presentation: { layouts: ["grid"] }` to keep
  both keys available in a grid-only deck.
- Generated decks may now defer `build()` until first use. Integrations that
  inspect every `deck.slides[i].el` on startup should use `deck.list()` for
  metadata and inspect the actual scene after navigation, or set
  `presentation: { preview: false }` to keep eager builds. Refresh runtime
  files and [regenerate previews](mechanics-spatial.md#upgrade-an-existing-deck).
- `checkpoints: on` now generates one deck-wide review after the authored slides,
  not a quiz at each band end. Replace `#checkpoint-<band>` links and old room
  activity IDs with `checkpoint` (`checkpoint-2`, etc. if taken), and stop
  expecting checkpoints in band agendas. The layout keys are unchanged.
  Regenerate the deck with scaffold to refresh its runtime. `CheckpointPlan`
  no longer has a `band` field.
- `rank.mjs rank --report` and `paper/finish.mjs` reject reviewer handles that start
  with `agent:` unless they match `agent:<reviewer-name>@<run-uuid>`. Reviewer subagents
  report that form ([Judge](story-rank-procedure.md#3-judge)); GitHub handles are unchanged.

## v0.13.0

- New story dossiers with `visualization` must include `engines`, e.g.
  `{"considered":["plot","flow"],"reason":"Use aligned Plot bars: no cohort links were recorded."}`.
  Update JSON and Markdown dossier generators and reworked explorations alike.
  For unchanged explorations, [compare against a pre-upgrade copy](story-dossier.md#validate)
  with `story/check.mjs --legacy-stories PATH` to warn instead of failing on a
  missing decision. No deck JavaScript or slide metadata changes.
- `scaffold.mjs --typecheck` and `lsp/lsp.mjs` now use TypeScript 7. Replace
  older `typescript` pins and the separate language-server package with the
  [pinned TypeScript install](lsp.md#install-a-server-pinned-once). Put its `tsc`
  on `PATH` or update `CRACKTRO_LSP_TOOLS`. Deck source and runtime APIs are unchanged.

## v0.12.2

- `rank.mjs signals` and `verify/integrated.mjs` compare each captured heading
  with its source `slides.md` heading; URL extracts now select the deck's source
  locale and normalize rendered `<br>` boundaries as spaces. Consumers supplying
  extracts directly must provide source-locale headings matching Markdown
  exactly, including punctuation; keep slide IDs and re-extract before review.

- `scaffold.mjs --sync-scripts` no longer loads unchanged starter slide files
  absent from a nonempty slide list. Add the slide back to the list to keep it
  or remove the unused source files after review. Sync never deletes them.

- `verify/ci.mjs` and build lint now fail on each requested test path that matches
  no files. Pass `--tests <path>` for each existing spec or populated test directory
  (API: `tests` or `lintDeckTests` targets). Omit only if no host tests apply.

- `verify/slide.mjs` text output labels browser color preferences as
  `pref=light` and `pref=dark`. Update `--brief` parsers to read `pref=<value>`
  in the second column and verbose parsers to match `(pref=<value>)`. Prefer
  `--json` for automation; JSON keys and screenshot paths are unchanged.

- `verify/walk.mjs` and `story/rank.mjs liveness --url` now fail on incomplete
  stepped slides instead of traversing them. Migrate legacy slides by spreading
  [stepper](mechanics-steps.md#stepper) or supplying `enter(dir)`, `onNext()`,
  `onPrev()` and `steps()`. Treat a nonzero live liveness exit without verdict
  JSON as a failed audit; `--extract` input is unchanged.

- Story Rank commands that read deck source no longer pair an explicit
  `--slides` with the working directory's deck by default. They use the
  slide list's layout or sibling `deck.js`; integrations that intentionally use
  a separate deck must pass `--deck DIR|FILE`.

- `verify/diagnose.mjs --timeout` now also bounds each diagnostic browser call
  (default 15000 ms), including scans run via `verify/slide.mjs --diagnose`.
  If an integration audits dense timelines, raise `--timeout` to keep the
  existing sampling depth; handle a timeout as a verification error, not a pass.

- The dock's Speaker notes, Share, Break timer and Kiosk buttons, and the deck-tools Language and Browse bibliography buttons, moved into a **More tools** (⋯) menu (`.cr-mrb` opens `.cr-mrm`); kiosk mode still shows its own stop and timer buttons. Scripts or tests that clicked `.cr-ntb`, `.cr-shb`, show-mode `.cr-ksb`/`.cr-tmb`, or `.cr-toolbar [data-toolbar-id="cracktro-locale"]` must open the menu first and use its `menuitem` entries; deck CSS targeting `.ntb` or `.shb` should target `.mrb`. Refresh `runtime.js` with scaffold.

## v0.12.0

- **Upstream Pages routes:** use `/` instead of `/gallery/` for the Cracktro
  workspace gallery, and `/demo/` for the starter deck and its slide fragments
  (for example, `/cracktro/demo/#feature-demos` on GitHub Pages). Consumer
  workspace routes are unchanged.

- **Animation graph v2** (upgrading from v0.11.5 or earlier): replace slide
  `experience` and `loop` with one flat `graph`. Move cues and bindings to
  `signals` (strip `--` on declaration), slide `ambient` to `graph.ambient`,
  `ambientInputs` to `graph.inputs` and `loopFor` to `graphFor`. Omit `graph`
  for legacy slides. Integrations: use `Host` instead of `Loop`, graph version
  2 (tracks stay v1), and `graphDocuments` from `animation.js` instead of
  `slideLoopDocuments` from `loop.js`. Replace manual applier playback with
  `controlGraph` and remove the renderer argument from `directed.bind`.
  Run `node <skill-dir>/engine/upgrade-graph.mjs --dry-run --json <deck>`.
  [Migrate and verify](animation-graph-v2.md)
  before shipping the refreshed runtime.

## v0.11.4

- Localization review writes now use `localization.lock.json` version 2.
  Upgrade scaffold and CI together before renewing reviews. Version 1 locks
  remain readable. Integrations should use `checkLocalizations` instead of
  reading aggregate hashes; see [freshness checks](localization.md#freshness-checks-in-scaffold).

- Bibliography footer markers now link to the index instead of opening a
  dialog. Update integrations targeting `.cr-bib-footer button` to use
  `.cr-bib-footer a` and inspect the linked entry. Inline citations still
  open dialogs. Link individual source names with [`hbib(ref, label)`](bibliography.md#migrate-existing-credits).

- `CracktroArt.compile` now returns `options.passes` for scenes with native
  passes or volumes. Pass `directed.options` intact to `scene3D`. If inspecting
  hooks, use `options.passes ?? [options.pass]` and handle geometry-free groups
  in `scene.objects`. Cracktro3D still accepts a single `pass` with legacy `draw`.

- Story dossiers now require a [spatial decision](cracktro3d-storytelling.md#record-the-decision).
  Add `candidate` and `reason` even for 2D; for `scene3D` add the matching `3d:<recipe>`
  technique, staged transition, purpose, beats, accessible conclusion and final pose.
  No renderer migration or visual fallback is needed.

- `create()` and `synth({ sounds })` now supply [continuous game music](soundtrack.md) and action feedback after the first interaction. Refresh the scaffold (including `soundtrack.js` and `operators/`). Use `sound: false` for a silent deck, `synth({ soundtrack: false })` for an existing sequencer, or `synth({ muted: false, soundtrack, sounds })` with a deck-wide `layers` melody to replace the tune. Custom sound services and legacy `music` maps retain ownership of playback. Scored decks now get navigation and button sounds; set `ui: false` to keep only authored effects. The starter no longer needs `?score=1` or `content.music`.

- `verify/soundtrack-slides.mjs` no longer marks references quiet automatically. To require a rest, declare `slides[id]: false` or `experience.soundtrack: false` and pass `--quiet <id>` when exporting the manifest.

- `soundtrack-grade.mjs` now simulates 60 seconds per slide by default and warns about late melodic entries. Use `--dwell 600` (or `{ dwell: 600 }` with `gradeSoundtrack`) to reproduce the previous ten-minute stress window.

- Saved viewer preferences (`aw-*`, `cracktro-*`, RepoTown's `repotown-city-sound`) now use the deck's directory instead of the first path segment. A published deck at `/<repo>/` keeps its keys; nested decks start fresh. Localhost isolates settings and progress by a hash of the deck directory (`serve.mjs`) or path and title (other static servers). Old shared choices are not copied. Rerun scaffold to refresh `runtime.js`; for a hand-maintained `index.html`, refresh the loader scripts from `loaderBody` and `loaderAuto` in `scaffold.mjs` so first paint uses the same keys.

- Standalone adaptive scores now honor an explicit `synth({ muted: false, soundtrack })`: playback starts on the first interaction unless the viewer has muted it, and the mute choice is saved. To keep the previous per-load opt-in, omit `muted` or set it to `true`.

- The separate adaptive-score button has been removed. The dock speaker button and `M` still toggle soundtracks; remove `scoreButton` and any `.cr-score-button` styling from existing decks.

- Hand-loaded `cracktro3d.js` is now an ES module. Use `import { Scene, Renderer, slide } from "./cracktro3d.js"` in a reviewed module, or load it and dependent scripts with `type="module"` in order. Rerun scaffold to copy the shared shader modules alongside it. `CracktroDeck.scene3D` handles loading automatically; existing `loadShaderLayer` calls need no edits.

- `story/generation-log.mjs` now rejects Rank round starts without per-slide approaches and reviewed round verdicts without current scores and criteria for each attempted slide. Update journal producers to log those fields and retain the baseline `slot` when a slide moves. On a stall, log `concept-reset` before dispatch; a stalled reset cannot be retried in that run. Existing journal rows stay unchanged.

- Pages gallery staging warns rather than failing on missing, incomplete, invalid or stale paper finish evidence. Remove any `paperFinishOverride` from gallery registrations. Integrations that require verified completion must run `paper/finish.mjs` directly rather than relying on a successful Pages build.

- Story Rank now requires at least 80% of current, non-frozen slides (including the title and band headers) to score 85/100 or higher; every remaining slide must score at least 70/100. The 90/100 finale gate and boringness ≤1/3 requirement remain. `below` now lists scores under 70, while `belowTarget` lists all scores under 85; summary JSON also reports `targetCount`, `targetRequired`, `targetShare` (0–1 fraction), `distributionPass` and `boringnessFailures`. Update integrations to require `distributionPass`, an empty `boringnessFailures`, and an empty `below`/`missing` list. Re-rank or improve slides as needed to meet the distribution; existing scores do not need rejudging solely because the acceptance policy changed.

- In `people: mascots` mode, people without a `mascot` now rotate through all eight mascots by index (Mona, Ducky, then the RepoTown residents Waypoint, Professor Tusk, Pip, Patch, Beacon and Howl) instead of alternating Mona and Ducky. Indexes 0 and 1 are unchanged. Set `mascot: "mona"` or `"ducky"` on people that must keep the old look, and update screenshots or tests that expect only two mascots. The `Mascot` type and `aw.avatars` include the new names.

- Scaffolding copies the mascot avatars (`assets/avatars/`) and GitHub skin template artwork (`assets/github-skin/`) only when the deck's `index.html`, `deck.js` or `deck/<id>.js` uses them (people helpers, `mascot`, `avatar`, `who:`, `room.js`, `skins.github.slideTemplates`). Existing decks keep their copies. A new deck that names mascots only in loaded data files (for example graph JSON) must scaffold with `--with avatars`.

- Paper2Cracktro adapters must classify each band's `experimentNeed` and supply an experiment design or disclosed exception where required. Update the paper `interaction` auditor to return `operableControls` and `exceptionApplied`. Re-audit existing paper decks in a browser; add a working control or record and disclose a dossier exception if the count is zero. See the [Paper2Cracktro gates](paper/SKILL.md#45-design-then-produce).

- Story Rank targets 85/100 and requires 80/100 in `rank --summary --require-ranks`, `story/check.mjs`, and the producer finish check. Improve and re-rank current scores below 80; scores from 80 to below 85 pass but miss the target. Summary consumers should treat `below` as failures under 80 and `belowTarget` as all scores under 85. The rubric, stored score format and boringness cap are unchanged; current scores need not be regenerated solely for this change.

## v0.11.3

- Story Rank now targets 90/100 and requires 85/100 in `rank --summary --require-ranks`, `story/check.mjs`, and the producer finish check. Existing current scores below 85 must be improved and re-ranked; 85 to below 90 still passes. Summary consumers should treat `below` as failures under 85 and accept the new `belowTarget` list of all scores under 90. The rubric, stored score format and boringness cap are unchanged.

## v0.11.1

- Decks that generate both Bibliography and Ontology now group them in one `References` band (with a numbered suffix if taken). Use the slide IDs `#bibliography` and `#ontology` rather than assuming separate groups or a band boundary between them. Single-slide reference bands keep their names.
- Stepped slides now [auto-step](mechanics-steps.md#navigation-and-steps): a slide left alone for 10 s plays its next `onNext` step, until its last step or the first manual move within it. Decks whose steps must wait for the presenter (quiz answers, spoilers) should set `autoStep: false` in `CracktroDeck.create`, or a longer interval in milliseconds. Browser automation is unaffected unless the URL sets `autostep=<ms>`.
- Story Rank extracts need `stepMotion`: `signals` and `liveness` reject older `extract.json` files, so re-extract with the current `story/rank-extract.js`. Slides flagged [`still-switch`](story-rank.md#step-motion) (steps that only swap still states) no longer count as animated for deck liveness, and their `encoding` is capped at 1. A stored Rank above the cap stops being cached: judge and `store` it again. Give each step motion that carries the change, or drop the steps. Pass `--records` to `score --store` so the cap is checked. `signals` also rejects `CracktroRank.start({ accessibility: true })` extracts taken under full motion; rank from a plain `CracktroRank.start()` extract.

## v0.11.0

- Graph-enabled slides now call an authored `tick(t, frame)` instead of suppressing it. Remove obsolete tick writers for properties the graph now drives. Slides with only `tick(t)` are unchanged unless the deck opts into `loopFor`.

## v0.10.1

- The automatic Bibliography slide now forms its own final band (group `Bibliography`, or `Bibliography 2`… if taken) with a neutral look instead of joining the last authored band in the deck skin. `#bibliography` and slide numbers are unchanged. Integrations that read `controller.list()` groups or assume the last band ends with the bibliography should expect the extra band; keyboard Right now nudges before entering it. For a skinned layout, keep a custom `index` slide.

## v0.9.2

- Story Rank rubric 3 invalidates older ranks. Run `signals --fresh`, have reviewers [judge visual boringness](story-rank.md#rubric-03-each) from captures, then store fresh reviews. Keep the existing `scores` shape; ranked rows now report `boringness = 3 − memorability`. Redesign slides rated 2–3: their totals cannot exceed 79.

- The liveness verdict from `story/rank.mjs liveness` and `rank --summary` now includes `bands` and `inertBands`, and fails when a band with three or more non-frozen content slides has no simulation slide. Consumers comparing the full object must accept the new fields. To migrate an existing deck, run the [metaphor pass](metaphors.md#metaphor-pass) for each band in `inertBands` and add a simulation slide from a [catalog](metaphors/catalog.md) recipe, or record a justified `still` in `.cracktro-work/metaphors.json` and pass it with `--metaphors`. Paper2Cracktro and optimization liveness audits should pass the same file.

- Paper2Cracktro and optimization adapters must implement a `liveness` audit on each verified revision. Return `{revision, pass, evidence, liveness}`, with `liveness` from the new `story/rank.mjs liveness` command against the full, motion-enabled preview. A failed or incomplete verdict must not be reported as a pass. Include this role in optimization budgets.
- The liveness verdict now includes `chartFailures`; adapter passes require an empty array. Re-extract older previews rather than synthesizing the field. For existing chart decks, mark every chart container with `data-cr-chart` and its meaningful animated marks with `data-cr-chart-mark`, then rerun the full-motion audit. See [Deck liveness](story-rank.md#deck-liveness).

## v0.9.1

- Story rank rubric 2 judges scenes by role, not mandatory peaks. Older ranks still parse but go stale. Rerun `signals --fresh`, judge and `store` before release; do not relabel old scores. A documented band arc replaces length-based planning warnings. Mechanical deck liveness is unchanged.

## v0.8.3

- A bare `RepoTown` mention no longer selects the game bundle. If you pass the global indirectly (for example, `const game = RepoTown`), use `window.RepoTown` or scaffold with `--with repotown`.
- The contrast CLI no longer downloads tooling on demand. Run the [locked browser setup](a11y.md#run-the-browser-scan) once per skill installation, or point `CRACKTRO_NODE_MODULES` at a reviewed install. If axe-core is missing, JSON reports `scanner: built-in`; don't treat that contrast-only result as a full axe audit.
- The update playbook now runs `node <skill-dir>/split-slides.mjs`. After conversion, `slides.md` is an ordered index, not inline slide text. Commit its sibling `slides/<id>.md` files too. Switch raw-file integrations to `loadSlides(file)` and include `slides/*.md` in build triggers. Unsplit decks remain supported.

## v0.8.1

- Brand Grid draft previews exclude glyphs with resolved fill contrast below 1.1:1 on white. Check `report.excluded` and replace invisible glyphs with suitable local artwork; remove any redundant upstream colour filtering.

## v0.8.0

- Bibliographies moved to the repository's `docs/` directory. Update integrations that read `references.md`, `learning/references.md`, `visual-language-references.md` or `data-story-sources.md` from the installed skill. Learning evidence rules are in [learning/SKILL.md](learning/SKILL.md#evidence-rules).
- Upgrade tooling should read this file from the target skill. Release tooling that used `release.mjs notes <tag>` should use `release.mjs breaking-changes <tag>`; verify that it files `Unreleased` entries under the new tag.
- The gh-aw talk's per-slide refresh plans and slide list no longer ship in the skill. Copy needed plans from [github/gh-aw `docs/src/cracktro/refresh`](https://github.com/github/gh-aw/tree/main/docs/src/cracktro/refresh) to `refresh/` beside the deck's slides file, keep using the skill's shared helper modules, and re-measure the baselines.

## v0.7.3

- The built-in GitHub skin follows the deck's colour scheme. For the previous look set `github: { ...CracktroDeck.skins.github, scheme: "light" }` and move light token overrides to `lightTokens`. Check `?skin=github` with a dark system preference.
- Statistical workers add snapshot fields and bounded Monte Carlo batches. Re-scaffold workers and `sim` together, compare consumed fields (not exact keys or `report.step` across batch sizes), and split batches so trials and total input draws each stay at or below 1 billion. Compare final estimates for the same seed.

## v0.7.0

- `refresh/evidence.mjs repin` writes nothing if any excerpt fails. Fix blocking excerpts before rerunning; treat `skipped` from `check --json` as not compared.
- Deck lint rejects `Intl.NumberFormat` and numeric `.toLocaleString()`. Replace them with `CracktroMeasurements.format({ value, unit, digits })`, guard missing/non-finite values, and load `measurements.js` after `runtime.js`. Rerun lint and compare rendered labels.

## v0.6.0

- Replace the old slide-move buttons and `/.cracktro/edit/move` with the slide map (`G`) → **Organize slides** → **Save**. Preserve `cracktro-slide-placement` in `index.html`.

## v0.5.13

- Install `skills/cracktro` instead of `skills/msagljs` or `skills/cracktro-reflection`. Use `--with graph`, [MSAGL](msagl/SKILL.md), or `/cracktro reflect on the "<session description>" session` as applicable.
- The scaffold no longer supplies `assets/sim/review-queue.js`; `--with sim-demo` now means `--with pipeline`. Keep old workers until migrated, or use `CracktroSim.pipeline` with `SetWorkers`, `SetTiming`, and `Inject`. Plot whole-job `queued` and `completed` counts.

## v0.5.6

- Recorded voices now preserve caption punctuation. Rebuild with `tts/voice.mjs build`, then run `tts/voice.mjs check`.

## v0.5.5

- Recorded voice requires Chromium WebGPU. Replace custom Qwen clips with Kokoro preset IDs in `tts/voice.json`; remove `voices`, `--python`, `--device`, `--jobs`, `--threads` and legacy venv setup. Run `tts/bootstrap.mjs`, then rebuild and check the entire voice track.
- Deck lint requires one slide per module. Run `split-deck.mjs --dry-run`, then split, lift shared helpers into `kit`, and sync script tags. For imperative decks, split manually and run `scaffold.mjs --sync-scripts`. Verify navigation order, scoped styles, and lint.

## v0.5.1

- Remove repeated band-title prefixes from slide headings and the slides file. Preserve slide IDs, refresh ranks, and rerun `story/check.mjs`.

## v0.4.1

- City moved to Repotown. Replace `city.js`, `CracktroCity.slide`, and `--with city` with `repotown.js`, `CracktroRepotown.slide`, and `--with repotown`. Use `RepoTown` for other APIs after `CracktroRepotown.load()`. Keep its scaffolded directory intact, use built-in game IDs with data-only options, and expect state to restart on slide re-entry. Standalone City server flags moved upstream; WebMCP tools now use `repotown_city_*`. See the [integration guide](repotown.md).
- City output handlers that need the changed target must wait for `workflow:delivered`, not `workflow:output` or `workflow:completed`. Match carriers on delivery/cancellation; use `workflow:memory` for completed repo-memory writes.
- Room polls became activities. Use `CracktroQuiz` slides or `CracktroRoom.activity(...)` and `.act(id, ...)`; map open/close to start/lock, read `state().activity`, and post `/api/input { activity, round, choice }`. Use `slow: false` for the previous steady countdown.
- City Ctrl/Cmd-click opens details, not a browser tab. Use middle-click, select then `O`, or the dialog's linked ID.

## v0.4.0

- Rename custom City map pin/tile `d`, now reserved for the dependency district. Update the corresponding grid cells.
- Remove `.ccity-sound` references. City sound follows the deck; use `viewer.setSound(on)` or `CracktroDeck.deck().sound(on)` from a user gesture.
- List City feature PRs in dependency order, bottom first. Do not sort by state; use `stack.conflict` to distinguish merge dependencies from missing approval. Remove assertions about a default-branch building.
- City summaries add `blocked` and `features`. Open PRs require approval; cast a `developer` or call `world.approve(id)` before expecting a merge.
- City agents spend AI Credits and can fail or hit caps. Handle `dispatch` returning `false` and `addWorkflow` throwing; use `economy: false` to preserve free, deterministic runs. Workflow definitions now include nullable `maxAic` and `maxDailyAic`.
- Move inline simulator models into reviewed same-origin `.js` files that call `CracktroSim.simulator`. Pass URLs resolved at slide-script load; Node `nodeWorker` requires a file path or `file:` URL. `CracktroGraph.workerSource` is gone and `nodeSearch` ignores the second argument.
- For decks still pinned to legacy City, move custom `scripts` and `systems` out of game options into a reviewed source module using `CracktroCity.registerGame`, or choose built-in IDs. When moving to Repotown, use its built-in games instead.

## v0.3.2

- Scaffolding copies optional modules only when their global/file is referenced or selected with `--with`. Explicitly select modules loaded by computed URLs and check the `optional:` summary.
- SVG helpers reject markup-like child strings. Use `s()` to construct DOM nodes (see v0.1.15); text-label elements still accept literal strings.

## v0.3.0

- Overflow checks count text escaping its styled box. Make the text fit or grow the box; only intentional effects should use `data-cracktro-bleed="ignore"`. JSON consumers should include `bleeds`.
- Graph viewers default to WebGL even for small graphs. Set `renderer: "svg"` for DOM-dependent code, or `"auto"` for the old threshold behavior.
- Slide animations now stop after eight loops. Use `animationLoops: 3` to keep the previous cap or `Infinity` for endless motion. Update custom clamps to read `CracktroDeck.animationLoops()`.

## v0.2.5

- `scaffold.mjs --dir` and layout deck paths must stay inside the repo or OS temp directory. Move out-of-tree builds there and copy the result afterward.

## v0.2.3

- Infinite slide animations hold the last frame after three cycles. Check resting frames and update custom cycle clamps; v0.3.0 makes the cap configurable.

## v0.2.1

- Story Rank requires a refreshed runtime, full motion and confirmed final frames. Re-extract with `?motion=1`, rebuild the baseline, and handle `CracktroRank.shoot().result().indeterminate` using a canvas screenshot or a `still()` hook. Coordinators regenerate captions and merge Rank fields.

## v0.1.15

- Replace `innerHTML`/`outerHTML` inputs and concatenated SVG markup with DOM children: `h("div", {}, h("b", {}, name))`, `s("rect", { width: 40, height: 20 })`. Drawing helpers return nodes, not strings. Search authored deck files for those attributes and SVG tags; verify with `verify/smoke.mjs`.
