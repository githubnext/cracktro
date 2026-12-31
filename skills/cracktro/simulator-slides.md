---
keywords: simulator slides, graph.sim, CracktroSim.attach, lifecycle, snapshots, onFrame, keydown stopPropagation, Show the math, CracktroDeck.explain
---

# Using a simulator from a slide

For idle motion, feed normalized **accepted snapshots** into
[ambient weights](ambient.md#bind-without-feedback). Keep the model, measured
positions and numeric readouts independent of decorative poses.

## Consuming a simulator from a slide

Put attach options in `graph.sim` to share observed fields with [graph signals](animation-graph.md#choose-the-source).
The runtime calls `CracktroSim.attach` for you. Simulators are created on
enter and closed on leave; the slide's own
`enter`/`leave` still run. Example: copy `sim/work-queue.js` to
`<deck>/sim/work-queue.js`, scaffold with `--with sim`, register in `<deck>/deck/queue.js`:

```js
(() => {
  const model = new URL("../sim/work-queue.js", import.meta.url).href;
  window.CracktroDeck.slide({
    id: "queue",
    build({ h }) {
      const queued = h("b", {}, "–");
      const el = h("section", { class: "slide" }, h("p", {}, "Queued ", queued));
      return { group: "dark", el, graph: {
        signals: { load: { from: "q.queued", input: [0, 20] } },
        sim: {
          sims: { q: { model, seed: 7, config: { arrivalRate: 1.2 } } },
          ready({ q }) {
            if (q.status === "FAILED") { queued.textContent = "unavailable"; return; }
            q.bind(queued, "queued");
          },
        },
      }, enter() { queued.textContent = "–"; } };
    },
  });
})();
```

- `--load` is clamped to 0–1. Keep the exact count in the model binding,
  not the graph's float slot. Never write to `--load` from a second binding.
- Wire controls in `ready`; draw in `onFrame`. After async UI setup, check
  `slide.sims.sims?.q === q` before updating a visit.
- Close panel/slider listeners in `leave`; let `attach` close the workers.
- Never attach an unconditional `keydown` `e.stopPropagation()` to slide buttons, sliders or cards
  (`deck/keydown-stop-propagation`): filter to only the unmodified keys the control handles
  (`!e.altKey && !e.metaKey && !e.ctrlKey`) so `ArrowRight` and `ArrowLeft` still step from buttons
  and selects and `Alt/Cmd+ArrowLeft/Right` still change slides from focused sliders and selects
  (use `stepNav: true` only when a focused widget intentionally owns horizontal arrows).
- Use `CracktroSim.create(options)` only for non-slide hosts (e.g. Node tests) and `close()` it
  yourself.
- Bindings are renderer-neutral plain objects (DOM, SVG, Canvas, WebGL). Keep animation in CSS or
  slide mechanics; the simulator only supplies numbers.

### Announce user-triggered simulation results

A control can change the current result without consuming a presenter step. It needs its own
meaningful completion announcement instead of relying on step descriptions. Add a persistent
`role="status"` region with a polite live setting near the control, then replace its text only
when the summary changes:

```js
const status = h("p", { role: "status", "aria-live": "polite", "aria-atomic": "true" });
queue.onFrame(snapshot => {
  if (slide.sims.sims?.queue !== queue || snapshot.error) return;
  const summary = snapshot.state.ready ? "Run complete: ready." : "Run complete: retry needed.";
  if (status.textContent !== summary) status.textContent = summary;
});
```

- Announce completion or failure, not each frame or every intermediate numeric update.
- Disable pending controls, clear stale results, and show a retry when a run fails. Ignore
  callbacks for old visits or run IDs; in-flight inputs coalesce to the latest requested value.
- Keep the most recent completed run's result authoritative. Do not let a superseded response
  overwrite it. A loading or failure state should not erase the current control's label or values.
- Review this with normal and reduced motion (`prefers-reduced-motion` or `?motion=off`), keyboard
  and pointer controls, and the same control action repeated quickly.
- Link the browser/manual review to [Accessibility review](a11y.md#review-beyond-the-scan).
  DOM inspection can prove the status region and text; it cannot prove assistive-technology
  compatibility, so the checklist is not a conformance claim.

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

For [Dispatch](images/examples/deck/dispatch.js), load `runtime.js`, `sim.js` and the deck's `images.js` before the
slide. Keep `pipeline.js` beside `sim.js` for the worker (`--with pipeline`);
**do not** add a page script tag for the model.

- **Static layer:** mount `CracktroDeck.image("depot", …)` once in positioned frame.
  Preserve local asset, alt text, disclosure and source aspect ratio. Register belt
  endpoints in frame coordinates. Asset/crop/fit changed → recheck alignment.
- **Live layer:** draw native marks above the belt from the current worker
  snapshot only, never button state or generated frames. Keep keyboard controls,
  labels, counts and a text comparison of runs in the DOM.
- **Matched runs:** `attach` with `autostart: false`. Reset → `SetWorkers`
  on Sort → `Inject` nine parcels → `seek({ time: 6 })`. Two seconds/parcel/stage;
  one Load worker. Paint matching `onFrame` only, never seek response or timer.
  Pending → disable control. Failure → clear stale results. Never fake outcomes.

Test both directions. Expected waiting to sort / waiting to load / shipped:
one sorter → 5 / 0 / 2; three sorters → 0 / 6 / 2. Remaining parcels are busy.
Run the [living metaphor](metaphors.md#use-an-image-as-the-setting-not-the-model);
never hardcode these counts.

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
- Rewind requires backward seek on all workers. Use group clock only; no member
  playback, speed or reset. Send model commands per worker.
- `clock.onFrame((snapshots, position) => ...)` returns an unsubscribe; delivers the newest complete
  set keyed by simulator name, at most once per frame. Member `onFrame` and `bind` use the same set;
  `latest()` and `subscribe` expose individual deliveries and may run ahead.
- Serialize moves; resolve on matching snapshots before paint. Slowest worker sets pace.
- Close member → close group. Incompatible model, failed worker, unreachable checkpoint
  or missing snapshot → stop group, close workers, notify `onError`.
  Deadline = longest RPC timeout (default 5 s). Re-enter → fresh group.

### Showing the math behind a live number

Give each derived metric a "Show the math" button with `CracktroDeck.explain` (opens Show evidence
with native MathML, no library).

- Order `steps` result-first: answer and meaning → variables and assumptions → general formula →
  substitution → interpretation and limitations. A step has `text` and optional `math`; `steps`
  may be a function (runs when the panel opens, so it can read `latest()`).
- Prefer descriptive variable names over Greek; explain each variable, its units and the practical
  meaning. Wrap variable names in single backticks (rendered as inline code; no other Markdown).
- Legacy `math` + `text` renders all formulas above one paragraph; use `steps` to interleave.
- The returned button is a dim icon (accessible name and tooltip "Show the math: <title>"); the engine
  rewrites its classes to `cr-evb cr-evb-math`. For a visible label, add a slide-prefixed class and
  text, then style that class as an opaque chip:
  `b.classList.add("s-<id>-math"); b.append(h("span", {}, "Show the math"));` with
  `.slide .s-<id>-math { display: inline-flex; gap: 8px; width: auto; height: auto; padding: 6px 14px;
  opacity: 1; color: var(--ui-accent); background: var(--surface); border: 1px solid currentColor;
  border-radius: 8px; } .slide .s-<id>-math svg { width: 16px; height: 16px; flex: none; }`.
  Without the icon size, `width: auto` lets the button's SVG grow to the slide width.
  The panel itself is dark, skin-independent chrome.
- Localized decks: give each title and step text a resource value; the panel translates them
  and leaves formulas as authored ([localization.md](localization.md#evidence-and-math-panels)).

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
- Entry → fresh worker; disable slider until loaded. Exit → unwire and close.
  Ignore stale callbacks. Init/worker failure → hide results, explain retry and local preview restart.
- Adapt labels, ticks, visualization and summary to the model's declared inputs and assumptions.

## Lifecycle guarantees

- Initialized on slide enter; playback starts unless `autostart: false` (then drive with inputs,
  commands, `step` or `start`).
- On leave: `Dispose`, wait ≤ `closeTimeout`, terminate each worker.
- Snapshots and responses with an old `runId` (before a Reset or a previous visit) are discarded
  and counted as `stale`.
- Leaving during Initialize cancels it; re-entering creates a new instance.
- Errors stay local to the simulator or its synchronized group; the deck keeps running.
