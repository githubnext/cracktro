---
keywords: CracktroDynamics, dynamical systems, phase portrait, counterfactual replay, Web Worker simulation, tipping points, bifurcations, chaotic systems, --with phase, attractors
---

# Explain how a system changes

**What will happen from here, and what could change that outcome?** Draw
the state, show a direction, let the audience choose a start, then change one
rule. Keep a time strip: the same loop can be traversed at different speeds.
Use an ordinary [time plot](data-story-apis.md) if the only question is when.

| Need | Open |
|---|---|
| A mechanism, question and presenter beats | [14 story recipes](dynamics/recipes.md) |
| A reviewed equation, units and parameter ranges | [21 models](dynamics/models.md) |
| A recorded trace, simulator snapshots, uncertainty or chaos diagnostics | [Observations](dynamics/observations.md) |
| Geometry, WebGL2, CPU fallback or a keyed hybrid transition | [Rendering](dynamics/rendering.md) |
| Attribution, algorithms and limits of the evidence | [Annotated bibliography](dynamics/references.md) |
| Complete data types | [phase.d.ts](engine/phase.d.ts) |

## Try the lab

From the source checkout:

```sh
node skills/cracktro/serve.mjs --dir skills/cracktro/dynamics/examples --serve skills/cracktro
```

[Why Systems Behave the Way They Do](dynamics/examples/index.html) is a
standalone source example. Press Right or Left between the twelve chapters;
Tab to a slider, then use arrows, Home or End. Click or focus the first
portrait and use arrow keys to change the start. Try the two sides of the
diagonal at `#futures`, growth 3 at `#tipping` and the camera at `#chaos`.
The models are illustrative, not measured. The final chapters use a synthetic
review queue: four reviews arrive each day, elevated load reduces participation
and only participating reviewers supply capacity. Compare nominal capacity six
with twelve from day 20. Check both backlog **and** participation on day 60.
Ask which assumptions would need evidence before applying this to a real team.

In a consuming deck run `node "$SKILL_DIR/scaffold.mjs" --with phase`, or
reference `CracktroDynamics` in a slide and rerun scaffold. It installs
`sim`, `plot` and the optional `phase` scripts; add `3d` for `scene3D` and
`art-direction` for a palette. No npm runtime dependencies. Do **not** rename
or migrate `CracktroSim.dynamics`: that separate worker models aggregate
stocks, constrained transfers and delayed feedback.

**Simulate in a Web Worker.** Use `await D.compute(job, { signal })` in a
slide's asynchronous refresh, or `D.simulator` for a live CracktroSim
worker. Keep `build`, graph sampling and rendering free of model calls.
The synchronous solvers (`D.run`, `D.branch`, `D.portrait`, etc.) are
reference implementations for tests, offline work and the worker itself.

## Which layer owns what?

| Layer | Reuse and boundary |
|---|---|
| Law | [phase-models.js](engine/phase-models.js): reviewed ODEs and maps. No drawing or slide closures. Keep domain-specific collisions, PDE fluxes, lags and stochastic event clocks in their own [simulators](simulator-catalog.md). |
| Integration | [phase.js](engine/phase.js): common sampling clock, tolerances and checks. [phase-sim.js](engine/phase-sim.js) uses [CracktroSim](simulator-protocol.md) descriptors, command journal, checkpoints, seeking and synchronized scenarios; batch jobs use a fixed [worker](engine/phase-worker.js). |
| Observation | [phase-observations.js](engine/phase-observations.js): published states only. Preserve population sampling design and seed, Monte Carlo uncertainty and support. Project a PDE field to integral/peak, a physics body to position/velocity or a pipeline to queued/busy. Don't retrofit an equation to a trace. |
| Analysis | [phase-analysis.js](engine/phase-analysis.js): finite differences, residuals, returns to specified targets and sampled sweeps. Ensemble input draws use the existing `CracktroSim.prng`, `validateDistribution` and `sample`. |
| Geometry | [phase-render.js](engine/phase-render.js): raw points, contour segments and marker keys become paths via `CracktroPlot.linear`. Preserve run, entity and sample identity, including discontinuities. |
| Rendering | SVG/Canvas for small plots; [Cracktro3D](cracktro3d.md) procedural meshes, instances and a native texture pass for many marks. A decorative [shader](shaders.md) or ambient particle motion is not evidence. |
| Story | [phase-playback.js](engine/phase-playback.js): one [animation graph](animation-graph.md), scenario selection and inspection. The art director chooses emphasis, never the state. |

## Specify the evidence

```js
const D = CracktroDynamics;
const options = { id: "release", initial: [1, 0], parameters: { gamma: .4 },
  steps: 600, dt: .02, method: "adaptive", atol: 1e-9, rtol: 1e-7,
  axes: ["x", "v"], interventions: [{ step: 200, state: [1, 0] }] };
const trace = await D.compute({ op: "run", model: "damped", options });
const crossing = D.crossings(trace, 0, 0, -1);
const fixed = D.equilibria("damped", options);
```

