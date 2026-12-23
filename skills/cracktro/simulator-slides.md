# Using a simulator from a slide

Load to attach simulators to a slide, read their state, compare them on one clock, explain a live
number, or build a slider.

To let machinery idle or vibrate, feed normalized **accepted snapshots** into
[ambient weights](ambient.md#bind-without-feedback). Keep the model, measured
positions and numeric readouts independent of decorative poses.

## Consuming a simulator from a slide

Wrap the slide with `CracktroSim.attach`: simulators are created on enter and closed on leave; the
slide's own `enter`/`leave` still run. Example: copy `sim/work-queue.js` to
`<deck>/sim/work-queue.js`, scaffold with `--with sim`, register in `<deck>/deck/queue.js`:

```js
(() => {
  const model = new URL("../sim/work-queue.js", document.currentScript.src).href;
  window.CracktroDeck.slide({
    id: "queue",
    build({ h }) {
      const queued = h("b", {}, "0");
      const el = h("section", { class: "slide" }, h("p", {}, "Queued ", queued));
      return CracktroSim.attach({ group: "dark", el }, {
        sims: { q: { model, seed: 7, config: { arrivalRate: 1.2 } } },
        ready({ q }) {
          if (q.status === "FAILED") { queued.textContent = "unavailable"; return; }
          q.bind(queued, "queued");
          q.bind(el, "queued", { style: "--load", format: n => n / 20 });
        },
      });
    },
  });
})();
```

- Wire controls in `ready`; draw in `onFrame`. After async UI setup, check
  `slide.sims.sims?.q === q` before updating a visit.
- Close panel/slider listeners in `leave`; let `attach` close the workers.
- Use `CracktroSim.create(options)` only for non-slide hosts (e.g. Node tests) and `close()` it
  yourself.
- Bindings are renderer-neutral plain objects (DOM, SVG, Canvas, WebGL). Keep animation in CSS or
  slide mechanics; the simulator only supplies numbers.

| Handle member | Purpose |
|---|---|
| `ready` | Promise of the InitializeResponse (capabilities, methods, seed) |
| `status`, `runId`, `instanceId`, `position` | Current lifecycle status and logical position |
| `start`, `pause`, `resume`, `reset`, `step(n)`, `seek`, `setSpeed`, `cancel`, `dispose` | Standard RPCs; each takes optional `{timeout, signal}` |
| `commands.Name(req, opts)` | Domain RPCs, typed by the model's descriptor |
| `call(method, req, opts)` | Any RPC by name |
| `latest()` | Most recent snapshot |
| `subscribe(fn)` | Every delivered snapshot (after backpressure) |
| `onFrame(fn)` | At most one call per animation frame, with the newest snapshot |
| `bind(el, path or fn, {attr, style, prop, format})` | Writes a state field into the DOM on each frame |
| `inputs` | The model's input descriptors (after `ready`) |
| `input(values, opts)` | Sends the `Input` RPC; while one is in flight, later values coalesce (latest wins); triggers are never coalesced |
| `control(el, name, {value, format})` | Wires an existing `<input type=range>`, checkbox, `<select>` or `<button>` to an input; reflects `snapshot.inputs` back; returns an unwire function |
| `slider(name, {className, format, hint, ticks})` | Builds an accessible native range control from a declared `RANGE` input; returns `{el, input, output, ticks, close}` |
| `widget(names?)` | Builds a labelled `.cr-sim-inputs` panel of controls for the declared inputs |
| `knob(name, opts)`, `band([low, high], opts)`, `panel(layout?, opts)` | Hardware-style controls from `knobs.js` (after `await CracktroSim.knobs()`); see [Knob control kit](simulator-knobs.md#knob-control-kit) |
| `inspect()`, `stats()` | Worker-side and client-side diagnostics |
| `close({timeout})` | Cooperative dispose, then terminate after the deadline |

`create` options: `name`, `slide`, `model` (same-origin `.js` URL) or `worker` (a factory),
`config`, `seed`, `timeout` (default deadline per call), `initTimeout`, `closeTimeout`,
`delivery`, `record`, `recordLimit`, `onError`.

### Image-backed simulation

Use [Dispatch](images/examples/deck/dispatch.js) as a small, deterministic
example. Load `runtime.js`, `sim.js` and the deck's `images.js` before the
slide. Keep `pipeline.js` beside `sim.js` for the worker (`--with pipeline`);
**do not** add a page script tag for the model.

- **Static layer:** mount `CracktroDeck.image("depot", …)` once in a positioned
  frame. Keep the local image, alt text and disclosure intact. Use the same
  aspect ratio as the source here. Register the belt endpoints in frame
  coordinates and recheck alignment if you change the asset, crop or fit.
- **Live layer:** use native marks above the belt. Render only from the
  current worker snapshot, never from the button state or a sequence of
  generated frames. Keep controls, labels and counts in the DOM. Give the
  control a keyboard path and report the result in text; a reader who cannot
  see the setting should still be able to compare runs.
- **Matched runs:** `attach` with `autostart: false`. Reset, `SetWorkers`
  on Sort, `Inject` nine parcels, then `seek({ time: 6 })`. Each stage takes
  two seconds per parcel; Load has one worker. A seek response may precede
  its snapshot. Paint in `onFrame` at the requested logical time, not after a
  wall-clock delay. Disable the control while pending and clear stale results
  on failure. Do not substitute a canned outcome for an unavailable worker.

Check the intervention and its reversal. With one sorter, five wait to sort,
none wait to load and two ship. With three sorters, none wait to sort, six
wait to load and two ship. The remaining parcels are busy. Those are **test
expectations**, not numbers to hardcode into the view. The [living metaphor](metaphors.md#use-an-image-as-the-setting-not-the-model)
comes from running the rules, not from animating the background.

### Synchronized groups

`attach(slide, { sims, sync: true, ready })` compares fixed-step models at the same logical
instant.

- Each member declares `dt = 1 / rate` for a positive integer rate (default 1 Hz). The group ticks
  at the GCD of the rates: two 100 Hz traffic workers pair every step; a 100 Hz PDE and a 60 Hz
  physics worker pair at 20 Hz (5 and 3 steps per tick), solvers unchanged.
- `ready(sims, slide, clock)` runs after all initial snapshots; the clock is also
  `slide.sims.clock`. Autostarts unless `autostart: false`.

```js
await clock.pause();           // finish the in-flight checkpoint, if any
await clock.seek(clock.hz);    // one logical second from the start
await clock.step();            // one more common checkpoint
clock.start();                 // resume from there
```

- `clock.position` = `{ step, time }` (group ticks, logical seconds). `seek(step)` and
  `step(count = 1)` take integer ticks, not seconds. Await each move before the next.
- Rewinding requires backward seek on every member. Members never play independently: use the
  group clock, not member playback, speed or reset. Model commands stay per worker.
- `clock.onFrame((snapshots, position) => ...)` returns an unsubscribe; delivers the newest complete
  set keyed by simulator name, at most once per frame. Member `onFrame` and `bind` use the same set;
  `latest()` and `subscribe` expose individual deliveries and may run ahead.
- One move at a time: slow workers slow the group (no backlog). A move resolves when all snapshots
  match, before the next paint.
- Closing a member closes the group. Incompatible model, worker failure, unreachable checkpoint or
  missing snapshot stops the group, closes its workers and reports to `onError`. Snapshot deadline =
  longest member RPC timeout (default 5 s). Re-entering creates a fresh group.

### Showing the math behind a live number

Give each derived metric a "Show the math" button with `CracktroDeck.explain` (opens Show evidence
with native MathML, no library).

- Order `steps` result-first: answer and meaning → variables and assumptions → general formula →
  substitution → interpretation and limitations. A step has `text` and optional `math`; `steps`
  may be a function (runs when the panel opens, so it can read `latest()`).
- Prefer descriptive variable names over Greek; explain each variable, its units and the practical
  meaning. Wrap variable names in single backticks (rendered as inline code; no other Markdown).
- Legacy `math` + `text` renders all formulas above one paragraph; use `steps` to interleave.

```js
const waitMath = CracktroDeck.explain({
  title: "Utilization",
  steps: () => {
    const agentCount = q.latest()?.state.agents ?? 1;
    const arrivalRate = 3, serviceRate = 1.25;
    const utilization = arrivalRate / (agentCount * serviceRate);
    return [
      { text: `Result: utilization is ${utilization.toFixed(2)}; ${utilization < 1 ? "capacity can catch up." : "the backlog grows."}`, math: `utilization = ${utilization.toFixed(2)}` },
      { text: "`arrivalRate` is issues per hour; `serviceRate` is issues per hour per agent; `agentCount` is the number of agents." },
      { text: "Compare arrivals with the agents' combined capacity.", math: "utilization = arrivalRate/(agentCount * serviceRate)" },
      { text: "Substitute the live agent count and rates.", math: `utilization = ${arrivalRate}/(${agentCount} * ${serviceRate}) = ${utilization.toFixed(2)}` },
      { text: "Below 1, capacity can catch up; at or above 1, the backlog grows.", math: `utilization ${utilization < 1 ? "<" : ">="} 1` },
    ];
  },
});
```

- Math subset: `a/b`, `x_i`/`x^2`, `sqrt(...)`, `sum_(i=1)^n`, `prod`, Greek aliases, `*` (⋅),
  `xx`, `<=`, `>=`, `!=`, `~~`, `->`, `=>`, `oo`, `"quoted text"`; malformed input throws.
- `CracktroDeck.math(src, {display})` returns the bare `<math>` element; `aw` node tooltips accept
  `math` beside `text`.
- For authored simulator formulas, prove the model's `step` rule and each threshold or formula
  shown, per [simulation/SKILL.md](simulation/SKILL.md) and [lean.md](lean.md). Lean is not a
  runtime dependency.

### Slider-first experiment

Reference: the `sim-capacity` slide in `sim/example.js`. A labelled native slider sits above a
comparison derived from generated data (label it `SYNTHETIC`), with a large value, filled track,
numbered stops, keyboard hint, and summary and meters from the same snapshot.

- The model declares bounds, step and default. `slider()` creates the range input and syncs the
  readout and ticks, reusing `control()` for edits, reflection and keyboard-navigation protection.
- Unstyled classes: `.cr-sim-slider`, `.cr-sim-slider-label`, `.cr-sim-slider-input`,
  `.cr-sim-slider-value`, `.cr-sim-slider-hint`, `.cr-sim-slider-ticks`, `.cr-sim-slider-tick`.
- Every stop is shown for ≤ 20 steps, only endpoints above; `ticks: false` omits them. Options
  `className`, `format`, `hint`; call `close()` if removing it before the simulator closes.
- Disable the slider while the worker loads; fresh worker on entry, unwire and close on exit,
  ignore stale async callbacks. On init or worker failure hide results and explain how to retry
  (including restarting a local preview server).
- Adapt labels, ticks, visualization and summary to the model's declared inputs and assumptions.

## Lifecycle guarantees

- Initialized on slide enter; playback starts unless `autostart: false` (then drive with inputs,
  commands, `step` or `start`).
- On leave: `Dispose`, wait ≤ `closeTimeout`, terminate each worker.
- Snapshots and responses with an old `runId` (before a Reset or a previous visit) are discarded
  and counted as `stale`.
- Leaving during Initialize cancels it; re-entering creates a new instance.
- Errors stay local to the simulator or its synchronized group; the deck keeps running.
