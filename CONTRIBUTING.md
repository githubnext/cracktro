# Contributing and debugging Cracktro

This repository contains the Cracktro skill and its implementation under
`skills/cracktro/`. Debug that source here; a talk deck created by installing
the skill belongs to the consuming repository and is not part of this checkout.

## Start with a small reproduction

1. Reproduce the problem with the smallest relevant input or action. Keep the
   failing command, browser console error, and expected versus actual behavior.
   Turn on diagnostic logging with `DEBUG=cracktro:*` (Node) or `?debug=cracktro:*`
   on the deck URL; see [debug.md](skills/cracktro/debug.md).
2. Locate the owning layer in the map below. Read its implementation and nearby
   tests before changing code.
3. Make the smallest fix, then run the nearest test. Expand to the full suite
   when the change crosses module boundaries.

Use the Node.js 26 version pinned in [`.node-version`](.node-version) to match CI.
See [script isolation](skills/cracktro/script-isolation.md) for permission profiles.

The Node tests use Node's built-in test runner and do not require an npm
install. Optional browser tooling is locked in `skills/cracktro/package-lock.json`.
For quick agentic feedback after the nearest test, run
`sh .github/scripts/test.sh loop` from the repository root. It runs the build,
runtime, and lazy-engine unit suites without generating the demo or launching a
browser. The dot reporter keeps passing output short, prints failure details,
and preserves the test runner's exit status without piping through `tail`.
Use broader coverage for changes outside this smoke suite.