- **Continuous:** `rate(t, x, p)` returns derivatives in state units per
  model-time unit. **Discrete:** `next(t, x, p, random)` returns the next
  state; `dt` is one iteration. Use `stochastic: true` for a random map.
  No stochastic ODE method is implied. The reviewed law is not itself a
  measured observation or a numerical solution.
- For a new law use a reviewed model `.js` file conforming to
  `CracktroPhase.Model`. Supply named `variables` with units, optional
  inclusive domains, parameter defaults/units/domains, `initial`, `dt`,
  `provenance` and `assumptions`. Set `autonomous: false` for time-dependent
  drive. `observables` can declare another named `{ unit, read(t,x,p) }`.
  Use pure functions: no mutation, I/O, private clocks or unseeded randomness.
  Pass the definition to the synchronous reference functions only. Worker
  requests take **built-in IDs and data**, never source text, file paths or
  callbacks. For a custom expensive model use the [simulator authoring
  contract](simulator-authoring.md) and project its published state.
- **Observed:** use `D.observations.fromSnapshots`. Keep each run separate.
  `samples[i]` stores model time `t`, full recorded state `x` and projected
  observables `y`. A 20-dimensional state can select just two or three
  named axes. Keep units and coordinate order visible. For empirical drift
  require repeated runs, label sample support and mask missing cells. Do
  not infer stability, basins, a governing field or a potential from a path.
- `run` includes the start and `steps` further outputs, ending at
  `start + steps * dt`. An intervention replaces state and/or updates
  parameters **at** its output, before the next step. Combine simultaneous
  changes in one event. A `branch` job (see the paired comparison below)
  starts a new suffix at the saved full state and random stream position.
  It inherits the method, sample interval and `trace.controls` (tolerances,
  attempt budget, magnitude limit and step verification) unless overridden.
  Explicitly supply any future interventions relative to this start.
  Align it with the corresponding baseline suffix, not the whole run.

## Numerical choices and failure

`rk4` is the default for smooth flows. Use `euler` to demonstrate discretization
error; it adds energy to an undamped spring. `verifyStep: true` compares a fixed
step to two half steps and rejects a discrepancy above `atol + rtol × scale`.
`adaptive` uses RK4 step doubling, divides the difference by 15 for the
estimated local error and applies Richardson correction. `sample.error` is
the largest accepted pre-correction component estimate **in that output
interval**, not a global error bound. Defaults: `atol=1e-8`, `rtol=1e-6`,
200,000 attempted substeps. Scale variables sensibly. Compare smaller steps
and check conservation when appropriate. This is not a stiff solver.

Reject non-finite states/rates, invalid domains, exhausted budgets, time
underflow and magnitudes above `limit` (default `1e12`). Don't silently clamp
a law or show a failed run as a stable result. Use a smaller interval or
shorter observation window. For chaotic flows check short-horizon convergence
and long-run distributions, not agreement of late individual samples.

`D.derivative`, `jacobian`, `eigen` (orders 1–2) and bracketed `root` are
small reference helpers. `axis` includes endpoints, `grid` is row-major and
`refine` bisects where the midpoint deviates from the chord. A midpoint or
sign-change search can miss narrow features and even-multiplicity roots.
`crossings` interpolates time between ordinary flow samples, but maps and
intervention jumps register at the update. `resample` draws a uniform-time
view; `simplify` drops nearby projected points while keeping event boundaries.
Analyze the original series, not its display approximation.

## Compare outcomes

```js
const bounds = [[0, 1], [0, 1]], parameters = { a: 2, b: 2 };
const abort = new AbortController();
const portrait = await D.compute({ op: "portrait", model: "competition", options: {
  bounds, parameters, size: 13, streamlines: [[.49, .5], [.51, .5]], steps: 500,
} }, { signal: abort.signal });
const basins = await D.compute({ op: "basins", model: "competition", options: {
  bounds, parameters, size: 25, steps: 800, targets: [[1, 0], [0, 1]], tolerance: .02, dwell: 10,
} }, { signal: abort.signal, progress: (p, preview) => { /* show progress, label coarse preview */ } });
```

`portrait` requires a deterministic autonomous planar law. It returns
`glyphs` (unit directions by default plus raw speed), `nullclines` (zero
contours of each component), `equilibria` and streamline `paths`. For
maps use update minus current state; a map doesn't define streamlines.
`D.contours` splits grid cells at the bilinear centre. `D.equilibria`
checks supplied candidates and optionally scans scalar `bounds`; without
candidates a blank planar list means **not located**, not absent.
`stability` checks residuals, then real parts for flows or moduli relative
to one for maps. Near the threshold, outside supported dimensions or with
a large residual it returns `unresolved`. `separatrix` integrates backward
from both sides of a planar saddle along the local stable eigendirection;
vary offset, horizon and integration step before trusting a segment.

`convergence` requires a unique full-state target within Euclidean tolerance
for the entire last `dwell` samples. The time starts at entry into that final
window. `index: -1, time: null` means unresolved, including overlapping targets.
Basin boundaries mark adjacent differing resolved outcomes, not exact curves.
For cycles compare starts on opposite sides, inspect transient decay and
compare repeated oriented returns with `observations.section` and `period`.
A closed path alone need not be attracting. Only use an explicitly justified
`model.potential`; contour height does not follow from speed or density.

