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
- `tick(t)` runs only for the current unparked slide. `t` is an absolute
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
- A slide's own `tick` loop must clamp too:
  `const e = Math.min(t - start, CracktroDeck.animationLoops() * cycle - 1)`.

**Export and capture.**

- PDF export advances `onNext()` to the last step, calls `still()`, then holds
  that frame without ticking.
- Looping and typewriter slides must provide a synchronous, deterministic
  `still()` that paints the complete code, map and cards; fast-forwarding their
  clock can land mid erase/retype. Reuse an entry/reset helper only if it
  paints the fully populated frame.
- `controller.capture(id, { width, height, image, quality })` prepares the same
  final frame (Story Rank), restores the shown slide, and returns
  `{ id, index, final, text, image? }`. `final` is `"still"`, `"steps"` (steps
  and finite timers ran out) or `"indeterminate"` (`tick()` without `still()`);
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

Use one [experience](experience.md) for a graph, simulation, idle poses,
shader, 3D scene and local score. Keep authored hooks on the slide; do not
also spread the same adapters. [Migrate a slide](experience/upgrade.md).

### Slide shaders

Spread `...CracktroDeck.shader(el, effect, { host })` for an optional WebGL
visual driven by the applied graph frame. `loadShaderLayer` is the manual
alternative. Keep simulation, controls and accessible content outside the
shader; follow [shaders.md](shaders.md).
For [3D](cracktro3d.md), spread `...CracktroDeck.scene3D(el, scene)` into
the slide. Full slide by default; pass `{ host }` to embed.

### Worker graph loop

For worked examples, technique selection and sources, see
[Authoring animation graphs](animation-graph.md).

**Choose per slide.** Set `loop: "legacy"` to keep `tick(t)` alone.
To run a graph, add a `graph` object or its `loop` shorthand beside `id` in
`CracktroDeck.slide`, or on the slide returned by `build`, not both.
No change to the deck's `create()` call or HTML is needed after refreshing
the engine. This example reuses an existing `.meter` descendant:

```js
CracktroDeck.slide({
  id: "progress",
  loop: 600,
  scope: true,
  css: `.meter { transform-origin: left; transform: scaleX(var(--progress, 0)); }`,
  build: ({ h }) => ({
    group: "demo",
    el: h("section", { class: "slide" }, h("div", { class: "meter" }, "Ready")),
  }),
});
```

`loop: 600` means `loop: { cues: { progress: { duration: 600 } } }`.
It drives `--progress` linearly from 0 to 1 over 600 ms once per visit,
then holds. Zero is immediate. Reduced motion and export use 1. Return a
number from `loopFor` to apply the same timing to several slides.
For a delay or easing, expand the cue instead of adding a timer.

Each visit gets a private worker, graph, tracks, variables and elapsed clock.
An optional `tick(t, frame)` still runs on the UI thread at deck cadence
after the first sample. `t` is the usual deck clock in milliseconds.
`frame.t` is the latest applied slide-local time in seconds, not the time
just requested. `frame.values["--progress"]` reads the host's numeric value;
`frame.nodes[id]` reads a mounted node's animated values (host ID 0).
Snapshots are immutable and can repeat while playback is held. Export
delivers the sampled frame to `tick` before the authored `still` hook.
The graph does not replace navigation, `enter`, `leave`, steps or `remaining`. Leaving terminates the
worker and restores the slide's inline variables. Slides can reuse names.
No worker starts for legacy slides. Serve graph slides over HTTP(S);
worker failures report `cracktro:error`, never a silent switch to `tick`.

- `cues` accepts one map of `CracktroScenes` millisecond timings and
  exposes `--name` from 0 to 1. No callback or independent timer is needed.
  Optional `bezier: [x1, y1, x2, y2]` samples a CSS easing curve into linear keys.
  `duration: 0` jumps at `delay`. The graph holds at the last cue end.
- `bindings` sets variables from expressions or tracks, e.g.
  `loop: { bindings: { "--angle": "t * 180" }, cycleMs: 2000, stillMs: 500 }`.
  `cycleMs` caps continuous playback according to `animationLoops`; it
  does not wrap `t`. Use `stillMs` for reduced motion and export (default:
  last cue end or 0). The runtime waits for that worker sample on export.
- `graph: { operators, root, tracks, stillMs }` defaults to version 1.
  Omit `root` for a single operator, or use a local `slides` list instead.
  `loop: { graph, tracks, stillMs }` still runs complete versioned documents on
  this slide alone. Graph times are seconds relative to slide entry. Its
  internal timeline never navigates the deck. Do not combine `graph`
  with shorthand bindings, context or cues, or supply separate tracks for cues.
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

With neither declaration, `create({ loopFor(slide) { ... } })` can return a
shared shorthand for matching slides. Returning `undefined` or omitting
the helper keeps the legacy lifecycle. Explicit choices always win.

For stand-alone tooling, `slideLoopDocuments(spec, id)` from `loop.js`
returns `{ graph, tracks, stillMs, endMs }` for one configuration. Use
`cueTracks(cues)` for only the progress bindings and their score.

#### Standalone host

For an HTTP(S)-served host, `createLoop` in the scaffolded `loop.js` module
binds CSS variables on an existing element to a worker graph. Use a reviewed
external module, not an inline script. For example, in a module beside
`loop.js`:

```js
import { createLoop } from "./loop.js";

const loop = createLoop(document.querySelector(".meter"), {
  "--phase": "t * 2",
  "--level": "(1 + sin(beat)) / 2",
});
loop.play();
```

Use `opacity: var(--level)` or `transform: rotate(calc(var(--phase) * 1rad))`
in CSS. Call `pause()`, `seek(seconds)`, `play()` and `destroy()` from the
host lifecycle. Destroy restores prior inline variables. The optional third
argument accepts `audioTime` (a host clock returning seconds), `inputs`
(event-to-data readers), `onError`, and a versioned `tracks` document.
With audio, seek and pause the audio source as well. Use one loop per host.

`loopGraph(bindings, options)` returns plain version-1 data for a new layer
instead of mounting a player. A binding is a `track:name` or arithmetic over
`t` (seconds), `beat` and `bar` (four beats), with parentheses, `+ - * / %`
and `sin`, `cos`, `abs`, `floor`, `sqrt`. Default timing is 120 BPM and four
rows per beat. Keys are sorted by row; the left key selects `step` (default),
`linear`, `smooth` or `ramp` (`expm1(x)/expm1(1)`). Values clamp at either
end and empty tracks return zero.

This helper does not serialize a slide's `tick` function or implicitly
replace deck playback. Browsers require a served origin for this module and
its worker. Direct `file:` playback cannot start it.

### Managed slide workers

Put one sync or async function in a reviewed file under the deck's own `workers/` directory,
e.g. `workers/total.js`:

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

Use `CracktroDeck.lazyEngine(id, options)` in `build` for an optional engine.
Pass a literal `"graph"`, `"kinetic"`, `"repotown"` or `"uas"` so the scaffold
can include its dependencies. The runtime loads only fixed scripts beside
`runtime.js`, in dependency order, sharing requests across slides; it accepts no
script URL or source.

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
