---
keywords: animation graph, signals, synchronized motion, cues, operators, StepRise, particle effects, frameAnimations, --lint-animations, inspectGraph
---

# Build a slide animation graph

Draw and label the relationship as a **still** in HTML or SVG. Choose
lead and response using [John Lasseter's staging and secondary
action][staging]: in the [radar slide](starter/deck/feature-animation-graph.js)
the arm leads and the bearings stay fixed. Nest the echo inside the rotating
arm to share its angle.

Declare **one `graph` per slide**, beside `id` in `CracktroDeck.slide` or
on the object returned by `build`. Use `build` when a renderer needs a host
element. Name each change once, then share it across marks, sound and
controls. Keep navigation, step handlers, `tick` and `still` on the slide.
Each ordinary visit starts a fresh clock. See [lifecycle](mechanics-lifecycle.md#worker-graph-loop)
and [migrating existing decks to v2](animation-graph-v2.md).

## Choose the smallest clock

Run `node <skill-dir>/build/cli.mjs --lint-animations` from the deck root
to add animation checks to ordinary `--lint`. The
`deck/animation-clock` warning flags CSS animations and transitions, browser
animation and timer calls, direct clock reads and `tick` hooks that don't
draw from the applied frame. It checks for a second clock even on slides
with a graph. Use `--strict` to fail on warnings. This is a static heuristic:
review non-animation timers separately and check indirect helper calls by hand.

For a deck with existing keyframes, set `frameAnimations: true` in
`CracktroDeck.create`. End each animation shorthand with `paused` (for example,
`animation: draw 600ms ease-out both paused`). The engine seeks paused
effects to the applied frame, including effects first shown on a later step.
For changes made synchronously by `onNext` or `onPrev`, write
`--cr-tween: transform .5s ease, opacity .3s` on the changing element
instead of `transition`. The engine captures the before and after styles
and samples the resulting effects without letting transitions play freely.
Use ordinary styles for the final state and keep reduced-motion resets.
Serve graph slides over HTTP(S).

- **One entrance:** `graph: 600` drives `--progress` from 0 to 1 in 600 ms,
  then holds. Zero finishes immediately. Try `opacity: var(--progress, 1)`.
- **Several entrances:** `graph: { signals: { line: 400, label:
  { delay: 400, duration: 200, bezier: [.2, .9, .2, 1] } } }` finishes
  `--line` just as `--label` starts. A zero-duration cue jumps at its delay.
  With finite cues the narrative holds at the last cue end, even for
  expressions. Don't combine them with `cycleMs` or reuse their track names.
  Following [W3C CSS Easing][easing], x is elapsed progress and y is output
  progress. Cracktro samples the curve into linear keys. Don't add a CSS
  transition on top: it would lag the sampled value.
- **Continuous motion:** `graph: { signals: { angle: "t * 90" },
  cycleMs: 4000, stillMs: 500 }` needs no authored keys. `cycleMs` sets a
  playback budget with `animationLoops`; it does **not** rewind time.
- **Presenter controls onset:** use `StepRise` below. For keyed motion or
  generated children, put `tracks` and `operators` directly on the graph.
  The graph version defaults to 2; track documents are still version 1.
- **Decorative movement during a hold:** give an illustrated object a stable
  `id` and `ambient: "breathe"`. The [ambient layer](ambient.md) shares the
  graph worker and advances without extending the score or its loop budget.
- **Music:** bind a [soundtrack](soundtrack.md) to the same host values or
  poses. A row or beat accent follows applied narrative time, not the ongoing
  musical grid. Never emit notes from `tick` or a worker.

## Share a signal across outputs

```js
// In build(), with a positioned belt and an HTML readout named count inside el:
return { el, group: "dark", graph: {
  signals: { load: 900 },
  render(frame) { count.textContent = `${Math.round(100 * frame.values["--load"])}%`; },
  shader: { host: belt, shader: "flow", bind: { intensity: "--load" } },
  scene3D: { objects: [
    { id: "gate", bind: { "position.y": "--load" }, ambient: "pulse" },
  ] },
} };
```

Declare `load` without `--`. Use `--load` in CSS (`var(--load, 1)`),
`frame.values["--load"]`, GPU bindings, ambient weights and score sources.
Inside worker operator `bind` or `context`, use `"signal:load"`. Start
names with a letter or `_`, followed by letters, digits, `_` or `-`.
Don't poll CSS or feed presentation values back to a model.

### Choose the source

| Inside `graph` | Meaning |
|---|---|
| `signals: { wave: ".5 + .4 * sin(t)" }, cycleMs: 6283, stillMs: 1571` | Safe expression, `t` in seconds. |
| `sim: { sims: { q: CracktroSim.pipeline(config) } }, signals: { load: { from: "q.stages.0.queued", input: [0, 5] } }` | A finite field of `q`'s accepted `snapshot.state`, clamped and normalized to 0–1. Omit `input` for the raw scalar. Keep exact data in the model. |
| `inputs: () => ({ "--dial": value }), signals: { knob: { source: "input", key: "--dial" } }` | Read the same value that paints a slider. Keep the reader pure; handle events on the slide. |
| `inputs: ({ t, reduced, capture }) => ...` | Read a precomputed trace at the **current** graph sample, not the last rendered frame. `t` is slide-local seconds after seek, hold and still selection; capture also sets `reduced`. See [dynamics playback](dynamics.md#one-clock). |
| `signals: { load: { from: "q.stages.0.queued", input: [0, 5] }, speed: { op: "mul", args: ["load", 2] } }` | Derive `--speed` from `--load` in the same sample, with `q` configured in `sim`. |

### Choose the outputs

- **[Sketch](sketch.md):** `sketch: { host: svg, shapes, annotations }` takes
  a dedicated SVG, or supply an array of outputs with distinct hosts.
  Bind `progress: "--draw"` to a cue, a `StepRise` track or an observed
  fraction. Annotations can follow a mark by ID. Keep plot coordinates
  exact; use `morph` to settle a conjecture onto the measured series.
- **[Ambient](ambient.md):** `ambient: "hover"` sets the default for 3D
  objects and `h`/`s` elements marked `{ id: uid("bot"), ambient: true }`.
  Override a part with `ambient: { type: "vibrate", bind: { weight: "--load" } }`.
  Holds keep breathing; Q and export neutralize poses. Never move a measured mark.
- **[Shaders](shaders.md) and [3D](cracktro3d.md):** use `shader: "flow"` or
  an effect object; `scene3D` takes a native scene or a
  [CAD model](cracktrocad.md), `{ cad }`. Both default to the
  slide, so use distinct `host` elements when combining them. For a moving
  field without other timing set `cycleMs: 4000`. Retain labels, controls
  and fallback art outside the canvases. [Art direction](art-direction.md)
  supplies a graph and adapter options: use `directed.bind` instead of
  declaring a second graph.
- **[Sound](soundtrack.md):** keep the running deck tune. Add e.g.
  `soundtrack: { motor: { instrument: "drone", notes: [45],
  bind: { gain: { source: "--load", range: [0, .025] } } } }` locally.
  Omit for no local layers; `false` silences the whole score on that slide.
  Keep the score available on the ordinary URL, starting on the first
  interaction unless the viewer has muted it. See [playback](soundtrack.md#playback)
  for band music, skin, voice, capture and presenter rules.
- **[Simulation](simulator.md):** `sim` takes the existing
  [attach options](simulator-slides.md), including `ready`, `autostart`
  and `sync`. Use reviewed model files only. Until all observed fields have
  a frame, show a pending state, not zero. Invalid fields fail the sample.
  Simulation-only signals keep updating at narrative time zero, even with
  motion off. Returning from a tour detour preserves the slide's steps but
  starts fresh simulation workers; wire controls in `ready`, not `enter`.
  For comparisons use `sync: true` with compatible models.

Put reviewed `snapshot(frame)`, `adapt`, `update` and native passes under
`scene3D.options` or `shader.options`; they never cross the worker boundary.
Use `render(frame)` for Canvas or other custom drawing, once per applied
revision. The slide's `tick` runs next, before native views read their
snapshots. A held frame can therefore repaint a changed control or timeline.
For capture, `still` sets the final pose before the views' final redraw.
Never install an adapter twice. A seek acknowledgement isn't a snapshot: for a specific
export instant, finish the intervention and wait for its matching model
frame via `remaining()` **before** the final graph sample.

**Run [One gate](experience/examples/deck.js)** from the repository root:
`node skills/cracktro/serve.mjs --dir skills/cracktro/experience/examples --serve skills/cracktro`.
Start at `#arrival` for one entrance, then `#capacity` for a slider and
derived counts. At `#gate` send six parcels: one packs, five wait. The
shader, gantry, HTML and motor share the load. Advance to `#hold` and
revisit to reset the queue without restarting the tune.

### Compute and reuse a relationship

```js
graph: {
  subgraphs: {
    fade: { params: ["level", "max"], signals: {
      ratio: { op: "normalize", args: ["level", 0, "max"] },
      amount: { op: "smooth", args: ["ratio"] },
    }, output: "amount" },
  },
  signals: {
    load: { recording: [{ ms: 0, value: 2 }, { ms: 1000, value: 8 }] },
    light: { op: "fade", args: ["load", 4] },
    sound: { op: "fade", args: ["load", 8] },
  },
  stillMs: 1000,
}
```

Signal names omit `--`. In `args`, strings reference signals and numbers
are constants; at the top level a number is a cue duration, so use `"42"`
for a constant expression. Each subgraph call has local names. The compiler
orders dependencies, rejects missing ports, cycles and recursion and limits
expansion to 4096 signals. There is no implicit previous-frame state.
Recordings hold each finite value until the next strictly increasing,
nonnegative millisecond timestamp. Use a track for interpolation.

| Numeric operator | Ports in order |
| --- | --- |
| `add`, `sub`, `mul`, `div`, `min`, `max` | two numbers; a nonfinite result fails the sample |
| `normalize`, `map` | value, low, high (increasing); clamp to 0–1, then for `map` supply output low and high |
| `mix`, `smooth` | two endpoints and a clamped weight for `mix`; one clamped progress value for `smooth` |
| `select` | condition, nonzero result, zero result; both inputs must be valid |
| `noise` | time and fixed seed for repeatable smooth motion |

### Time, observations and replay

Use `{ source: "..." }` for a clock or event value. Durations and seeks are
milliseconds; sampled clocks are seconds.

| Source | Advancement |
| --- | --- |
| `deck` | Runtime clock across visits, excluding suspended deck time. |
| `narrative` | `frame.t`, local to this visit. Holds at a cue or step endpoint. |
| `step`, `stepTime`, `direction` | Completed presenter steps, elapsed narrative clock since the latest retained onset, and entry or last step direction. Back drops later onsets. |
| `ambient` | Visit elapsed time independent of narrative pause and hold. Neutral during reduced motion and capture. |
| `input` | A finite number from `inputs()` named by `key`, e.g. `"--dial"`. |
| `audio`, `playing` | AudioContext seconds and running/unmuted flag (0 or 1); zero without an active audio clock. Never use these to advance a simulation. |

Use `{ from: "q.$time" }` for a model's logical time. Live workers publish
independently. At dispatch the scheduler samples controls and the latest
accepted fields from this visit's simulator group. It waits for all watched
fields, coalesces intermediate updates and increments `observationRevision`
when those values change. Identical observations don't restart a hold.
Use synchronized simulation groups for a shared intervention boundary.

The deck tick requests at most one ordinary sample at a time. Only a matching
reply becomes a frozen frame, identified by `(visit, revision)`; `values`
is `nodes[0]`. A capture requests its own acknowledged revision. It uses
`stillMs` or the completed step pose, neutral motion and fixed deck/audio
inputs. Seeking replays tracks and seeded operators, **not** live controls,
network arrivals, simulator history or audio. Record those inputs for
reproducible video and PDF. Leaving cancels pending work and releases
workers and surfaces. A detour restores the parked step history.

On an active graph use `const deck = CracktroDeck.deck()` then
`deck.controlGraph("pause")`, `deck.controlGraph("seek", 0)` and
`deck.controlGraph("resume")` to replay. The next applied revision
acknowledges a control; ambient and input activity don't block settlement.
`deck.inspectGraph()`, diagnostic snapshots and WebMCP state expose graph
structure, dependencies, values, domains, pending observations, failures
and latest worker and renderer costs in microseconds (not GPU fence times).
Check the slide ID and failing signal or operator path before changing timing.

## Score one action, then connect the parts

Borrow [GNU Rocket's track editing convention][rocket]: one column per
quantity, one row per instant. Mark the important poses before choosing how
to get between them. This reduced radar score widens the beam as the arm
reaches the first bearing, then narrows it. Return `graph` with `el`:

```js
const graph = {
  signals: { phase: "beat", angle: { op: "mul", args: ["phase", 45] } },
  operators: {
    scan: {
      op: "Host", params: { host: true },
      context: { "--width": "track:beam" },
    },
  },
  tracks: {
    version: 1, bpm: 120, rowsPerBeat: 4,
    tracks: {
      beam: [
        { row: 0, value: 36, interp: "smooth" },
        { row: 4, value: 72, interp: "linear" },
        { row: 32, value: 36 },
      ],
    },
  },
  cycleMs: 4000, stillMs: 500,
};
```

`host: true` puts the numbers on the existing slide element. In the slide's
scoped CSS, supply units and defaults matching the still:

```css
.arm {
  transform: rotate(calc(var(--angle, 45) * 1deg));
  background: conic-gradient(transparent calc(360deg - var(--width, 72) * 1deg), #5fed83);
}
```

At 120 BPM, 500 ms is beat 1, row 4: expect 45 degrees and width 72.
At 4 seconds the arm has turned 360 degrees. It can keep turning, but the
beam holds 36. Use unique rows; the **left** key chooses `step` (default),
`linear`, `smooth` or `ramp` until the next key. This is not a Rocket player:
even `ramp` differs ([Rocket's quadratic][rocket-code] versus
[Cracktro's normalized exponential](engine/worker/tracks.js)).

**Worker vocabulary.** In `context`, prefix animated values with `signal:`,
`track:` or `expr:`; plain strings are static. The [expression parser](engine/worker/expression.js)
accepts at most 512 characters: decimal numbers, `t` (slide seconds), `beat`,
`bar` (beat divided by four), parentheses, unary minus, `+ - * / %`, and
one-argument `sin`, `cos`, `abs`, `floor`, `sqrt`. Keep results finite.
No `row`, `Math.*`, other variables, track names inside expressions, or
JavaScript callbacks. Combine named signals with a derived signal instead.
Worker documents are data; never load code from them.

**Optional drawing.** For canvas, use `render(frame)` on the graph for
each new sample or keep `tick(t, frame)` on the slide for each deck tick
after the first sample. Draw from `frame.values["--angle"]` and `frame.t`
(applied seconds), not `t` (deck milliseconds). The immutable sample can
repeat; redraw from values rather than advancing a counter. Check
`frame.revision` and `frame.observationRevision` when comparing samples;
equal narrative times need not imply equal inputs. Export applies
the sample and calls `tick` before the slide's `still` hook.
[Cracktro3D](cracktro3d.md) reads the same sample: `bind: { "position.x": "--offset" }`.
[Volume predicates](voxels.md#animate-the-view-first) also accept a range,
e.g. `sliceY: { channel: "--reveal-1", from: 1, to: .5 }` for a half section.

## Let the presenter set the pace

Inside `build`, with `el` already containing two rows, return:

```js
let done = 0;
return {
  group: "demo", el,
  steps: () => [done, 2],
  onNext() { if (done === 2) return false; done++; return true; },
  onPrev() { if (!done) return false; done--; return true; },
  graph: {
    operators: { rows: { op: "StepRise", params: { count: 2 } } },
    tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
      reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 300, value: 1 }],
    } },
    stepMs: 300, stillMs: 0,
  },
};
```

Here one row of time is 1 ms. Bind the first item's opacity to
`var(--reveal-1, 1)` and the second to `var(--reveal-2, 1)`. Each advance
starts its own `reveal` sample; back removes that start. Match `count` to
the step total, set `stepMs` to the entire reveal including delay, and
`stillMs` to the initial entrance end. Omit `cycleMs`. Keep any semantic
visibility changes in the [step hooks](mechanics-steps.md), not opacity alone.

For a one-shot effect such as a [voxel blood spill](voxels.md#voxel-particles),
sample the reveal in the scene update. Map the interval between impact and
cleanup to 0–1. Use the same onset to hide the figure, but keep it hidden
after the particles clear. A settled step then skips the burst, and stepping
back restores the figure without a separate particle clock.

For [hybrid 2D/3D](cracktro3d-recipes.md#hybrid-transitions), give each
semantic phase one reveal. Rapid advances can start several ramps together:
the [ridge example](cracktro3d/recipes/deck/planar-spatial-morph.js) sums their
progress and assigns successive unit intervals to tilt, extrusion and projection.
The camera holds during extrusion even when the ramps overlap.

## Coordinate a diagram and generated layers

For analytical geometry, [CracktroViz](visualization-engines.md) binds
`viz: { host, engine: "flow", states, progress: "--split" }` or
`viz: { host, scenes, progress: "--split" }` on this graph. Use distinct
hosts for simultaneous outputs. A Web Worker computes the states once per
visit or update; frames only interpolate and paint the returned geometry.
`CracktroViz.story` supplies presenter steps, a reveal track and the same
export clock without another timer.

For [technical diagrams](technical-diagrams.md#drive-appearance-and-layout-from-the-animation-graph),
use `diagram: {host, scene}` or an array of outputs on this same `graph`.
Bind marks to opacity, emphasis and trace channels; bind the scene to story
progress, a time cursor or interpolation between precomputed layouts.
The worker supplies the sample; the SVG and compiled geometry stay on the host.

Separate **where** from **when**. Use [Microsoft MSAGLJS][msagl] through
[diagram layout](diagram-layout.md) at authoring time. Preview bundled routes,
then bake `--emit js --prefix ct-flow` into `el`. For an edge from `a` to `b`,
use the [emitted selectors](diagram-output.md) with the `line` and `label`
cues above. Keep a visible base stroke and the destination text readable:

```css
.ct-flow-edge[data-from="a"][data-to="b"] { opacity: calc(.35 + .65 * var(--line, 1)); }
.ct-flow-node[data-id="b"] .ct-flow-s { stroke-width: calc(2px + 3px * var(--label, 1)); }
.arrival-caption { opacity: var(--label, 1); }
```

The arrow and head brighten together; the box and an HTML caption respond
on the same sample. Never re-layout on a tick. Change the spec and re-bake
if the route changes.

For generated siblings, think in terms of [Blender's input sockets][nodes],
but use only the installed [operator registry](engine/operators/index.js).
With `Layer` and `PointCloud`, replace the radar's `operators`
with the following fields inside `graph`, retaining its score and timing:

```js
root: "scene",
operators: {
  scene: {
    op: "Layer", params: { host: true }, inputs: { layers: ["sky"] },
    context: { "--width": "track:beam" },
  },
  sky: { op: "Layer", inputs: { layers: ["stars"] } },
  stars: { op: "PointCloud", params: { count: 48, radius: 1 },
    bind: { phase: "signal:phase" } },
},
```

The host shares context with authored SVG and generated descendants.
The nested `Layer` creates a `.ct-layer` wrapper; scope its styling to this
slide. Keep `inputs.layers` acyclic. `params` sets constants; `bind` drives
numeric inputs (`phase`, `radius`, `shape`, `yaw`, `pitch`, `twist`, `spread`).
Keep `count` static (1–512). Style points with their own `--x`, `--y` and
`--depth`. Give the host slide the class `sky-demo` and place the point
origin at the center of the artwork. `radius` is a scale; CSS sets the units:

```css
.sky-demo > .ct-layer { position: absolute; top: 50%; left: 50%; pointer-events: none; }
.sky-demo .ct-point {
  position: absolute; width: 8px; height: 8px; border-radius: 50%; background: currentColor;
  transform: translate(calc(var(--x) * 90px), calc(var(--y) * 90px));
  opacity: calc(.25 + .75 * var(--depth));
}
```

In [The orbital loom](starter/deck/feature-orbital-loom.js), four clouds
read the same `form` and `burst` tracks. A sibling `Host` exposes those
tracks on the parent for the phase marker and node highlights. The root
drives pulses along [MSAGL routes](graph/feature-orbital-loom.json) with
`--flow`: each path uses `pathLength="100"` and a dash offset of
`calc(-100 * var(--flow))`. At 120 BPM, `(beat % 2) / 2` carries a pulse
across every route in one second, regardless of its length.

## Borrow patterns from video games

For graph structure, start with the two inspectable examples below. Game
graphs often produce a character pose. Cracktro produces DOM structure and
numeric CSS properties, so borrow the division of work, not the node types.

- **Choose what belongs in the graph.** The *Half-Life: Alyx* Workshop
  Tools [AnimGraph introduction][alyx] separates game inputs from animation
  decisions. Follow [the first clip to Final Pose][alyx-setup], then trace
  the loom from `ice` through `weave` to `stage`. If a strand is missing,
  check that path in `inputs.layers` before adjusting its CSS. Declaring an
  operator alone does not connect it to `root`.
- **Reuse a graph across variants.** In Epic's [*Lyra* sample game][lyra],
  compare `AnimBP_Mannequin_Base` with `ABP_PistolAnimLayers`. Linked layers
  let weapons specialize a shared graph. For slide variants, keep the same
  host variables and replace a child branch when authoring the graph.
  Cracktro's `Layer` groups children; it does not load Blueprints at runtime.

Two production talks address what happens when motions overlap:

- **Add an accent without restarting the base motion.** Naughty Dog's
  [*Uncharted* and *Uncharted 2* talk][uncharted] covers partial and additive
  animation. In the loom, keep `yaw` advancing while `burst` briefly changes
  `spread`. Sample before, during and after the peak: the strands should
  return to their formation without snapping back to their starting angle.
- **Decide what a transition costs.** The [*Gears of War 4* presentation][gears]
  contrasts evaluating two states during a crossfade with applying a
  correction after the graph. Cracktro does not implement inertialization.
  For a seekable morph, key one cloud's `shape` from 0 to 1 instead of
  crossfading two mounted clouds. Seek straight to the midpoint and compare
  it with playback; the result must not depend on the previous frame.

## Check before shipping

**Target 60 fps; require at least 30 fps during motion.** Budget 16.7 ms
target, 33.3 ms maximum including style, paint and compositing. Run
[performance guard](perf.md) at 1080p on served deck. Loom cycle: two 8 s windows.

```sh
node <skill-dir>/perf/perf.mjs --root <deck-dir> --path /index.html --slides feature-orbital-loom --window 8000 --min-fps 30
node <skill-dir>/perf/graph-fps.mjs 'http://127.0.0.1:4329/#feature-orbital-loom' --flow 16
```

Check busiest morph and longest gap, not just average. First command:
browser frames. Second: continuously changing host channel; <30 changes
in any measured second → fail. Avoid intentional holds. Slow → remove
repeated blur/shadow work, isolate static art from repaint, remeasure.
Never speed score or add second timer.

Dense geometry → try loom's [worker canvas](mechanics-lifecycle.md#worker-graph-loop)
before hundreds of styled elements. Flow/glow → [WebGL shader](shaders.md),
same graph values. Keep HTML/SVG labels. Check still and WebGL-off versions.

1. Serve over HTTP(S). Compare `controller.inspectGraph()` and the host's
   computed variables at entry, a key and the hold. Look at `signals`,
   `dependencies` and `pendingObservations` before changing CSS.
   Check `cracktro:error` and [diagnostics](diagnose.md);
   a failed worker does not switch to legacy. Leave and revisit, step
   forward twice quickly, back up and replay. Check baked arrows with
   `node <skill-dir>/verify/arrows.mjs <deck>`.
2. Enable reduced motion and export a still. Ordinary graphs sample
   `stillMs` (default last cue end or zero). `StepRise` settles the current
   steps for reduced motion and all steps for export. Follow [W3C C39][motion]
   for any independent CSS motion. Verify meaning without movement.
3. If double-click opening is required, use the radar's explicit choice
   `...(window.location.protocol === "file:" ? {} : { graph })`
   in the returned object. Exclude that branch from `graphFor` too.
   Check `file:` separately: no worker, no generated
   children, no graph frame. Supply static markup and CSS defaults; omit or
   adapt frame-dependent `tick` in that branch.

## References and upkeep

These are technique sources, not runtime dependencies or import formats.
When changing a technique, check the linked section against its publisher,
update the citation and example together, and retain any implementation
differences. When changing the API, recheck [graph conversion](engine/animation.js),
the registry and parser, then rerun the sample checks above.

[Vega signals](https://vega.github.io/vega/docs/signals/) show how one value
can drive several marks. Cracktro publishes only sampled numbers, not event
code. [Remotion sequences](https://www.remotion.dev/docs/sequence) share
timing across media; here narrative time can hold while idle poses and the
musical grid continue. [A-Frame mixins](https://aframe.io/docs/1.7.0/core/mixins.html)
inspire reusable declarations, but competing clocks and hosts are errors,
not last-writer wins. [Web Audio guidance](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)
informs explicit activation.

- John Lasseter, [*Principles of Traditional Animation Applied to 3D Computer Animation*][staging], “Staging” and “Secondary Action” (ACM reprint).
- W3C, [*CSS Easing Functions Level 1*][easing], cubic Bézier easing; WAI, [WCAG technique C39][motion].
- Rocket contributors, [“Using the editor”][rocket] and [`sync_get_val`][rocket-code].
- Blender Foundation, [Blender 4.3 Manual, “Node Parts”][nodes], sockets.
- Microsoft, [MSAGLJS][msagl], graph layout and routed geometry.

[staging]: https://dl.acm.org/doi/10.1145/280811.281005
[easing]: https://www.w3.org/TR/css-easing-1/#cubic-bezier-easing-functions
[motion]: https://www.w3.org/WAI/WCAG22/Techniques/css/C39.html
[rocket]: https://github.com/rocket/rocket/blob/main/README.md#using-the-editor
[rocket-code]: https://github.com/rocket/rocket/blob/main/lib/track.c
[nodes]: https://docs.blender.org/manual/en/4.3/interface/controls/nodes/parts.html
[msagl]: https://github.com/microsoft/msagljs/blob/main/README.md
[alyx]: https://developer.valvesoftware.com/wiki/Half-Life:_Alyx_Workshop_Tools/Animgraph/AnimGraph_Introduction
[alyx-setup]: https://developer.valvesoftware.com/wiki/Half-Life:_Alyx_Workshop_Tools/Animgraph/Setting_Up_a_New_AnimGraph
[lyra]: https://dev.epicgames.com/documentation/unreal-engine/animation-in-lyra-sample-game-in-unreal-engine?application_version=5.8
[uncharted]: https://www.gdcvault.com/play/1012300/Animation-and-Player-Control-in
[gears]: https://media.gdcvault.com/gdc2018/presentations/bollo_david_inertialization_high_performance.pdf
