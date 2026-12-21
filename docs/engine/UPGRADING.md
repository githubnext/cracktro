# Move one slide to the worker

Refresh the deck's engine with the usual scaffold command. Serve it with
the skill's `serve.mjs`. No deck-wide graph, new script tag or change to
other slides is required. Legacy slides remain the default.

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