```js
const sweep = await D.compute({ op: "sweep", model: "logisticMap", options: {
  parameter: "r", values: D.axis([2.5, 4], 400), steps: 500, keep: 64,
} });
const grid = D.sweepGrid(sweep, { bins: 256, range: [0, 1] });
```

Each column retains the last `keep` responses after transients. `critical`
lists **model-supplied** values, not inferred transitions. Track equilibrium
locations and local classes in each row; index order may change across a
fold. Use `reverse: true, carry: true` for the return trip with memory.
Compare rates of change: apparent hysteresis can be incomplete settling.
This is sampled simulation, **not formal numerical continuation**. Add
`second: {parameter, values}` for a two-dimensional scan. Use `sweepGrid`
with `mode: "response"` for scalar height/color, or `"regime"` with fixed
`targets` and a palette reserving zero for unresolved. Use evenly spaced
axes for a texture. Don't interpret `outside` counts as zero density.

## One clock

For a synchronous `build`, pass the model ID to `D.playback("damped", options)`
to declare the graph signals without solving. In `enter`, start the worker;
call `player.replace([trace])` when it returns. The first replacement enables
rendering. For a [Cracktro3D scene](dynamics/rendering.md#graph-owned-webgl2),
share the same worker result between the graph, scene and flat fallback.
If the traces are already available, pass them directly:

```js
const player = D.playback([trace], { duration: 8000, render({ trace, sample, index }) {
  D.render.svg(plot, [trace], { bounds: [[-2, 2], [-2, 2]], sampleIndex: index });
  readout.textContent = `Position ${sample.x[0].toFixed(2)} m at ${sample.t.toFixed(2)} s`;
} });
// Return player.graph as the slide's graph. Call controls only while mounted.
```

Use `pause()`, `seek(fraction)`, `play()`, `reset()` and `set({selected,
history,camera,field,analysis})`. `replace(traces)` commits an aligned set
with the same schema. Use `D.interpolate(from,to,fraction)` for control
values, then **recompute** the simulation, not a blend of unrelated paths.
The graph reads a single time sample: `--progress`, `--simulationTime`,
`--sampleIndex`, `--state-NAME`, `--parameter-NAME`, `--initial-NAME`,
`--selectedTrajectory`, `--intervention`, `--history`, `--cameraProjection`,
`--fieldVisibility` and `--analysisProgress`. Use short identifier names;
an observed name with spaces or punctuation other than `_` or `-` uses its
zero-based variable index instead, as does any name not starting with a letter.
Use the original sample for precise text; graph channels are floats.
At an intervention boundary, seeking and resampling include the updated
state even when the step clock gives `0.30000000000000004` for a seek to
`0.3`. Before a state jump, resampling holds the preceding sample.
`D.placement(element,event,bounds)` maps a plot click to the two axes;
provide equivalent keyboard controls. Reduced motion holds the final sample
unless explicitly inspected. Capture always selects the final sample. Include
a static comparison and the evidence limitation in Reading. Give each slider
an accessible name and the current value in model units.

For live scenarios use `D.simulator("review", {seed: 7})` in
`graph.sim.sims`, `autostart: false`, `sync: true`. Step or seek the
[group clock](simulator-slides.md). Read `state.time` in model units,
`state.x` and named `state.parameters`; one logical tick is one sample.
`await handle.commands.SetParameter({name: "capacity", value: 12})`
is journaled for replay. Wait for the accepted snapshot, not the command
acknowledgement. Use an `ensemble` job with `starts` or CracktroSim distribution
`draws` to compare sampled scenarios. For existing Monte Carlo batches use
`observations.monteCarlo` instead of treating running means as trials.

For a paired comparison like the final chapter, inspect the same suffix
of each trajectory. Keep the original clock and full state at the fork:

```js
const base = await D.compute({ op: "run", model: "review",
  options: { dt: .2, steps: 300, parameters: { capacity: 6 } } });
const policy = await D.compute({ op: "branch", model: "review",
  options: { trace: base, step: 100, changes: { parameters: { capacity: 12 } } } });
const pair = [{ ...base, samples: base.samples.slice(100) }, policy];
const comparison = D.playback(pair, { render({ traces, index }) {
  const [before, after] = traces.map(run => run.samples[index].x[0]);
  readout.textContent = `Backlog: ${before.toFixed(1)} vs ${after.toFixed(1)} reviews`;
} });
```

Use `compute` for `run`, `branch`, `portrait`, `basins`, `separatrix`,
`sweep`, `ensemble` and [observation jobs](dynamics/observations.md).
Abort the preceding request on input and on leave; ignore only its own
abort and surface other errors. Report preview resolution and wait for the
final result via `remaining()` before capture. At most 100,000 steps per run,
one million output steps per batch, two million adaptive attempts per batch.
Reduce resolution first on smaller devices. See [performance](perf.md).
