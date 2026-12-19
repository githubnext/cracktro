# Graph starter demos

Part of [graph.md](graph.md). For maintaining the starter deck's two graph slides.

## `#feature-graph` (massive, real data)

`starter/deck/feature-graph.js`: github/gh-aw's REAL Go file dependency graph — 1,937 files, 11,120 call dependencies, eight package groups.

- Extracted with gopls via `lsp/lsp.mjs graph --level file --no-tests` ([lsp.md](lsp.md)); `graph/gh-aw-go.json` records the gh-aw commit and server.
- An edge = a function in one file calls one in the other; calls through interfaces or reflection are missing.
- Nodes colored by package group (`groupOf`), Octicon per role (`ICONS`: entry point, engine, validation, secrets, lock file, jobs, compiler, git, GitHub APIs, network, schedule, parser, linter, console).
- Layout precomputed with MDS + bundled routing (`simplify: 2`).
- Loads `graph.js` lazily ([graph-slide.md](graph-slide.md#loading)); embeds `CracktroGraph.slide({ embed: true, precomputed, tour })` with `tour` = URL of the precompiled tour (`TOUR` in `graph/gh-aw-go.mjs`).
- Tour: starts on a zoomed-in `view` of the dense middle, nothing selected; then follows one `gh aw compile` in five stops, each selecting its subject:
  1. CLI path `cmd/gh-aw/main.go` → `compileWorkflowFile` (`CLI_PATH`)
  2. parsing and schema validation into `pkg/parser` (`PARSE_PATH`)
  3. `CompileWorkflowData` → `buildJobs` (`COMPILE_PATH`)
  4. job builder files (`nodes: JOB_FILES`)
  5. lock-file write and check (`nodes: LOCK_FILES`)
- `directed: true`: every hop is a real edge, flown in call direction.
- `STOPS` keeps the step count right before the tour file loads.
- `screen: true` fills the window, header floats, an `inset` function keeps fits below the header and above the dock. No graph toolbar (the dock does it). A dark scrim on the window layer dims the backdrop grid.
- Sound (M): `sound.tourNode` pings per path node, `sound.tourStop` chimes on arrival (named sounds in `starter/deck.js`).

```sh
node <skill-dir>/graph/gh-aw-go.mjs           # re-lay out when stale (--force: always, ~8 minutes), then recompile the tour
node <skill-dir>/graph/gh-aw-go.mjs --check   # exits 1 when the committed layout or tour is missing or stale
node <skill-dir>/graph/gh-aw-go.mjs --refresh <gh-aw checkout> --tools <lsp tools>   # re-extract with gopls first
```

- `facts()` recomputes caption numbers; `graph/graph.test.mjs` checks tour, slide, its `slides.md` entry, layout and compiled tour agree with the generator.
- After `--refresh`: re-trace `CLI_PATH`, `PARSE_PATH`, `COMPILE_PATH`, `JOB_FILES`, `LOCK_FILES` in gh-aw source, update captions with the story, and rebuild the voice track ([voice.md](voice.md)).

## Small static demo

`#feature-graph-flow` (`starter/deck/feature-graph-flow.js`): a SYNTHETIC release pipeline, 37 steps, 57 dependencies, four stages (`graph/flow.mjs`). Follow this pattern for small graphs that never change at run time.

- Uses no viewer: laid out at design time by `graph/diagram.mjs` ([diagram-layout.md](diagram-layout.md)) with `algorithm: "layered"`, `routing: "auto"` (Sugiyama splines), `direction: "LR"`. `flow.mjs` splices the `toJs` output into a generated block of `CracktroDeck.s(...)` calls. No `graph.js`, worker, MSAGL or layout asset loads.
- Boxes carry their stage as `data-step`; wires carry the later stage of their ends, so `reveal()` builds stage by stage (4 triggers, then build, test, ship).
- Three `lit` stops (`data-lit`) follow: test stage; publish gate + neighbours; one push through the gate to production. The rest dims; a caption tracks each step.
- While active, the SVG moves to a fixed `.ct-gflow-screen` layer just before the stage (window-sized between header and caption) and returns on leave, so overviews and print keep the in-slide copy. The layer mirrors `data-step` and section accent; no scrim.
- Colors: `.ct-flow-svg` in `starter/deck.js`; highlights `var(--ac)`.

```sh
node <skill-dir>/graph/flow.mjs           # re-lay out and splice the generated block into the slide
node <skill-dir>/graph/flow.mjs --check   # exits 1 when the slide's generated block is stale
```
