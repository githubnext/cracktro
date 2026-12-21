# Move one slide to the worker

Refresh the deck's engine with the usual scaffold command. Serve it with
the skill's `serve.mjs`. No deck-wide graph, new script tag or change to
other slides is required. Legacy slides remain the default.

## Rebuild the tutorial intro

From the repository root:

```sh
npm --prefix skills/cracktro run engine:migrate
npm --prefix skills/cracktro run --silent engine:validate -- starter/content/graph.json starter/content/tracks.json
node --test skills/cracktro/engine/migrate.test.mjs skills/cracktro/engine/migrations/index.test.mjs
```

The one-time extraction from the old title and deck scripts is checked in as
[`starter/intro.json`](../../skills/cracktro/starter/intro.json). Edit that
source, not its generated copies. It contains the title strings, snapshot,
copy and live-data labels, repository, theme, music and two millisecond cues.
The converter expands the easing curves into tracks and preserves `content`
on the graph. It does **not** run or parse arbitrary slide JavaScript.
For another deck, first separate its data from the event handlers as below.
Use `engine:migrate -- --source path/to/intro.json --out path/to/output`
from the skill directory to try another input. Unsupported source fields
or malformed timings produce a nonzero exit and a `migration-report.md`
checklist. Do not publish stale output after a failed conversion.

Commit the [generated files](../../skills/cracktro/starter/content/) with
the source. A fresh tutorial scaffold embeds them in the external title
module and shared deck configuration; no runtime fetch or inline script
is needed. A scaffold refresh deliberately preserves existing authored
files. For an existing deck, port its title in place or copy the relevant
changes from a fresh scaffold, keeping local content and steps.

## Worked port: presenter-triggered rise

Before, toggling the shown class started `animation: rise .45s ease-out both`.
The reveal clock belonged to the browser. After, the title's `steps()`
still returns `[done, 3]`, and the graph uses one slot per revealed row:

```js
graph: {
  operators: { title: { op: "StepRise", params: { count: 3 },
    context: { "--kicker": "track:kicker" } } },
  tracks, stepMs: 450, stillMs: 1000,
},
```

1. Keep semantic DOM, keyboard state, visibility, clipboard and ARIA updates
   in `build` and the existing event handlers. For new operator-owned DOM,
   use `ctx.create(tag, parent, className)` in `mount` and `ctx.emit` for
   static attributes and text. `StepRise` reuses `ctx.container` (the slide
   host), so no wrapper changes its child selectors.
2. Allocate stable numeric properties with `ctx.slot` in `mount`. Use a
   short, scoped name per independent value. Here `--reveal-1` through
   `--reveal-3` are dimensionless progress, while `--kicker` uses the
   slide-local clock. Avoid writing these properties from `tick`.
3. In [`StepRise.update`](../../skills/cracktro/engine/operators/StepRise.js),
   read the start times from `frame.inputs.get("steps")`. Sample the
   `reveal` track at `t - start` in seconds, writing only
   `frame.values[slot]`. No timers, layout reads or structural ops.
   The adapter truncates the list when going back. A second press can
   start another row before the first finishes. `stepMs` includes any
   delay; `stillMs` covers the initial entrance. Export completes all rows.
4. Replace the keyframes with CSS such as `opacity: var(--reveal-1, 0)`
   and `transform: translateY(calc(.3em * (1 - var(--reveal-1, 0))))`.
   Keep units, scale and blur in CSS. Only enable these formulas on the
   graph path; direct-file and initially reduced-motion previews must
   show readable rows immediately.
