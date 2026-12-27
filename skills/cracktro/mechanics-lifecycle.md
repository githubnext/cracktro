---
keywords: lifecycle, transitions, enter, leave, tick, still, slide clock, graphFor, graphDocuments, lazyEngine
---

# Cracktro mechanics: slide lifecycle

Part of [Cracktro deck mechanics](mechanics.md).

## Transitions and slide lifecycle

Same-band main-line moves push horizontally; crossing bands or moving within a
column push vertically; direction follows destination position. Ordinary
entry/exit is **800 ms** with `cubic-bezier(.26,.86,.44,.985)`; `.leaving`
clears after 800 ms.

| Move | Normal-motion staging |
|---|---|
| Ordinary push | 800 ms |
| Forward entry into `red` from a non-red slide | 900 ms pre-cover, then 800 ms entry |
| Light/dark change, unless red-entry staging takes priority | 600 ms fade, 900 ms background swap, then 800 ms entry |

Concept helpers add their own choreography and reduced motion can bypass
staging: never infer the final frame from a 200 ms transform sample or a fixed
1 s sleep (see [Settled state](mechanics-automation.md#settled-state-and-screenshot-automation)).

**Hooks.**

- `enter(dir)` resets the slide. It can run again without a `leave` (linked
  peer reconnect, lobby replay): keep it idempotent. `leave` runs on slide
  changes and same-slide restarts.
- `tick(t, frame)` runs only for the current unparked slide. Draw from the
  applied graph `frame` when present. Without a graph, `t` is an absolute
  monotonic timestamp in **milliseconds**, not time since entry or a frame
  delta: capture `start = CracktroDeck.now()` in `enter` and use `t - start`.
- Never use wall time: tour jumps park a slide without re-entering it and stop
  its clock until return; evidence dialogs hold its clock and animations.
- `still()` optionally paints the finished export frame.

**Animation loop cap.** Slide animations loop at most **eight times** per visit,
then hold their last frame; re-entry restarts the count.

- The runtime caps every infinite CSS/Web Animation in the current slide (fill
  extended forwards). `aw.process` and `aw.race` stop after the same count.
- Set deck-wide with `CracktroDeck.create({ animationLoops: 4 })` or
  `animationLoops: Infinity`; anything but a positive integer or `Infinity`
  throws.
- For a repeating graph set `cycleMs`. A standalone `tick` loop must clamp too:
  `const e = Math.min(t - start, CracktroDeck.animationLoops() * cycle - 1)`.

**Export and capture.**

- PDF export advances `onNext()` to the last step, calls `still()`, then holds
  that frame without ticking. Report progress with `steps(): [done, total]`
  so long builds get time for each step's clock and worker frames.
- Looping and typewriter slides must provide a synchronous, deterministic
  `still()` that paints the complete code, map and cards; fast-forwarding their
  clock can land mid erase/retype. Reuse an entry/reset helper only if it
  paints the fully populated frame.
- `controller.capture(id, { width, height, image, quality })` prepares the same
  final frame (Story Rank), restores the shown slide, and returns
  `{ id, index, final, text, image? }`. `final` is `"still"`, `"steps"` (steps
  and finite timers ran out) or `"indeterminate"` (`tick()` without `still()`
  or steps or timers that fail to finish);
  `image` is a data URL painted like a PDF page, omitted when indeterminate or
  `image: false`.
- `controller.motionState()` reports
  `{ reduced, animationsOff, prefersReduced, source }` without changing
  preferences.
- Prefer batched SVG paths over large duplicate canvas backing stores for dense
  static maps. If PDF picture settlement cannot allocate a scratch context,
  export errors rather than saving a partial picture.

**Hidden slides and reduced motion.**

- Hidden slides retain DOM. Their CSS animations (including pseudo-elements)
  pause; JavaScript timers, rAF loops and Web Animations need their own
  lifecycle (`perf.md`).
- Put entry CSS under `.active .demo-part`; the runtime forces layout before
  reactivation to restart it.
- Check `CracktroDeck.reducedMotion()` in code and use
  `@media (prefers-reduced-motion: reduce)` in CSS so Q and OS both work.
- `tick` still runs with motion off: draw a final frame once instead of
  looping.
- Reduced motion removes animation, not steps: forward entry still starts at
  step 0 and each `onNext` shows that step's finished frame. Do not jump to the
  last step on entry.

### Coordinated effects

Use one [animation graph](animation-graph.md) for signals, simulation, idle
poses, shader, 3D scene and local score. Keep authored hooks on the slide;
do not also spread the same adapters. [Migrate a slide](animation-graph-v2.md).

### Slide shaders

Put an effect in `graph.shader` or a scene in `graph.scene3D`. Both fill
the slide by default; supply `host` to embed. Put custom adapters under
`shader.options` or `scene3D.options`. Keep simulation, controls
and accessible content outside the canvas. See [shaders](shaders.md)
and [3D](cracktro3d.md).

### Worker graph loop

Add `graph` beside `id` in `CracktroDeck.slide` or on the slide returned
by `build`, never both. Omit it for `tick(t)` alone. Refresh the engine;
no new script tags. Reuse an existing `.meter` descendant:

```js
CracktroDeck.slide({
  id: "progress",
  graph: 600,
  scope: true,
  css: `.meter { transform-origin: left; transform: scaleX(var(--progress, 0)); }`,
  build: ({ h }) => ({
    group: "demo",
    el: h("section", { class: "slide" }, h("div", { class: "meter" }, "Ready")),
  }),
});
```

`graph: 600` means `graph: { signals: { progress: 600 } }`.
It drives `--progress` linearly from 0 to 1 over 600 ms once per visit,
then holds. Zero is immediate. Reduced motion and export use 1. Return a
number from `graphFor` to apply the same timing to several slides.
For a delay or easing, expand the cue instead of adding a timer.

Each visit gets a private worker, graph, tracks, variables and elapsed clock.
An optional `tick(t, frame)` still runs on the UI thread at deck cadence
after the first sample. `t` is the usual deck clock in milliseconds.
`frame.t` is the latest applied slide-local time in seconds, not the time
just requested. `frame.values["--progress"]` reads the host's numeric value;
`frame.nodes[id]` reads a mounted node's animated values (host ID 0).
Snapshots are immutable and can repeat while playback is held. Check
`frame.revision` and `frame.observationRevision`, not elapsed time alone.
`graph.render(frame)` can paint a custom view from that sample. Export
delivers the sampled frame to `tick` before the authored `still` hook.
The graph does not replace navigation, `enter`, `leave`, steps or `remaining`. Leaving terminates the
worker and restores the slide's inline variables. Slides can reuse names.
No worker starts for legacy slides. Serve graph slides over HTTP(S);
worker failures report `cracktro:error`, never a silent switch to `tick`.

- `signals` accepts named timings, e.g. `signals: { fade: { duration: 400 } }`
  exposes `--fade` from 0 to 1 in 400 ms. No independent timer is needed.
  Optional `bezier: [x1, y1, x2, y2]` samples a CSS easing curve into linear keys.
  `duration: 0` jumps at `delay`. The graph holds at the last cue end.
- For a continuous expression, use
  `graph: { signals: { angle: "t * 180" }, cycleMs: 2000, stillMs: 500 }`.
  `cycleMs` caps continuous playback according to `animationLoops`; it
  does not wrap `t`. Use `stillMs` for reduced motion and export (default:
  last cue end or 0). The runtime waits for that worker sample on export.
- `graph: { operators, root, tracks, stillMs }` defaults to version 2;
  `tracks` stays at version 1. Omit `root` for a single operator, or use a
  local `slides` list with `transitions` instead. Graph times are seconds
  relative to slide entry. Its internal timeline never navigates the deck.
  Use `signal:name` in an operator's `bind` or `context` to reuse a signal.
- For a presenter-driven sequence, use `StepRise` with `params: { count: 3 }`,
  a `reveal` track, and a `steps()` hook returning `[done, 3]`. Put `stepMs`
  (the duration including delay) and `stillMs` (initial entrance end) on
  the graph. Each newly revealed row starts its own sample of `reveal`
  at zero; CSS reads `--reveal-1`, `--reveal-2`, etc. Going back removes
  the corresponding start times. Do not combine `stepMs` with `cycleMs`.
- Compose operators with `{ op: "Layer", inputs: { layers: ["a", "b"] } }`.
  Its `.ct-layer` container passes `context` variables down to its children.
  On the root, `params: { host: true }` uses the existing slide instead:
  authored SVG, text and worker-created layers can all read the same sample.
  See the [orbital loom](starter/deck/feature-orbital-loom.js).
- `PointCloud` creates a `.ct-cloud` with 1–512 `.ct-point` elements
  (`count`, default 120, must be static). `shape` interpolates between
  sphere (0), trefoil (1) and galaxy (2). Bind `yaw`, `pitch`, `twist` and
  strand `phase` in radians, `radius` as a scale, and `spread` for a seeded
  burst. CSS maps the projected `--x` and `--y` to distances from the
  center and `--depth` (0–1) to size or brightness. `--index` and `--seed`
  are static. Budget three slots per point plus animated context variables.
  For dense clouds, set static `params.canvasSize` (1–2048 pixels per side)
  and `params.color` (`#rrggbb`, default white) when the browser supports
  `transferControlToOffscreen`. The worker draws a centered square spanning
  3.25 projection units instead of emitting point elements or slots. Position
  `.ct-cloud canvas` in CSS. Omit `canvasSize` or set it to zero for DOM points.

With no explicit graph, `create({ graphFor(slide) { ... } })` can return
a graph for matching slides. Return `undefined` for slides that need no
graph, including any static `file:` fallback. Inspect the current graph
with `controller.inspectGraph()` when checking samples and settlement.

#### Standalone sampling

For standalone tooling, `graphDocuments(spec, id)` from `animation.js`
returns `{ graph, tracks, stillMs, endMs }`. Use `cueTracks(cues)` if only
converting a map of `{ duration, delay, bezier }` timings. To check a pose
without a DOM or running the slide, use a Node module beside `animation.js`:

```js
import { graphDocuments } from "./animation.js";
import { evaluateAt } from "./worker/runtime.js";

const { graph, tracks } = graphDocuments({
  signals: { phase: "t * 2", level: "(1 + sin(beat)) / 2" },
}, "meter");
const sample = evaluateAt(graph, tracks, .5);
```

Expect `--phase` 1 at half a second. On the slide use
`opacity: var(--level)` or `transform: rotate(calc(var(--phase) * 1rad))`.
See [expressions and tracks](animation-graph.md#score-one-action-then-connect-the-parts).
An expression-only graph defaults to 120 BPM and four rows per beat.
A generated cue score uses one row per ms. Keys are sorted by row;
the left key selects `step` (default),
`linear`, `smooth` or `ramp` (`expm1(x)/expm1(1)`). Values clamp at either
end and empty tracks return zero.

These helpers do not serialize the slide's `tick` or `render` functions.
Use the deck runtime for browser playback over HTTP(S).

### Managed slide workers

One sync/async function per reviewed deck `workers/` file, e.g. `workers/total.js`:

```js
CracktroWorker.register(values => values.reduce((sum, value) => sum + value, 0));
```

In `build({ h, registerWorker })` (same as `CracktroDeck.registerWorker`),
register the finished slide before returning it:

```js
const output = h("output", {});
const slide = {
  group: "dark", el: h("section", { class: "slide" }, output),
  enter() {
    total([2, 3, 5]).then(value => { output.textContent = String(value); })
      .catch(error => { if (error.name !== "AbortError") console.error(error); });
  },
};
const total = registerWorker(slide, "total");
return slide;
```

- The name is a literal file stem (letters, digits, `_`, `-`), never
  participant data, a URL or a closure. Serve over HTTP(S).
- The first call while active starts a dedicated worker; repeated `enter`
  reuses it. Arguments/results are structured-cloned; calls run FIFO, including
  async work. A throw or uncloneable value rejects only that call.
- Leave, restart and page hide terminate the worker and reject outstanding
  calls with `AbortError`; calls outside the active lifetime reject with
  `InvalidStateError`. Re-entry starts fresh.

For a WebGL simulation, keep solver state in the worker behind one handler for
`init`, `advance` and `seek`, and return fresh snapshot buffers (transfer
detaches them in the worker):

```js
// workers/traffic.js, alongside the solver functions
CracktroWorker.register(command => {
  updateRoads(command);
  const roads = snapshots();
  return CracktroWorker.transfer({ t: time(), roads },
    roads.flatMap(r => [r.cars.buffer, r.ramps.buffer]));
});
```

- Send `simulate({ type: "init", ...geometry })` on entry.
- In `tick`, accumulate elapsed time while `simulate.pending()` is nonzero
  instead of queuing a frame per tick; otherwise send
  `simulate({ type: "advance", dt })` and draw the snapshot.
- For reduced motion or export, queue a `seek` after `init` or the last
  advance; return `simulate({ type: "seek", t }).then(draw)` from `still()` so
  capture waits for the draw.
- Handle `AbortError` when navigating away. For streaming state and simulation
  controls use [CracktroSim](simulator.md).

### Lazy slide engines

Optional engine → `CracktroDeck.lazyEngine(id, options)` in `build`.
For scaffold dependency detection, pass literal `"graph"`, `"kinetic"`,
`"repotown"` or `"uas"`. Fixed scripts beside `runtime.js` only, dependency
order, shared requests across slides. No script URL or source.

```js
const wait = h("p", { role: "status" }, "Loading scene…");
const el = h("section", { class: "slide" }, wait);
return {
  el, group: "examples",
  ...window.CracktroDeck.lazyEngine("kinetic", {
    el, wait, steps: 3, prewarm: "mount",
    error: message => `Scene unavailable: ${message}`,
    mount() {
      const scene = window.CracktroKinetic.scene(spec);
      scene.mount(el);
      return scene.slide();
    },
  }),
};
```

- `steps` is the press count before the engine is ready.
- `mount(base)` runs synchronously once per slide after loading; resolve assets
  against runtime directory `base`. Return hooks as needed: `enter`, `leave`,
  `steps`, `onNext`, `onPrev`, `describe`, `remaining`, `still`.
- A departed visit cannot enter after loading; release per-visit resources in
  `leave`. A failed load or mount shows `error(message)` in `wait` on entry and
  retries next visit.
- `prewarm`: omit for entry-only loading (UAS); `"load"` fetches scripts from
  one slide away (City); `"mount"` also mounts and calls `prefetch()` if present
  (Graph, Kinetic). Keep expensive viewer or worker creation in `enter`.

### Same-origin interactive frames

`CracktroDeck.interactiveFrame(host, { src, title, label })` hosts trusted
same-origin content that needs its own document. Remote URLs, `data:` URLs and
inline child scripts are not supported.

```js
const frameHost = h("div", { class: "interactive-frame" });
const frame = CracktroDeck.interactiveFrame(frameHost, {
  src: "./interactive/counter.html",
  title: "Interactive counter",
});
slides.push({
  id: "counter",
  group: "demo",
  el: h("section", { class: "slide" }, frameHost),
  enter: frame.enter,
  leave: frame.leave,
  onNext: () => frame.send("next-step"),
  onPrev: () => frame.send("previous-step"),
});
```

- Wire `enter`/`leave` to the slide. No frame exists before entry; one instance
  is reused across consecutive entries and disposed on leave or restart (which
  then create a fresh one). Reading view pauses it without destroying state.
- The child URL loads only when the viewer uses the **Activate** button; until
  then the frame is inert and unfocusable, so child autofocus cannot steal deck
  focus. Shift+Esc returns focus to the activation button.
- Disposal calls the child's `window.cracktroDispose` once, while still
  connected; define it in the child's source file to release timers/listeners.
- The child should pause/resume its clock on `cracktro:stage-visibility`, whose
  detail is `{ source: "cracktro", visible }`.
- `frame.send(command)` dispatches a synchronous, cancelable
  `cracktro:frame-command` on the child window with detail
  `{ source: "cracktro", command }` (`"next-step"` or `"previous-step"`). The
  source tag identifies the protocol; it does not authenticate. The child calls
  `preventDefault()` only if it consumed the command; leaving it uncanceled at a
  boundary makes the hook return `false` so the deck navigates.
- Commands are not queued: before activation/load, in reading view or after
  leave, `send` returns `false`. Sending does not move focus; once focus is in
  the frame, the child owns its keys.

```js
window.addEventListener("cracktro:frame-command", event => {
  if (event.detail?.source !== "cracktro") return;
  const direction = event.detail.command === "next-step" ? 1 : -1;
  if (moveStep(direction)) event.preventDefault();
});
```