From the repository root, run the fast core suite with
`sh .github/scripts/test.sh` (or `sh .github/scripts/test.sh fast`), the full
non-performance suite with `sh .github/scripts/test.sh full`, and the
long-running browser performance suite with `sh .github/scripts/test.sh perf`.
The fast and full suites generate the configured demo. The demo's voice track lives outside the skill in `starter-voice/`
(layout `voice: starter-voice`); the scaffold copies it into `demo/voice/`.
CI does not check the starter track's synchronization; run
`node skills/cracktro/tts/voice.mjs check` manually to compare it with the captions.
Run `node .github/scripts/recompile-decks.mjs` to refresh the bundled decks from
the current checkout. It scaffolds the tutorial in `demo/` and the minimal and
light previews in `out/cracktro-starters/` if missing. It refreshes the standalone
previews and runs `scaffold.mjs --runtime-only` with the tutorial and gallery
layout roots to install their combined runtime in `demo/`. It does not edit
gallery slides, HTML or captions. Keep generated engine files out of `demos/`.
Delete the affected generated preview to regenerate it after a starter source
change. To lint the regenerated tutorial and its source tests together, run
`node skills/cracktro/build/cli.mjs --root . --lint-animations --strict --tests skills/cracktro/starter/deck`.
When adding a captioned starter slide or changing
its captions, rebuild the affected clip and commit it with the updated voice index
as described in [voice.md](skills/cracktro/voice.md#voice-folder-outside-the-deck).
Performance test files are named `perf.test.mjs` or `*.perf.test.mjs` and belong
to the performance suite. The fast suite covers `skills/cracktro/workspace.test.mjs` and test files in `.github/scripts`,
`skills/cracktro/build` and `skills/cracktro/engine`; it excludes browser files
and skips mixed-suite tests whose names include `@browser` or `@slow`. It runs
with concurrency 4. The full suite covers all other Node tests plus browser and
benchmark tests, with the latter two run one at a time to avoid resource
competition. Run skipped tests directly with `node --test <path-to-test>` when
needed.

Run `node --test .github/scripts/soundtrack-demos.browser.test.mjs` for the
gallery's muted traversals, live score grades and first-interaction audio checks.
Add each deck's listening probe there so the full suite discovers it and
shares one browser across decks. These checks do not replace a
[listening review](skills/cracktro/soundtrack-grade.md#listening-review).

This repository is a [workspace](skills/cracktro/workspaces.md). Run
`node skills/cracktro/workspace.mjs preview` for the assembled gallery,
or append `demos/<name>` for one talk (`.` for the tutorial). No installation
is needed for this checkout preview. For in-place legacy previews, run the
recompile command above first; layouts inherit the `demo/` authoring runtime.
Pages builds the engine and demos from the same `main` checkout without a
release pin. Installed workspaces still require an immutable release tag.
Pages serves the gallery at `/`, the tutorial at `/demo/` and one
runtime at `/runtime/` under the project prefix.

The CI workflow runs the fast suite on pull requests and pushes to `main`.
The separate Performance workflow runs the performance suite only on pushes to
`main`. The release workflow runs the fast suite. To run one test file directly:

```bash
node --test skills/cracktro/build/visualization.test.mjs
```

To refresh this repository's social cards, edit `skills/cracktro/starter/og.html`
or `demos/<demo>/og.html`, then run `node .github/scripts/render-social-cards.mjs`
with Playwright and Chromium. Inspect the resulting `og.png` files before committing.
Pages discovers `demos/<name>/Cracktro.md` and existing `.github/cracktro.md`
layouts automatically. No central asset registry or per-demo workflow is needed.
Gallery decks and their social previews link to their own `favicon.svg`; examples
inside the skill can reuse `starter/favicon.svg`. Check those links with
`node --test .github/scripts/demo-favicons.test.mjs`.
When adding a Pages demo, keep its layout URL and social-image
metadata aligned with the source `index.html` canonical link, JSON-LD URL and card
tags. The Pages metadata test checks this source contract before validating staged
output.
Gallery demos are held to a stricter gate than consumer decks: run
`node skills/cracktro/build/cli.mjs --lint-animations --strict` from the demo
folder before committing. The fast suite fails on any `deck/animation-clock`
warning there, which `card/finish.mjs` and the paper workflow gates don't check.
Run `node skills/cracktro/verify/ci.mjs --serve` from a clean checkout of the
committed revision too, so missing engine tags such as `../../demo/sim.js` fail
before the push.
Declare only demo-owned public extras in an in-place demo's `publish:` list.
For example, don't list `assets` solely for voxel shaders: recompilation removes
local runtime copies and Pages serves the shaders from the shared runtime.
Before reporting staging success, run `sh .github/scripts/test.sh fast` in a
clean checkout to exercise recompilation, favicon links and staged asset paths.
If any demo fails to stage, the job stops before uploading the site and
the last complete publication remains available.

The paper finish check is advisory during staging: missing, failed or stale evidence
is logged without blocking a valid build or certifying the deck as complete.
Record outstanding review in the [generation journal and report](skills/cracktro/story-rank-procedure.md#generation-report).
The [minimal](skills/cracktro/starter/minimal/og.png) and
[light](skills/cracktro/starter/light/og.png) cards are examples; new talks
render their own titles instead of inheriting these PNGs.

CI also runs a focused portability job on `windows-latest` with the same Node pin, without
Bash, a browser, or an npm install. It exercises scaffolding and the build CLI in
an isolated Git repository with spaces in paths and CRLF layout/slide sources,
plus the dependency-free build API and adapter tests. This is a core-tooling
smoke check, not full Windows coverage for browser, voice, or shell tooling.
The standalone build package can import only files shipped from `build/`;
shared build/editor code such as slide placement lives there.
Run the same selection locally with:

```bash
node --test skills/cracktro/portability.test.mjs skills/cracktro/build/build.test.mjs
```

Run all discoverable Node tests directly (including performance tests, but
without generating the demo first) with:

```bash
node --test
```

For a syntax-only check of a JavaScript file:

```bash
node --check skills/cracktro/engine/runtime.js
```

Use ESM throughout: `.mjs` for Node scripts and tests, `.js` for browser
and shared modules and package exports. Use `type="module"` on HTML scripts
and `{ type: "module" }` for workers. Keep JSON-LD as `application/ld+json`.

CI also checks the runtime implementation against `runtime.d.ts` with pinned
TypeScript 7.1.2. The check opts out of TypeScript 7's stricter defaults to
preserve the existing JavaScript checking policy. The Windows job separately
exercises the optional scaffold typecheck and native language server.
Reproduce the runtime check from the repository root (requires npm package
access or a cached compiler; no repository install step):

```bash
npx --yes --package=typescript@7.1.2 tsc --ignoreConfig --strict false --noEmit --allowJs --checkJs --target ES2022 --lib ES2022,DOM,DOM.Iterable skills/cracktro/engine/runtime.js
```

Use the test file closest to the change as the first check, for example
`skills/cracktro/scaffold.test.mjs` for scaffolding or
`skills/cracktro/tts/voice.test.mjs` for voice tooling. Tests are named
`*.test.mjs` and live beside the modules they cover.

Build HTML and SVG with DOM nodes. Do not read `innerHTML` or `outerHTML`
or use them to insert markup; only direct assignment of an empty string is
allowed. Do not call `document.write()` or `document.writeln()`. Do not
evaluate code either: `eval`, the `Function` constructor, string timers,
`node:vm`, and browser-driver evaluation (`page.evaluate`,
`addScriptTag`, `addInitScript`, `Runtime.evaluate` and other DevTools
protocol script methods) are rejected; parse data such as JSON instead. Tests,
and the browser drivers and legacy files listed in `evalAllowed` in
`.github/scripts/dom-lint/lint.mjs`, are exempt; do not add to that list.
CI checks JavaScript sources and inline scripts in HTML. To run the
same check locally, run `sh .github/scripts/dom-lint/check.sh`. If npm cannot
install the linter, the check warns and skips linting. Once installed, lint
violations and rule test failures still fail the check. The skill and its
built-in Node tests do not depend on the linter.

## Child session model routing

Edit [model-routing.mjs](skills/cracktro/story/model-routing.mjs) for model examples,
role hints and host job names. The paper, playtest and optimization adapters use
that mapping directly. Run `node .github/scripts/model-routing.mjs --write` to sync
the coordinator table and role hint cells, or `--check` to report drift without writes.
Add new roles to both the registry and the role guide; new host jobs need an explicit route.

Link to the [coordinator mapping](skills/cracktro/child-sessions-coordinate.md#model-and-reasoning)
instead of repeating model choices in other instructions. The fast suite runs
`node --test .github/scripts/model-routing.test.mjs` to check the tables, entry points
and common inline overrides across skill and agent Markdown. This is a syntax check,
not a semantic review of arbitrary prose or a live model availability check.

## GitHub Actions lint

The CI workflow runs actionlint, zizmor, and poutine on pull requests and pushes
to `main`. If a tool download is unavailable, CI warns and runs the remaining
checks; checksum mismatches and failed checks still fail CI. To check changes
locally, use the versions pinned in [CI](.github/workflows/ci.yml) and put
ShellCheck on `PATH` when available. Run each available check from the
repository root and report any that were skipped:

```bash
actionlint
zizmor --offline --strict-collection .
poutine --disable-version-check --quiet --fail-on-violation analyze_local .
```

Pin third-party actions to full commit SHAs and disable credential persistence
on checkouts that don't need authenticated Git operations. Fix findings in
hand-authored YAML or, for agentic workflows, edit the Markdown source and
regenerate the lock with `gh aw compile <workflow-id>`. Do not hand-edit locks.
The [actionlint config](.github/actionlint.yaml) filters only known schema gaps
in generated locks. The [zizmor config](.github/zizmor.yml) records individual
version-pinned installs; if recompilation moves an exception, verify the command
and its safeguards are unchanged before updating its location.
After a gh-aw upgrade, run `node --test .github/scripts/factory-finisher.test.mjs`
to verify that the generated locks still enforce repository scope, memory
branches, and publication guards. Assert values and behavior rather than
the compiler's YAML quoting.

## Repotown integration

The repository game is maintained in [githubnext/repotown](https://github.com/githubnext/repotown),
including its protocol models, performance checks and game tests. Cracktro
consumes the checksum-pinned public browser modules and phone assets, and
imports only the resident roster and portraits from a pinned upstream `main`
commit, not the standalone server or other development code.
See [repotown-release.md](skills/cracktro/repotown-release.md) for provenance, upgrade commands
and deck migration, and [repotown.md](skills/cracktro/repotown.md) for the room/participant contract. Run the integration tests here:

```sh
node --test skills/cracktro/repotown/repotown.test.mjs
node --test skills/cracktro/room/room.test.mjs skills/cracktro/room/room.browser.test.mjs
```

## Find the right layer

| Area | Source of truth | Debugging focus |
|---|---|---|
| Browser deck runtime | `skills/cracktro/engine/runtime.js` and `runtime.d.ts` | Navigation, transitions, rendering, audio, browser APIs |
| Reactive UI | [Authoring and contract](skills/cracktro/reactive.md), `skills/cracktro/engine/reactive.js`, `reactive.d.ts`, and `createReactiveRuntime` in `engine/runtime.js` | Signals (`state`, `derived`, `effect`, `batch`), `createScope`, linear-time DOM reconciliation (`render`, `keyed`, `slot`), `reactive.test.mjs` fuzz and kernel parity checks |
| Animation graphs | [Authoring](skills/cracktro/animation-graph.md), [v2 migration](skills/cracktro/animation-graph-v2.md), `skills/cracktro/engine/animation.js`, `engine/operators/`, `engine/worker/`, `engine/applier.js` | Slide signals, graph documents, tracks, worker sampling and applied frames |
| Cracktro3D | [Authoring and design](skills/cracktro/cracktro3d.md), `skills/cracktro/engine/cracktro3d.js`, `skills/cracktro/cracktro3d/examples/` | Lazy slide adapter, graph samples, GPU resources, WebGL2 browser and export tests |
| CracktroCAD | [Parametric models](skills/cracktro/cracktrocad.md), `skills/cracktro/engine/cracktrocad.js` and `cracktrocad.d.ts` | Shapes, housings, views, dimensions, Sketch annotations and shader finishes compiled to a Cracktro3D scene; closed-mesh, volume, projection and browser tests |
| Visualization engines | [Catalog and contract](skills/cracktro/visualization-engines.md), `skills/cracktro/engine/{plot,viz*}.js`, `skills/cracktro/visualizations/` | Pure layouts and statistics, worker allowlist, graph binding, SVG, laboratory and benchmarks |
| CracktroVoxels | [Volume contract](skills/cracktro/voxels.md), `skills/cracktro/engine/voxel*.js`, `skills/cracktro/engine/assets/voxels/` | Worker packing, ray traversal, snapshot and writer transactions, [comparison with instances](skills/cracktro/perf.md#voxel-comparison) |
| Scaffold and starter deck | `skills/cracktro/scaffold.mjs` and `skills/cracktro/starter/` | Generated starter files (`starter/deck.js` shared CSS and kit, `starter/deck/<id>.js` one slide each), slide script tags, layout paths, files preserved on rerun, the deck `README.md` update bootstrap (`starter/README.md`) |
| [Workspaces](skills/cracktro/workspaces.md) | `skills/cracktro/workspace.mjs` and `skills/cracktro/workspace/` | Member discovery, shared dependencies, gallery, incremental staging, migration and single-job Pages template |
| Build integration | `skills/cracktro/build/` | Layout parsing, slide metadata, static deck/CSS/test linting (`lint.js`, `cli.mjs --lint`), generated captions and slide index |
| Localization | `skills/cracktro/build/localization.js`, `localization-files.js`, `engine/localization.js` | Shared resource compiler, position solver and browser picker/relayout; `engine/localization.js` forwards to the shared source in this checkout, while scaffold/update ship the implementation directly beside the runtime. See [localization.md](skills/cracktro/localization.md). |
| Verification CLIs | `skills/cracktro/verify/` (`slide.mjs`, `ci.mjs`, `integrated.mjs`, `integrated-runner.js`, `smoke.mjs`, `overflow.mjs`, `diagnose.mjs`, `shoot.mjs`, `walk.mjs`, `soundtrack-slides.mjs`, `arrows.mjs`, `social.mjs`) | Revision-bound integrated Rank evidence (`integrated.mjs` and its browser runner), single-browser per-slide authoring checks (`slide.mjs`), consumer-deck CI gating (`ci.mjs`), stepped smoke/overflow/sub-step diagnostics and captures |
| Story and dossier validation | `skills/cracktro/story/` (`check.mjs`, `dossier.mjs`, `rank.mjs`, `handoff.mjs`, `merge-slides.mjs`, `blocked-resources.mjs`) | Dossier vocabulary/starter/slide-list generators (`dossier.mjs`), schema/deck validation (`check.mjs`), Story Rank signal extraction and scoring (`rank.mjs`), [blocked-source inventory and prompts](skills/cracktro/blocked-resources.md) (`blocked-resources.mjs`) |
| ADX evidence | `skills/cracktro/adx/`, [dashboard guide](skills/cracktro/adx-dashboard.md) and [refresh guide](skills/cracktro/adx-refresh.md) | Offline tile composition and MCP result shape checks; consuming decks own query intent contracts and snapshot transforms |
| Voice generation and checking | `skills/cracktro/tts/` and `skills/cracktro/voice.md` | Shared WebGPU dependencies, generated audio, caption synchronization |
| Accessibility scan | `skills/cracktro/a11y/` and `skills/cracktro/a11y.md` | Rendered slide and dialog checks, axe and contrast lints, focus order and manual WCAG review |
| Performance guard | `skills/cracktro/perf/` and `skills/cracktro/perf.md` | Browser startup, measurements, and performance budgets |
| Slide staleness | `skills/cracktro/build/staleness.js`, `skills/cracktro/staleness/` and `skills/cracktro/staleness.md` | Evidence field parsing, Git drift collection, score bounds, verification baselines, freshness workflow template |
| Micro-simulators | [Model catalog](skills/cracktro/simulator-catalog.md#model-catalog), `skills/cracktro/engine/sim.js`, `engine/sim.proto`, `skills/cracktro/sim.mjs` and `sim-worker.mjs` (Node harness), `skills/cracktro/sim/` (reference models, `fixtures/` test models), `engine/pipeline.js` (starter model) | Worker transport, model files only (no inline models), JSON wire contract, clock, backpressure, slide lifecycle |
| Diagnostic logging | `skills/cracktro/engine/debug.js`, `skills/cracktro/debug.mjs` and `skills/cracktro/debug.md` | Namespaces, `DEBUG` patterns, lazy loading in the runtime |
| Kinetic code stories | `skills/cracktro/engine/kinetic.js`, `skills/cracktro/kinetic/` (demo deck, tests, `research.md`) and `skills/cracktro/kinetic.md` | Declarative scenes and beats, FLIP layouts, line diffs and keys, WAAPI timelines, seek and cancel, reduced motion, slide hooks |
| Live room | `skills/cracktro/room/` (server, activity types in `activity.mjs`, QR encoder, phone page, demo decks, tests, shared `transport.mjs`), `skills/cracktro/engine/room.js`, `skills/cracktro/engine/quiz.js`, `skills/cracktro/serve.mjs` (`--room`) and `skills/cracktro/room.md` | Two listeners (loopback presenter API, participant listener), tokens and join codes, rate limits, WebSocket with SSE and long-poll fallbacks, slide sync, server-authoritative activities (quiz, vote, leaderboard: lifecycle, stretched timer deadline, scoring, reset), the pipe that relays opaque frames between the presenter window and participants, presence pill, join dialog and operator toolbar, quiz slides and soundtrack |
| Graphs | `skills/cracktro/engine/graph.js`, vendored `engine/msagl.js` (from `graph/vendor.mjs`), `skills/cracktro/graph/`, `skills/cracktro/graph.md` and `skills/cracktro/diagram-layout.md` | Worker-only layout, authoring-time static diagrams (`graph/diagram.mjs`), precompute keys and staleness, SVG/WebGL viewer, skins, MSAGL pins and licenses |
| Checkpoints | `skills/cracktro/engine/checkpoint.js`, `planCheckpoint` and `appendCheckpoint` in `skills/cracktro/engine/runtime.js`, `skills/cracktro/checkpoints.md` | Deck-wide review from the ontology snapshot, question generation and wrong-answer selection, review loop, lazy loading, PDF worksheet |
| Repotown integration | `skills/cracktro/engine/repotown.js`, pinned `engine/repotown/` release artifacts, `skills/cracktro/repotown/` and `skills/cracktro/repotown.md` | Thin deck lifecycle adapter, release verification, shared room identity and pipe integration; game implementation and tooling live upstream |
| Treemaps | `skills/cracktro/engine/treemap.js`, `skills/cracktro/treemap/` and `skills/cracktro/treemap.md` | Hierarchy validation, weighted binary tiling, viewport/detail culling, canvas pan/zoom, branch/history/search navigation and full-screen lifecycle |
| Skill behavior and authoring rules | `skills/cracktro/SKILL.md` and the linked guide | Agent instructions and deck-authoring expectations |

When diagnosing a browser-only issue, separate the runtime from the deck:
check the browser console and network panel, reproduce in a minimal deck, and
confirm whether the failure is in `engine/` or in deck markup/data. The
repository itself does not contain a configured deck to preview.

## macOS browser setup

Test browsers use disposable profiles. Direct Chromium launches must also
pass `TEST_STORAGE_ARGS` from `skills/cracktro/perf/perf.mjs` to match
Playwright's `--use-mock-keychain --password-store=basic` defaults. A test
does not need access to your login Keychain; deny any Safe Storage prompt.

Before starting a sandboxed Copilot session, install Playwright CLI and its
browser from a regular macOS terminal. Do not rely on the sandbox to download
them:

```bash
npm ci --prefix skills/cracktro --ignore-scripts --no-audit --no-fund
skills/cracktro/node_modules/.bin/playwright install chromium
```

Homebrew has disabled its `chromium` cask because it fails Gatekeeper checks.
Use Playwright's matching Chromium build instead. The sandbox needs access
to Node.js and the browser cache (by default
`~/Library/Caches/ms-playwright`). If you set `PLAYWRIGHT_BROWSERS_PATH`, use
the same sandbox-accessible location for installation and for the session.

Check from inside the sandbox that the preinstalled browser launches:

```bash
skills/cracktro/node_modules/.bin/playwright-cli -s=cracktro-check open about:blank --browser=chromium
skills/cracktro/node_modules/.bin/playwright-cli -s=cracktro-check close
```

The Node browser and performance tests that launch Chrome directly do not
search the Playwright cache. Set `CHROME_PATH` to an accessible browser
executable, or preinstall Google Chrome with `brew install --cask google-chrome`
in the host terminal for automatic discovery from `/Applications`.

## Test and environment notes

Some tests exercise Cracktro inside a consuming repository. They need that
repository's `.github/cracktro.md` layout, which describes its deck, slides,
and preview paths. The layout in this repository points to a generated demo;
without that demo, layout-dependent tests (including some scaffold and voice
tests) can fail before reaching the behavior under test. Run those
tests in a configured consuming repository or an isolated fixture that supplies
the layout and deck, rather than adding guessed layout or deck files here.
The LinkedIn editorial tests use in-memory slides and an isolated CLI layout
fixture, so they run without a generated demo or a minimum deck size.

The fast suite skips browser tests, including browser-backed subtests in mixed
test files; the full suite includes them. Run the full suite when Chrome or
Chromium is available. The performance suite also requires the browser, and its
individual browser tests skip when run directly without one. Consult
`skills/cracktro/perf.md` for browser requirements and budgets. On Ubuntu 23.10+
(including GitHub-hosted
runners), Chromium can abort with "No usable sandbox" when AppArmor blocks
unprivileged user namespaces. The CI, Release test, and Performance jobs allow
those namespaces on their runners so Chrome can run with its sandbox enabled.
If a browser or layout prerequisite is unavailable, report the exact test and
missing prerequisite rather than claiming the check passed.

Structured rendering diagnostics (`skills/cracktro/diagnose.md`) are tested
against the self-contained fixture deck in
`skills/cracktro/verify/fixtures/diagnose/`, whose slides each plant one defect
(or none). It needs no layout, only Chrome or Chromium (`CHROME_PATH`):

```bash
node --test skills/cracktro/verify/diagnose.test.mjs
```

Micro-simulators are tested in Node with real worker threads (no browser) and,
when Chrome is available, against example slides with a main-thread
responsiveness benchmark. The benchmark starts after all three Monte Carlo
workers publish their first computed batch, so it measures responsiveness under
load rather than worker startup. It skips without a browser:

```bash
node --test skills/cracktro/engine/sim.test.mjs
node --test skills/cracktro/engine/sim.browser.test.mjs
```

Kinetic code stories are tested in Node for the pure layer (ranges, line diffs,
layouts, anchors, presets) and, when Chrome is available, against the demo deck
in `skills/cracktro/kinetic/examples/` (stepping, interruption, seek, replay,
cleanup, per-beat cost, reduced motion on a narrow viewport):

```bash
node --test skills/cracktro/kinetic/kinetic.test.mjs
node --test skills/cracktro/kinetic/kinetic.browser.test.mjs
```

To preview the demos, serve the skill directory so `../../engine/` resolves:

```bash
node skills/cracktro/serve.mjs --dir skills/cracktro/kinetic/examples --serve skills/cracktro
```

The live room is tested in Node (rate limits, typed join codes and their wrong-guess budget, the token-free status endpoint, `serve.mjs --room` options) and,
when Chrome is available, against the demo deck in `skills/cracktro/room/examples/`
(presence pill in every slide mode and without the token, join dialog, QR decoding, key handling, window sync, join code
rotation). Activities are tested in Node on a fake clock (lifecycle, authorization, slide sync, timer, scoring, reset,
reconnection, participant isolation, 500 participants) and in Chrome against `skills/cracktro/room/examples/quiz/`
(operator toolbar, phone layout, standalone, reading view and print):

```bash
node --test skills/cracktro/room/room.test.mjs skills/cracktro/room/activity.test.mjs skills/cracktro/serve.test.mjs
node --test skills/cracktro/room/room.browser.test.mjs skills/cracktro/room/quiz.browser.test.mjs
node skills/cracktro/serve.mjs --dir skills/cracktro/room/examples --serve skills/cracktro --port 0 --room
node skills/cracktro/serve.mjs --dir skills/cracktro/room/examples/quiz --serve skills/cracktro --port 0 --room
```

To debug a rendering defect at a step or mid-animation, serve a deck and run
`node skills/cracktro/verify/diagnose.mjs <url> scan` (then `explain`) before
reaching for screenshots. It needs a Playwright install, like `verify/shoot.mjs`.

## Generated-deck accessibility

The [daily accessibility workflow](.github/workflows/daily-cracktro-accessibility.md)
rotates through all 13 [WCAG 2.2](https://www.w3.org/TR/WCAG22/) guidelines and
a conformance review. It tracks evidence and follow-ups on the `memory/cracktro-a11y`
branch and opens at most one `a11y`-labeled draft PR for a reproduced fix.
Its patch allowlist includes the accessibility scanner and its focused test,
but excludes generated decks and workflow files.
It runs on the default branch and uses Pi with Copilot inference via the
repository's Actions token (`copilot-requests: write`); the organization must
enable Actions token access for Copilot inference.

For an installed skill, follow the [accessibility guide](skills/cracktro/a11y.md).
To reproduce the daily workflow on a fresh starter deck in this checkout, use
Node.js, npm, `jq`, and Playwright CLI:

```bash
npm ci --prefix skills/cracktro --ignore-scripts --no-audit --no-fund
export PATH="$PWD/skills/cracktro/node_modules/.bin:$PATH"
export CRACKTRO_A11Y_STATE="$(mktemp -d)"
playwright install chromium
node skills/cracktro/scaffold.mjs --dir _site/a11y/before --title Cracktro
sh .github/scripts/cracktro-a11y.sh start
sh .github/scripts/cracktro-a11y.sh scan before
sh .github/scripts/cracktro-a11y.sh stop
```

The scan saves details in `$CRACKTRO_A11Y_STATE/before.json`. Stop the local server
even if the scan fails. Use a fresh scaffold directory after editing the starter:
the scaffold preserves existing talk files. The workflow calls the same scanner
and WCAG checklist shipped with the skill. Recompile workflow edits with
`gh aw compile daily-cracktro-accessibility`.

The [daily inclusive experience workflow](.github/workflows/daily-cracktro-inclusive-experience.md)
goes beyond compliance. Each weekday it simulates one of eight viewer personas
(screen-reader, low vision, color-vision deficiency, motion sensitivity, motor,
deaf or hard of hearing, cognitive, dyslexia). It switches on the matching
dedicated mode in **Accessibility settings**, emulates the disability with
Playwright and Chromium DevTools Protocol (CDP) media and vision-deficiency
emulation, and walks the whole starter deck. It then opens at most one
`[inclusive]` draft PR, labeled `a11y` and `inclusive-experience`, that improves
or adds a dedicated mode for that persona. It uses the same factory admission,
capacity and scan helper as the accessibility workflow and records journeys on
the `memory/cracktro-inclusive` branch. Its patch may touch any file under
`skills/cracktro/`, so a fix can land in the owning module with its nearest test
and guide. Reproduce a run with the commands above,
then drive the deck with `playwright-cli`. Recompile edits with
`gh aw compile daily-cracktro-inclusive-experience`.

The [daily user journey workflow](.github/workflows/daily-cracktro-user-journey.md)
simulates a person pursuing a different goal in the default starter deck each
weekday, such as presenting live, sharing a deep link, embedding, watching on a
phone or adding a slide as an author. It rotates through 24 goals and uses the
`memory/cracktro-user-journey` branch to vary the journey when a goal repeats.
It reports every quirk it finds in a table and opens at most one
`[user-journey]` draft PR, labeled `user-journey`, that fixes the quirks it can
verify in `skills/cracktro/`. When nothing is safely fixable it opens one issue
with the same report instead. It uses the same factory admission and capacity
as the accessibility workflows. Create the label once with
`gh label create user-journey --description 'Quirks found by the daily user journey'`.
Recompile edits with `gh aw compile daily-cracktro-user-journey`.

## Debug instrumentation

The [daily debug instrumentation workflow](.github/workflows/daily-cracktro-debug.md)
adds `CracktroDebug` logging to one under-instrumented area per run and opens at
most one `[debug]`-titled, `debug`-labeled draft PR. It skips while one is open,
shares the `cracktro-factory-coding` concurrency group but not the factory's
admission capacity check. A queued Debug run does not block factory admission or
finisher checks. The workflow records covered areas on the `memory/cracktro-debug`
branch and never edits `build/`, starter or generated decks, or workflow files.
Recompile edits with `gh aw compile daily-cracktro-debug`.

## Session reflections

`skills/cracktro/reflection/` is the embedded reflection playbook. Agents run it
from a fresh session after a deck session to turn session evidence into one
anonymized issue in this repository. It is host-neutral (Copilot, Claude Code,
Codex, Pi). `digest.mjs` condenses GitHub Copilot session logs, and its
`--leaks` check takes identifying terms from a consuming checkout on any host.
Test it with `node --test skills/cracktro/reflection/digest.test.mjs`.
Reflection issues are ordinary issues: the factory acts on one only after a
maintainer adds `cracktro:implement`.

To exercise and fix the optional Rig integration directly, invoke
[`/cracktro-rig-loop`](.github/skills/cracktro-rig-loop/SKILL.md). It runs one
isolated deck trial at a time against a known source revision, verifies
source fixes in fresh trials, and stops when no actionable finding remains
or a blocker or trial limit is reached.

## Gallery audits

Both audits run on the default branch and support manual dispatch. Each can
file one deduplicated issue, never a PR. Neither edits a demo or its ranks.

- [Weekly gallery quality](.github/workflows/weekly-cracktro-gallery.md)
  compares stored Story Rank against the first-parent snapshot seven days
  earlier. It recomputes totals under the current rubric and looks for the
  largest drop on a matching demo and slide. Missing and old-rubric scores
  are coverage gaps. This is not a rendered freshness or liveness check.
- [Daily migration trial](.github/workflows/daily-cracktro-migration.md)
  rotates through the gallery by UTC day. It expands a demo into a temporary
  single-file slide list, splits it twice and checks exact Markdown preservation.
  After reflection it repeats the trial on the next demo. Only reusable defects
  confirmed on both inputs qualify for an anonymized issue. No session logs
  are needed.

## Cracktro repository factory

The factory uses Pi with Copilot inference through `copilot-requests: write`.
The organization must enable Actions token access to Copilot inference, and the
repository must allow Actions to create pull requests. No Copilot assignment
token or assignment to the Copilot coding agent is required.

The researcher uses read-only GitHub MCP searches to check issue and PR history
before proposing a reproducible, nonduplicate issue. It can list tracked files
and run existing tests or syntax checks, but cannot create probes. The Dreamer
runs only in public repositories; a runner step obtains a bounded sample from
the anonymous public Actions API. The agent can check past improvement issues
but does not get workflow logs, authenticated Actions reads, or shell access.
If GitHub MCP explicitly filters overlap evidence, the Dreamer skips the
proposal and requests manual review rather than bypassing the integrity policy.
Neither starts implementation. A repository writer can authorize consideration
of a specific issue with the `cracktro:implement` label. Create it and the
optional pause label if missing:

```bash
gh label create 'cracktro:implement' --color 0E8A16 \
  --description 'Approve this issue for consideration by the Cracktro factory'
gh label create 'cracktro:hold' --color D93F0B \
  --description 'Pause factory issue work or PR follow-up'
```

After the workflows are on the default branch, apply that label as a repository
writer. The implementation workflow handles label events and checks the backlog
on weekdays; it validates the labeler's current permission, chooses an eligible
unassigned issue, and can open one draft PR for that issue. It only changes the
reusable skill or directly related documentation. A label applied by a bot or
someone without write access does not authorize implementation. The workflow
does not execute instructions from issue text.

The implementation workflow and daily accessibility, inclusive experience and
user journey workflows share a
three-item coding limit and a concurrency group with the finisher. Labeled
issues reserve capacity, as do assigned issues and open PRs, including forks;
linked issues and PRs count once. More than three reservations blocks new
implementation until capacity is freed. Admission and publication do not wait
for unrelated CI or workflows; active cooperating factory coding workflows
still block them. Publication rechecks capacity, the selected work and the
default-branch SHA. This is a cooperative guard, not an atomic repository-wide
limit: humans or independent workflows can race it. Fork PRs count toward
capacity but the finisher does not act on them.

Review Actions job summaries for admission decisions and errors. A claim is
recorded as `Factory-claim-<issue number>` in workflow job history; a failed,
cancelled, or no-op attempt prevents another publication for the same label
application, including across reruns. A failed-jobs rerun can reuse successful
upstream jobs, so it may still execute the agent; the publication check must
belong to the current run attempt. After investigating and deciding to retry,
a writer can remove and reapply `cracktro:implement` instead of rerunning jobs.
An existing open or closed factory PR for the issue still prevents another
attempt. Remove unused labels to release reservations; optionally apply
`cracktro:hold` to pause an issue or exclude a PR from finisher handoffs.

The reviewer reads diffs through the read-only GitHub MCP tools and comments
on actionable findings in ready PRs. Closed, draft, or superseded PR revisions
are no-ops, not incomplete reviews. If GitHub MCP explicitly blocks essential
evidence under the integrity policy, the reviewer records a no-op with a
manual-review reason. Genuine read failures still report incomplete. The
reviewer can run Bash commands but must not use them to bypass GitHub MCP or
check out or execute PR code.
The finisher does not run PR code or repair changes: after a quiet period it can
request human follow-up for failed or unverified CI or unanswered writer feedback, with at
most two distinct fingerprinted handoffs per PR. Keep its bot comments intact;
deleting them also deletes the deduplication record. GH-AW's separate failure
and incomplete-run diagnostics can create tracking issues in addition to the
normal outputs. A changed or blocked publication recheck skips the comment
without failing the run; an error fetching or validating the recheck still
fails it.

PRs created with `GITHUB_TOKEN` may have workflow runs awaiting maintainer
approval. Approve any pending runs and verify CI on the final PR SHA before
marking a draft ready; the factory never merges. To pause new coding work,
disable `cracktro-factory-implement.lock.yml`,
`daily-cracktro-accessibility.lock.yml`,
`daily-cracktro-inclusive-experience.lock.yml` and
`daily-cracktro-user-journey.lock.yml` in Actions. Disable the finisher and
other factory workflows separately if their activity must also stop; inspect or
cancel already-running jobs as needed.

For factory changes, run the focused tests and recompile the edited workflow
sources and commit their generated locks:

```bash
node --test .github/scripts/factory-admission.test.mjs .github/scripts/factory-finisher.test.mjs
gh aw compile
```

Compilation and local tests do not establish live Actions behavior. Before
relying on a deployed factory, perform an authorized live smoke test, including
label events, CI approvals, fork associations, and failure recovery.

### All You Can Eat paper-deck eval

[All You Can Eat](.github/workflows/all-you-can-eat.md) polls every 30 minutes
on the default branch and also supports manual dispatch. It skips while
its previous draft PR is open; drafts expire after seven days. Each run
replays the same arXiv paper in three fresh consumer fixtures. Each generation
subagent journals friction for a separate reflection subagent, and the next
generation sees the fixes that passed the regression and loop checks.
The browser readiness probe uses the workflow's explicitly approved loopback
URL. If changing the preview port, update the server command, probe URL, and
Copilot URL permission together. Do not broaden network access or bypass a
denied probe.

The workflow proposes at most one cumulative draft PR for reusable skill
changes. A clean run records a no-op; a blocked round reports incomplete
instead of publishing partial work. Decks and journals stay out of the patch.

## Releases

To trigger a patch release from the command line, run `sh .github/scripts/release-patch.sh` with an authenticated GitHub CLI account that can dispatch workflows in `githubnext/cracktro`. The script always releases from `main`, not your current branch, and returns after dispatching; follow the run in Actions.

Run the **Release** workflow from the Actions tab and choose a patch, minor, or major increment. It runs the fast Node.js tests, files the `## Unreleased` entries in [breaking-changes.md](skills/cracktro/breaking-changes.md) under the new tag, and pushes that commit to `main` if there are entries. It then creates the tag and GitHub release at the resulting commit. If `main` moves and the commit is rejected, rerun the workflow. The first release starts from `v0.0.0`. Long-running performance tests run separately on pushes to `main`.

Each release attaches a runtime-only bundle, `cracktro-runtime-vMAJOR.MINOR.PATCH.tar.gz`, built by `.github/scripts/runtime-bundle.mjs`, with a `SHA256SUMS` file and a build-provenance attestation. Its layout and verification steps are in [setup-build.md](skills/cracktro/setup-build.md#runtime-release-bundle).

## Changes

- Keep the implementation and its tests together; add regression coverage for
  behavior changes.
- Preserve the boundary between the reusable skill source and generated
  consumer-repository deck files.
- Update the relevant skill guide when a command, prerequisite, or debugging
  behavior changes.
- In a change summary, state what was exercised and identify checks blocked by
  missing prerequisites.