5. Register a new operator in `engine/operators/index.js` and include its
   source in `CORE_ENGINE` in `scaffold.mjs`. Test the port without a DOM:
   `evaluateAt(graph, tracks, 2.25, { steps: [2, 2.1] })` should have two
   different nonzero row progress values and a zero third row. Then
   compare Chrome captures at the [recorded offsets](recon.md#baseline),
   including reverse, reduced motion and still export, before removing
   old writers. The interactive host is not a second renderer.

## Versioning

Graph and score each start at `version: 1`. For each incompatible document
change append a pure `vN → vN+1` function to the corresponding list in
[`engine/migrations/index.js`](../../skills/cracktro/engine/migrations/index.js).
For incompatible operator parameters, increment the definition's `version`
and append a `({params}) => ({version: N + 1, params: ...})` migration to
its `migrations` list. Omitted operator versions mean v1. Add old/new
fixtures to `engine/migrations/index.test.mjs`. Load and validation share
the upgrade path; validation prints `{errors, applied}` including each
upgrade's path, source and destination versions. Unknown future versions
are errors, not defaults.

## Replace a numeric loop

Suppose an existing slide creates a bar in `build`, with logic like:

```js
enter() { start = CracktroDeck.now(); },
tick(t) { bar.style.transform = `scaleX(${Math.min(1, (t - start) / 600)})`; }
```

Keep the bar and its semantics. Add a property to that slide's registration:

```js
loop: { cues: { fill: { duration: 600 } } },
```

Set the formula in the slide's existing CSS:

```css
.bar { transform-origin: left; transform: scaleX(var(--fill, 0)); }
```

The `Loop` operator exposes `--fill` on the slide root, not a new wrapper.
The worker samples the cue as a linear track, clamps it after 600 ms and
the applier writes only changed numeric values. Remove the obsolete timing
code after comparing the result. For comparison, set `loop: "legacy"` while
the old `tick` is still present. Never maintain two writers to the same CSS
property. Keep unrelated hooks; `enter`, `leave`, steps and `still` still run.

For an expression, use `loop: { bindings: { "--x": "20 * sin(t)" } }`
and `translateX(calc(var(--x, 0) * 1px))`. `loop` builds a one-operator
graph. To name the operator and supply a score directly, use `graph`
instead. The optional callback below belongs on the built slide:

```js
graph: {
  root: "local",
  operators: {
    local: { op: "Loop", params: { host: true }, context: { "--fill": "track:fill" } },
  },
  tracks: {
    version: 1, bpm: 100, rowsPerBeat: 4,
    tracks: { fill: [{ row: 0, value: 0, interp: "linear" }, { row: 4, value: 1 }] },
  },
  stillMs: 600,
},
tick(t, frame) {
  this.el.classList.toggle("complete", frame.values["--fill"] === 1);
},
```

The example reaches row 4 at 0.6 s. `frame.t` is the applied time in
seconds; `t` remains the deck clock in milliseconds. Keep callbacks for DOM
work, not to recalculate graph variables. `loop: { graph, tracks }` also
accepts an existing versioned document. Explicit graph intervals exclude their end:
choose a duration covering the whole intended visit, not just the reveal.
Names and time are local; another slide can use `local` and `fill` without
sharing state. `slideLoopDocuments` converts the shorthand into graph and
track data in Node, without executing the authored slide. It does not parse
arbitrary JavaScript or convert DOM callbacks automatically.

For repeated effects, see the [starter's `loopFor`](../../skills/cracktro/starter/deck.js):
it returns the same delayed, eased heading cue for matching slides without
an authored tick. Each instance has its own worker, not a shared timeline.
An explicit declaration wins, including `loop: "legacy"`. For a starter
slide with coordinated entrances, return `loop: entryLoop(el, cues)` from
`build` using `entryLoop` from the kit. This combines the heading and
content cues in one worker. Use final styles by default and apply the
animated formulas under `.ct-heading-loop` so a file preview or a deck
opened with reduced motion shows the completed content. See
[research citations](../../skills/cracktro/starter/deck/citation-research.js)
and the [staggered bars](../../skills/cracktro/starter/deck/feature-data-story.js).
Keep presenter-driven steps separate: entrance time starts on slide
entry, not when the presenter presses an arrow key. The
[theme preview](../../skills/cracktro/starter/deck/design-a-theme.js) uses
a full graph for drift and keeps its live skin label on the UI thread.

## Check the result

Compare the same viewport and inputs at entry, mid-rise and settlement.
In the example expect 0, 0.5 and 1 at 0, 300 and 600 ms. Check reduced
motion and export, leave for a legacy slide, then return. The original inline
properties should be restored on leave. For a runnable mixed example see
the [browser fixture](../../skills/cracktro/engine/slide-loop.browser.fixture.js)
and the [lifecycle API](../../skills/cracktro/mechanics-lifecycle.md#worker-graph-loop).
