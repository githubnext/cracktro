# Micro-simulators

A micro-simulator is a small computational model that runs in its own Web Worker
and publishes its state to a slide. Cracktro owns orchestration, communication,
the clock, state delivery and lifecycle. The simulator author owns the model, and
the slide keeps owning rendering and animation.

Source: `engine/sim.js` (window and worker sides, one file), `engine/sim.proto`
(generated contract), `engine/knobs.js` (hardware-style control kit), `sim.mjs`
(Node test helper), `sim/` (reference models and
example slides). The starter deck's `feature-simulation` slide
(`starter/deck/feature-simulation.js`) uses the [pipeline worker](#discrete-event-pipelines).

The scaffold copies `sim.js` (and `knobs.js`) into a deck whose `index.html`,
`deck.js` or `deck/<id>.js` reference `CracktroSim` or `sim.js`, or when run with
`--with sim`; a new `index.html` for such a deck loads it right after
`runtime.js`. It stays idle until a slide attaches a simulator. On an existing
page, add `<script defer src="./sim.js"></script>` after the runtime tag and
rerun the scaffold.

## Model catalog

Write the prediction the audience should make ([slide design](simulation/SKILL.md)).
Search below for the **cause** and **observable**, not just the domain name.
Prefer changing a built-in model's parameters or labels to cloning its logic.
Use a reference worker if it fits better. Only [write a model](#authoring-a-model)
when the required state, transitions or controls cannot be expressed that way.

**Example search: adding CI capacity moves the bottleneck to review.** Choose
**pipeline**, not the single work queue or the runner slider: the first stage
must feed the second. Run the starter below, where Preparation plays the role of
CI. For literal CI labels use the [CI configuration](#discrete-event-pipelines).

**How to run the examples.** Set `SKILL_DIR` to the absolute installed skill
directory. From a fresh consuming Git checkout, use an empty preview directory
(the scaffold preserves existing talk files):

```sh
node "$SKILL_DIR/scaffold.mjs" --dir talk --title "Simulation lab" --with pipeline
node "$SKILL_DIR/serve.mjs" --dir talk --port 0
```

- **Starter**: append `#feature-simulation` or `#feature-uas-explorer` to the
  printed URL. On the former, wait for preparation to queue. Press Right twice
  (1 → 2 → 4 agents). Preparation drains and review grows. Try Add work.
  `CracktroSim.find("feature-simulation/queue")` should have a `RUNNING`
  handle with `latest().state.stages` and become `null` on leaving the slide.
- **Examples**: [sim/example.js](sim/example.js) registers five teaching slides.
  Run `node --test "$SKILL_DIR/engine/sim.browser.test.mjs"` with Chrome, or
  copy `sim/example.js` and its four siblings `capacity.js`, `sky.js`,
  `handshake.js`, `monte-carlo.js` into `talk/sim/`. For this preview only,
  add `<script defer src="./sim/example.js"></script>` before the `deck.js`
  tag in `talk/index.html` and open the indicated hash. For a real deck,
  adapt just one registration into `deck/<id>.js` and resolve its worker URL
  [at script load](#consuming-a-simulator-from-a-slide).
- **Engineering**: press Down from `#feature-simulation` in the full starter
  or [serve the engineering lab](#engineering-lab) for four seeded experiments
  with Advance and Rewind controls.
- **Lab**: [serve the motion lab](#try-the-motion-lab) and open the indicated
  hash. **Node**: run `node --test` on the linked test from the skill directory;
  these use real worker threads and need no deck.

`--with` below names scaffold modules for a consuming deck, not scripts to load
in the page. Each includes `sim`. **Copy** means the scaffold does **not**
ship that reference worker: copy the linked file to `<deck>/sim/` yourself.
Examples are illustrative, not measured rates or forecasts.

| Search terms and teaching objective | When to use it and what to change | Entry point and scaffold | Runnable example |
|---|---|---|---|
| **Pipeline** · CI, review, bottleneck, throughput, staffing | Serial stages, identical whole jobs, fixed service times. Change upstream `SetWorkers` or `SetTiming`; compare both `queued` counts and total `completed`. | `CracktroSim.pipeline(config)` → [pipeline.js](engine/pipeline.js), `--with pipeline` (`sim-demo` also works) | Starter [#feature-simulation](starter/deck/feature-simulation.js) |
| **Workflow graph** · factory, parallel CI, retries, backpressure | Route jobs, wait for checks to join, watch rework compete with new arrivals. Compare latency and utilization. | `CracktroSim.pipeline({ graph })` → [pipeline.js](engine/pipeline.js), `--with pipeline` | Engineering [#workflow](starter/deck/workflow.js) |
| **Agent population** · local interaction, competition, spatial spread | Give each type rules and a shared resource budget. Compare waiting and completions as runner supply changes. | `CracktroSim.agents(config)` → [agents.js](engine/agents.js), `--with agents` | Engineering [#agents](starter/deck/agents.js) |
| **System dynamics** · stocks, flows, delay, feedback, saturation | Compare cumulative delivery and debt with and without maintenance. Use aggregate rates, not discrete jobs. | `CracktroSim.dynamics(config)` → [dynamics.js](engine/dynamics.js), `--with dynamics` | Engineering [#dynamics](starter/deck/dynamics.js) |
| **Monte Carlo experiments** · project dates, uncertainty, quantiles | Pair alternative review times on the same trials. Compare finish percentiles and mean savings, not clock time. | `CracktroSim.monteCarlo(config)` → [monte-carlo.js](engine/monte-carlo.js), `--with monte-carlo` | Engineering [#experiments](starter/deck/experiments.js) |
| **Population** · sampling bias, cohorts, stratification, clusters | [Generate or import a population](sim/population.md); compare its composition to the sample, not to another noisy draw. | `CracktroSim.population(config)` → [population.js](engine/population.js), `--with population` | Statistics [#population](sim/statistics/population.js) |
| **Inference** · CLT, bootstrap, permutation, A/B tests, power | [Repeat an experiment](sim/inference.md); distinguish paired from independent units and sampling error from bias. | `CracktroSim.inference(config)` → [inference.js](engine/inference.js), `--with inference` | Statistics [#inference](sim/statistics/inference.js) |
| **Bayes** · base rates, prior, likelihood, credible interval | [Update beliefs](sim/bayes.md) in sequence. Compare posterior uncertainty and predictive uncertainty. | `CracktroSim.bayes(config)` → [bayes.js](engine/bayes.js), `--with bayes` | Statistics [#bayes](sim/statistics/bayes.js) |
| **Regression** · correlation, linear or logistic prediction, overfitting | [Fit and validate](sim/regression.md); check residuals and held-out error before interpreting a coefficient. | `CracktroSim.regression(config)` → [regression.js](engine/regression.js), `--with regression` | Statistics [#regression](sim/statistics/regression.js) |
| **Causal** · DAG, confounding, Simpson's paradox, counterfactuals | [Specify mechanisms](sim/causal.md); compare conditioning with setting a variable. State identification assumptions. | `CracktroSim.causal(config)` → [causal.js](engine/causal.js), `--with causal` | Statistics [#causal](sim/statistics/causal.js) |
| **Build → Test** · bursts, backlog, draining | Watch one stage feed another after a shock. One job every two seconds; press Right twice for two `Inject` bursts of eight. | `CracktroSim.pipeline(config)`, `--with pipeline` | Examples `#sim-work-queue` (despite the ID, not M/M/c) |
| **Work queue** · M/M/c, wait, utilization, contention | One shared queue with Poisson arrivals and exponential service. Use a seed; vary `workers` between runs or call `Inject` and step. Rates are illustrative. | Copy [sim/work-queue.js](sim/work-queue.js), `--with sim` | [Attach example](#consuming-a-simulator-from-a-slide); Node [queue and journal tests](engine/sim.test.mjs) |
| **Handshake** · protocol, TCP, packet loss, retries, timeout | Explain peer transitions one event at a time. Simplified open/close with fixed timeout, not a TCP stack. `Connect`, then `step()`; `DropNext` forces loss. | Copy [sim/handshake.js](sim/handshake.js), `--with sim` | Examples `#sim-handshake`, Right to connect and advance |
| **Monte Carlo π reference** · sampling, parallel workers | Compare three independent estimates and standard errors as uniform random samples accumulate. `batch` controls work per step; not reproducible. | Copy [sim/monte-carlo.js](sim/monte-carlo.js), `--with sim` | Examples `#sim-monte-carlo`, watch sample counts rise |
| **1D PDE** · heat, diffusion, advection, reaction, conservation | Follow a pulse or coupled fields along a line. Choose the boundary and coefficients; inspect cell averages and integral, not an exact continuum solution. | `CracktroSim.pde1d({ cells, fields })` → [pde1d.js](engine/pde1d.js), `--with pde1d` | [Heat slide](#declarative-1d-pdes); Node [heat pulse](engine/pde1d.test.mjs) |
| **Traffic** · road congestion, ramps, metering, throughput | Compare free and metered ramps under the same seeded arrivals. The illustrative density/momentum law models flow, not individual cars. | `CracktroSim.pde1d({ cells, traffic })`, `--with pde1d` | [Paired roads](#traffic-comparison); Node [synchronized traffic](engine/sim.test.mjs) |
| **2D physics** · gravity, fall, independent axes | Double horizontal speed and compare landing times under uniform gravity. | [physics2d.js](engine/physics2d.js) as [model URL](#2d-physics), `--with physics2d` | Lab [#gravity](sim/examples/deck/gravity.js) |
| **2D physics** · collision, impulse, rebound | Compare equal circles with a free versus pinned target. | [physics2d.js](engine/physics2d.js) as [model URL](#2d-physics), `--with physics2d` | Lab [#collision](sim/examples/deck/collision.js) |
| **2D physics** · links, joints, pulley, constraint | Switch a rigid rod to a taut, frictionless rope and predict the direction of motion. | [physics2d.js](engine/physics2d.js) as [model URL](#2d-physics), `--with physics2d` | Lab [#links](sim/examples/deck/links.js) |
| **UAS replay** · agent session, trace, fan-out, context, cost | Inspect recorded events at a shared cursor, not hypothetical execution. The starter's five-agent JSONL is synthetic. | [CracktroUASExplorer.slide({ sources })](uas-explorer.md) attaches [uas.js](engine/uas.js); `--with uas`, or `--with uas-demo` for the fixture | Starter [#feature-uas-explorer](starter/deck/feature-uas-explorer.js), Right changes perspective |
| **Runner capacity** · slots, peak waiting, staggering, slider | Compare eight equal jobs at once with two batches of four, no carryover. Increase `slots` from 3 to 4: only the fixed batch still queues. | Copy [sim/capacity.js](sim/capacity.js), `--with sim` | Examples `#sim-capacity`, [native slider](#slider-first-experiment) |
| **Sky** · knobs, dial, fader, switch, reset | Demonstrate input binding, not weather. Night reveals the selected star intensity; hue and clouds style the view. Style and spectrum demonstrate controls only. | Copy [sim/sky.js](sim/sky.js), `--with sim`; `await CracktroSim.knobs()` then `sky.panel(...)` | Examples `#sim-sky`, select night then reset |

**Clock and replay.** All slide examples use `CracktroSim.attach`: fresh
worker on entry, disposal on leave. [Synchronized comparisons](#synchronized-groups)
require fixed integer rates; independent workers on one slide are not synchronized.

| Model | Playback | Command replay / backward seek | `sync: true` |
|---|---|---|---|
| Pipeline, workflow graph, work queue | Discrete events; starter sets capacity then starts, Build → Test autostarts, factory steps manually | Yes / yes, checkpoints | No |
| Agents, dynamics | Fixed 1 Hz; manually advance both scenarios | Seeded replay / yes, agents from start, dynamics from checkpoints | Yes; use identical model intervals |
| Monte Carlo experiments | Manual batches, alternatives in one worker | Seeded replay / yes, checkpoints | No; paired draws within each trial |
| Handshake | Event-driven, `autostart: false` | Yes / yes, from start | No |
| Monte Carlo π reference | Autostart, one batch per step | No / no | No |
| PDE and traffic | Fixed 100 Hz | Yes / yes, checkpoints | Yes; same seed for paired roads |
| Physics lab | Fixed 60 Hz, manual Play under reduced motion | Yes / yes, from start | Yes |
| UAS | Discrete trace events; story seeks or reader plays | No mutating command replay / yes, trace checkpoints | No |
| Capacity and sky | `autostart: false`; initial snapshot then `Input` updates, no evolving state | No / no | Fixed-step compatible (default 1 Hz), but no time-dependent comparison |

For an input-only example the worker stays `READY`: `step()` is empty.
The worker computes the peaks or star opacity; the slide renders snapshots.
Do not drive the model from `tick()`, a timer or a drawing loop.

## When to use one

Use a simulator when the slide's point is a *process* the audience should watch
evolve: queueing, protocol exchanges, retries, scheduling, sampling, replaying a
recorded trace. Also use one for computed responses to reader inputs, or when the
computation is heavy enough to stall the main thread.

Do not use one for a fixed sequence of beats (use slide steps), for decorative
motion (use CSS or the existing animation mechanics), or for data that is known
ahead of time (bake it into the slide).

## Faithful or illustrative

State which one the model is, in a header comment and in the speaker notes:

- **Faithful**: implements the real algorithm. Prefer importing or porting the
  project's actual code (scheduler, parser, state machine) over re-deriving it.
  Cite the source path and commit (`// Source: owner/repo@sha:path/file.ts`).
- **Illustrative**: a simplified model chosen to show a behaviour. Say so, list
  the assumptions (distributions, rates, ignored effects), and never present its
  numbers as measurements.

Parameters taken from measurements need the same provenance as any other data
(see `data-refresh.md` and `content-rules.md`).

## Architecture

```mermaid
flowchart LR
  subgraph Main thread
    S[Slide enter / leave] --> A[CracktroSim.attach]
    A --> H[Typed handle: commands, latest, subscribe, bind, onFrame]
    H --> D[Diagnostics registry]
  end
  subgraph Worker per simulator
    V[serve: contract checks, deadlines, cancellation] --> M[Host: clock, checkpoints, journal, publication]
    M --> U[Author model: init, step, commands]
  end
  H <-- JSON frames over postMessage --> V
```

Every simulator gets its own dedicated worker. Nothing in the model runs on the
main thread, including as a fallback: if a Worker cannot be created, `create`
fails with `UNAVAILABLE`. Instances have independent clocks and lifecycles by
default. A [synchronized group](#synchronized-groups) shares a clock and
lifecycle but keeps each model's worker, run id and state separate.

## Discrete-event pipelines

Use `CracktroSim.pipeline(config)` as a `create` option object or an entry in
`attach`'s `sims`. The scaffold detects `CracktroSim.pipeline` or `pipeline.js`;
`--with pipeline` also copies `sim`. Load only `sim.js` on the page.

```js
const flow = CracktroSim.pipeline({
  arrivalInterval: 1,
  stages: [
    { name: "CI", serviceTime: 2 },
    { name: "Review", serviceTime: 3, workers: 2 },
    { name: "Merge", serviceTime: 0.5 },
  ],
});
// In attach({ ... }, { sims: { flow }, ready({ flow }) { ... } }),
// wire these calls to slide controls on the live handle:
// await flow.call("SetWorkers", { name: "CI", workers: 3 });
// await flow.call("Inject", { count: 8 });
```

Ask where work will pile up after adding CI workers. Draw `state.stages`
in order, labeling each `name` with `queued` (waiting), `busy` (in service),
`workers` (capacity) and `completed` (departures). Compare `state.arrived`
with `state.completed` (departures from the last stage). All commands return
the new state and replay on backward seek followed by forward playback.

This is an **illustrative** model, not measured CI performance. Identical jobs
visit 1–32 uniquely named stages in order, with unlimited waiting space, fixed
service times at dispatch, and instant transfers. Each stage defaults to one worker (0–1024).
Lowering capacity lets active jobs finish; zero stops new starts. Increasing
capacity starts waiting jobs immediately. Periodic arrivals begin after one
`arrivalInterval`; omit it for `Inject` only. Times are seconds (0.001–86400),
rounded to microseconds. One step processes all events at the next timestamp.
Call `SetTiming` with `{ arrivalInterval: 2 }` to schedule the next arrival
two seconds from now and every two seconds thereafter, or with
`{ name: "CI", serviceTime: 1 }` to change the duration for future starts
without moving deadlines for active jobs.

### Workflow graphs

Use `CracktroSim.pipeline({ graph: { entry, nodes, arrival } })` **instead of**
`stages` and `arrivalInterval`. See the [factory configuration](starter/deck/workflow.js)
and [worker tests](engine/pipeline.test.mjs). `arrival` is a distribution of
interarrival **seconds**; omit for manual arrivals. Each named node has a
`service` duration distribution, optional `workers` (default 1), `capacity`
(waiting plus occupied, default 1024) and `next` (successor names; omit to exit).
Up to 32 reachable nodes, eight successors each. Forward edges must be acyclic.

- `routing` picks one successor: `roundRobin` (default), uniform `random` or
  `shortest` (prefer room, then lowest total depth, declaration order for ties).
  Several paths may merge. `all` forks to **every** successor atomically;
  specify `join` as the downstream node all paths reach. Only the last sibling
  enters it. No nested fork, retry or early exit before the join.
- `retry: { to: "Implement", p: 0.3, limit: 2 }` checks failure before normal
  routing. The limit (1–32) counts retries per job at this node. The next failure
  ends the job. Retry transfers wait outside node capacities so they cannot
  deadlock a full upstream queue. Other blocked transfers retain the worker.
- `Inject` accepts up to 1024 jobs and optional signed `priority` (higher first,
  FIFO ties, no preemption; automatic arrivals have priority zero). Full entry
  or 1024 live jobs rejects excess arrivals. `SetWorkers` still resizes;
  `SetTiming` replaces the selected distribution with a constant.
- `arrived` includes `rejected`; `completed` counts successful jobs, not
  branches. `throughput` is successes per elapsed second, `meanLatency` their
  mean elapsed seconds including retries. Inspect `failed`, `retries`,
  `pendingRetries` and each stage's `queued`, `blocked`, `meanWait` (seconds
  per start) and `utilization` (occupied worker-time including blocked work
  divided by available worker-time, including retiring workers).

### Checking the pipeline with TLC

From the skill directory, with Java and the TLA+ tools jar:

```sh
node --test engine/pipeline.test.mjs
cd engine
java -cp /path/to/tla2tools.jar tlc2.TLC Pipeline
java -cp /path/to/tla2tools.jar tlc2.TLC Workflow
```

`Pipeline.tla` checks job conservation at every stage, dispatch whenever
capacity is free, and preservation of in-flight deadlines across resizing.
`Pipeline.cfg` explores six one-second ticks, service times of one and two
seconds, arrivals every two seconds, up to two injected jobs, and arbitrary
changes between zero and two workers per stage. The worker test exercises
one such schedule including a pause and replay. TLC checks the bounded
specification with fixed timings, not `SetTiming`, the JavaScript implementation
or arbitrary configurations.

[Workflow.tla](engine/Workflow.tla) explores all interleavings for two jobs,
two parallel checks and up to two retries each. It checks that each job is in
one phase, outstanding branch counts agree and retry limits hold. It abstracts
away timing and capacity; the worker tests cover those separately.

## Statistics lab

Search the [generated statistical catalog](sim/catalog.md) for all six
workers' assumptions, limits, replay support, compatible next steps and
example configurations. Its source is `CracktroSim.statistics.catalog`.

**Scaffold a statistical deck.** From the consuming repository, with
`SKILL_DIR` pointing to the installed skill, start a minimal deck or refresh
the engines in an existing one:

```sh
node "$SKILL_DIR/scaffold.mjs" --dir talk --minimal --with statistics
node "$SKILL_DIR/serve.mjs" --dir talk --port 0
```

`statistics` copies all six workers and the shared host, not the lab slides.
For a smaller deck use the catalog's individual names, such as
`--with population,inference` or `--with monte-carlo,inference`. Direct
`CracktroSim.population(...)` calls are detected on refresh; keep `--with`
when using aliases or dynamic factory selection, including when staging.
New pages load `sim.js` automatically. Existing pages are preserved: add
`<script defer src="./sim.js"></script>` after `runtime.js` and before
slide scripts if missing. Never load the six workers as page scripts.

**Run a model.** In a slide module, select a factory, pass the catalog's
JSON example or your own configuration, and attach it to the slide:

```js
const config = CracktroSim.statistics.catalog.monteCarlo.example;
return CracktroSim.attach(slide, {
  sims: { pilot: { ...CracktroSim.monteCarlo(config), seed: 42 } },
  autostart: false,
  ready({ pilot }) {
    pilot.onFrame(({ state }) => {
      if (state.samples) out.textContent = `Paired difference: ${state.results[1].deltaMean.toFixed(3)}`;
    });
    pilot.step().catch(error => { out.textContent = error.message; });
  },
  onError(error) { out.textContent = error.message; },
});
```

Here `slide` and `out` are the slide and output element created by the
builder. `attach` closes the worker on leave. Use a completed frame's
`state` for the next engine, never text read back from `out`.

Read `state.report` for seed, step, algorithm, assumptions, warnings,
diagnostics and estimates alongside each worker's domain-specific state.
Use `CracktroSim.statistics.dataFrom(state, "regression")` on a completed
population or causal state to check the catalog edge and freeze the rows.
The next report carries the immediate source's engine, seed, generator and
step in `source`, plus any sampling `design`. A causal snapshot exposes at
most 128 rows even when its summaries cover more trials.

`CracktroSim.statistics.serialize(value)` produces sorted-key JSON for plain
finite data; omit unset fields. Keep the configuration with the report for
replay. `statistics.stream(seed, name)` creates a fresh named generator;
the review lab uses one draw per worker name to derive independent seeds.
Reset with the same configuration and seed to reproduce a run. Pass
`CracktroSim.regression(config).config` (not a raw sample) to worker reset.

**Try one connected study, without a deck.** Launch [Who gets a review?](sim/review/index.html):

```sh
node "$SKILL_DIR/serve.mjs" --dir "$SKILL_DIR/sim/review" --serve "$SKILL_DIR" --port 0
```

Compare the regression slope with the intervention effect. Check **Randomize
mentoring** and **Run study**: assignment changes but the sampled developers
and their potential outcomes do not. Then uncheck **Recruit volunteers** to
change the sampling design. The [source](sim/review/review.js) passes a generated
population's sample into causal equations, fits factual outcomes, bootstraps
and permutes paired `Y(0)` and `Y(1)` columns, and sequentially updates a
mentor-policy rate. A separate logistic fit predicts observed merges on 32
held-out PRs. The potential outcomes are synthetic, not observable pairs
in a real experiment.

**Reuse a split.** `CracktroSim.statistics.splitFrom(state, 0, 32, 42)`
returns frozen `{ data, partition }` from a completed population or causal
survey, reserving zero validation and 32 test rows using seed 42. Spread it
into [regression](sim/regression.md) configurations to hold the rows fixed
across fits without coupling worker RNGs.

**Plan from a pilot.** After stepping the [Monte Carlo example](sim/catalog.md#montecarlo),
pass its completed state to inference:

```js
const plan = CracktroSim.inference(CracktroSim.statistics.powerFrom(monteCarloState, 'policy', 25));
```

This uses the paired policy-minus-baseline mean standardized by the SD of
paired differences to plan a 25-pair z test. Pilot estimates are treated as
known for power calculations, not predictive guarantees. The returned plan
includes `pilot` so the inference report records the Monte Carlo source.

In the starter's Features band, open [#feature-statistics](starter/deck/feature-statistics.js)
for all five engines on one slide. Six rounds loop at half a second per round
(paused with reduced motion). **Pause** for a vote on cutting extra reviews, then choose
**Replay each PR both ways** to compare the observed gap with the paired effect
without advancing. **Next round** adds a CI check. **Replay from start** repeats
the same sequence. **Resume** restarts automatic updates. Use the individual
lessons below to explore each method.

Run the [five lessons](sim/statistics/index.html) directly from the skill:

```sh
node "$SKILL_DIR/serve.mjs" --dir "$SKILL_DIR/sim/statistics" --serve "$SKILL_DIR" --port 0
```

Use Left/Right to switch lessons, Tab to a button and Enter to advance or
rewind. Predict the direction of change before advancing. Traces show up to
16 displayed readings on **independent vertical scales**; compare the numbers,
not trace heights. Rewind and replay to hold the random draws fixed. All
scenarios are illustrative, not measurements of GitHub or RepoTown.

**Build a slide.** Choose a catalog row and copy the first JSON object from
its method guide as `config`. Run the scaffold with the indicated `--with`
name(s); load only `sim.js` after `runtime.js`, never the worker scripts.
Pass the helper's `{ model, config }` and a seed to `CracktroSim.attach`.
For example, with the [inference config](sim/inference.md), `slide` and a
text output element `out` from the slide builder:

```js
return CracktroSim.attach(slide, {
  sims: { study: { ...CracktroSim.inference(config), seed: 42 } },
  autostart: false,
  ready({ study }) {
    study.onFrame(({ state }) => { out.textContent = JSON.stringify(state); });
    study.step().catch(error => { out.textContent = error.message; });
  },
  onError(error) { out.textContent = error.message; },
});
```

**Compose workers, not estimates.** A `Dataset` has `columns`, each with a
unique `name` and finite numeric `values`, categorical `labels` or `booleans`.
Align by row; mark `missing` with zero-based indices and retain typed placeholders.
Numeric analysis reads booleans as 0/1 and rejects missing observations in
selected columns. Limits: 32 columns, 10,000 rows, 50,000
cells, 64 characters per name or label; individual models may impose smaller
budgets. A `Population` has a `size` and optional imported `data`. A `Sample`
has `data` and zero-based source `indices` (duplicates can be meaningful).
Pass the sample directly as `data` to retain its sampling design. A population
must contain materialized `data` before another worker can consume it.
Use the existing [distributions](engine/runtime.d.ts) and arithmetic trees,
never callbacks. A `StatisticalResult` names an `estimate` and may include
`stderr`, `low`, `high`; the method determines what those bounds mean.

Example (`--with population,inference`): draw four of six review times, then
study means of pairs drawn from **that sample**, not from all six reviews.
Use the first config with `CracktroSim.population`, then pass the published
`state.sample` to `CracktroSim.inference` as shown below.

```json
{
  "population": { "size": 6, "data": { "columns": [
    { "name": "hours", "values": [1, 2, 3, 4, 6, 20] }
  ] } },
  "outcome": "hours", "count": 4
}
```

```js
const second = CracktroSim.inference({
  method: "sampling", data: state.sample, column: "hours", size: 2, batch: 500,
});
```

In a two-slide deck, save the **data only** from the first slide's `onFrame`
after a completed draw. On entry to the second slide reset its attached
worker with `await study.reset({ config: second.config, seed: 42 })` before
stepping. Provide a valid initial dataset for direct navigation and label
it separately. Do not carry a worker across slides. Resampling a biased
survey does not repair selection bias. Similarly, a [causal](sim/causal.md)
snapshot's `data` can feed [regression](sim/regression.md), but fitting an
association does not establish identification.

Run `node --test "$SKILL_DIR/sim/statistics.test.mjs" "$SKILL_DIR/sim/catalog.test.mjs"`
to exercise the catalog configurations, composition and replay without a deck.
After changing metadata, regenerate with `node "$SKILL_DIR/sim/catalog.mjs"`.

## Engineering lab

In the full starter deck, go to **More agents move the bottleneck**
(`#feature-simulation`) and press **↓** to explore `#workflow`, `#agents`,
`#dynamics`, and `#experiments`. Press **→** to resume the talk.
Or run the same [four-slide deck](sim/lab/index.html) without modifying a talk:

```sh
node "$SKILL_DIR/serve.mjs" --dir "$SKILL_DIR/sim/lab" --serve "$SKILL_DIR" --port 0
```

Use the catalog hashes or arrow keys. Advance with Enter on the first button,
then **Rewind to start** and repeat. Try five advances on `#dynamics`: does the
initial delivery cost of maintenance persist? All assumptions are illustrative,
not empirical forecasts. The [slide helper](starter/sim-lab.js) uses `CracktroSim.attach`,
`autostart: false`, and `clock.onFrame` for synchronized pairs. The config, not
the slide's rendering function, crosses the worker boundary.

For a consuming deck, run `node "$SKILL_DIR/scaffold.mjs" --with pipeline,agents,dynamics,monte-carlo`
or just reference the needed helpers and rerun the scaffold. Load only `sim.js`
after `runtime.js`. Adapt a linked scenario as a named entry in `attach`'s `sims`,
e.g. `{ trial: { ...CracktroSim.agents(config), seed: 42 } }`. Put the seed
outside `config`. See `CracktroDeck.Sim` in [runtime.d.ts](engine/runtime.d.ts)
for the full typed configs and snapshot shapes. Leave closes the workers;
use the existing handle cancellation and step deadlines for long experiments.

### Sampling

Workflow durations and Monte Carlo inputs use the same distribution objects.
The worker validates parameters at initialization and draws from `ctx.random`:

| `kind` | Other fields | Meaning |
|---|---|---|
| `constant` | `value` | Fixed value |
| `uniform` | `min`, `max` | Uniform over a positive-width interval |
| `triangular` | `min`, `mode`, `max` | Linear density on either side of the mode |
| `exponential` | `rate` | Positive rate per unit time, mean `1/rate` |
| `lognormal` | `mean`, `sd` | Mean and nonnegative standard deviation of the **natural log** |
| `normal` | `mean`, `sd` | Gaussian, nonnegative standard deviation; experiments only |
| `bernoulli` | `p` | One with probability `p`, otherwise zero; experiments only |

Graph constants and interval endpoints must be 0.001–86400 seconds. Graph
exponential and lognormal draws are clipped to that range before rounding.

### Agent populations

[AgentsConfig](engine/agents.js) describes a closed population of up to
100,000 individuals in 1–32 `types`. Give each a `name`, `count`, starting
`state`, optional integer `attributes` and ordered `rules`. Each tick:

1. Refill shared `resources` by `refill` (default 0), capped at `capacity`.
   `initial` defaults to capacity. A seeded shuffle sets claim order.
2. Each agent takes its first eligible rule. Match `from`, `neighborType`,
   `neighborState`, an `attribute` minimum `min`, an affordable `resource`
   `cost` (default 1) and `chance` (default 1). Claims spend immediately.
3. Commit `to` state, attribute `add` (saturating signed 32-bit) and `move`
   together. Contacts see pre-tick states. Each agent observes one cyclic
   shuffle neighbor globally or in its own cell; singletons have no peer.
   Contacts are not independent. A `grid: { width, height }` enables random
   placement (or type-level `x`, `y`) and wrapping one-cell cardinal walks.

Work scales with agents times rules plus cells, not all pairs. Read state
counts, attribute totals and resource balances; `sampleSize` exposes the first
0–64 IDs, **not** a random sample. Compare [runner budgets](starter/deck/agents.js)
at the same tick. Equal seeds reproduce each scenario but differing rule paths
may consume different draws.

### Stock and flow dynamics

[DynamicsConfig](engine/dynamics.js) uses explicit Euler integration. Each
logical tick advances `interval` model units (default 1); `state.time` reports
model time. Match intervals when comparing scenarios. Use consistent units
and small steps relative to feedback delays; stability is not guaranteed.
Declare 1–16 nonnegative `stocks` with `initial` and optional `capacity`,
up to 16 ordered `auxiliaries` with `equation`, and 1–16 `flows` with a
nonnegative `rate`. Omit `from` for external supply or `to` for a sink.

An equation or rate is a data tree: `{ value: 2 }`, `{ ref: "debt", lag: 2 }`
or `{ op: "mul", args: [{ ref: "features" }, { value: 0.2 }] }`.
Only `add`, `sub`, `mul`, `div`, `min`, `max` are accepted, with two arguments.
Reference `time`, stocks or earlier auxiliaries; feedback passes through stocks.
Stock lags of 1–256 ticks use initial levels before time zero. No source strings
or callbacks. Depth is limited to 12, with 1024 total expression nodes.

Each flow reserves against old supply and destination headroom in proportion
to demand. The tighter endpoint wins; unused reservations are not redistributed.
`flows` reports effective **upcoming** rates. `historyLimit` retains 1–128
samples (default 32) in declaration order, independently of delay storage.
See the [debt and productivity model](starter/deck/dynamics.js).

### Monte Carlo experiments

[MonteCarloConfig](engine/monte-carlo.js) runs 1–8 named experiments together,
`batch` trials per step (default 1000). Reduce 1–32 independent `inputs` by
`sum` (default), `sumSquares`, `product`, `min` or `max`. Optional `threshold`
turns the result into 1 if at or below the threshold, 0 otherwise. Then apply
`scale` and `offset` (defaults 1 and 0). For seeded π, use two uniform [0, 1)
inputs, `operation: "sumSquares", threshold: 1, scale: 4`. This does not change
the separate nondeterministic π reference.

Align corresponding inputs by index: each trial uses common uniform draws
across alternatives, even when distributions differ. `deltaMean` and
`deltaStderr` summarize paired differences from experiment zero. Welford
updates give mean and sample variance over all trials; `ciLow` and `ciHigh`
are approximate pointwise 95% normal intervals for the **mean**, not completion
dates or sequential guarantees. Ignore zero uncertainty placeholders before
two trials. For [completion dates](starter/deck/experiments.js) use `quantiles`
(up to 16 probabilities; defaults 0.5, 0.9, 0.99). Nearest ranks are exact
through 2048 trials then approximate from a shared uniform reservoir.
Optional `histogram: { min, max, bins }` counts underflow, 1–128 equal-width
left-inclusive bins and overflow (including `max`). Only completed batches
publish; choose smaller batches for more frequent updates.

### Engineering checks

From the skill directory:

```sh
node --test engine/pipeline.test.mjs engine/agents.test.mjs engine/dynamics.test.mjs engine/monte-carlo.test.mjs
node --test sim/lab.browser.test.mjs
lean -DwarningAsError=true engine/agents.lean
lean -DwarningAsError=true engine/dynamics.lean
lean -DwarningAsError=true engine/monte-carlo.lean
```

The Lean companions check resource accounting, constrained stock transfers
and the demo's initial maintenance tradeoff, and online moment identities in
exact arithmetic. They do not verify floating-point behavior, statistical
coverage or the realism of the models. See also [TLC](#checking-the-pipeline-with-tlc).

## Declarative 1D PDEs

Use `CracktroSim.pde1d(config)` for fields evolving along a line. It returns
options for `create` or one entry of `attach`'s `sims`, not a running handle.
The scaffold detects `CracktroSim.pde1d` or `pde1d.js`; `--with pde1d` also
copies `sim` and the worker model beside it. Load **only** `sim.js` after the
runtime. No model file to author, expression strings, callbacks in the config,
or solver work on the main thread.

```js
// Inside build(): display the cell averages; the slide owns the view.
const profile = h("output", { "aria-label": "Temperature by cell" });
const heat = CracktroSim.pde1d({
  cells: 4, length: 1, boundary: "periodic",
  fields: [{ name: "temperature", values: [1, 0, 0, 0], diffusion: 1 }],
});
return CracktroSim.attach({ group: "dark", el: h("section", { class: "slide" }, profile) }, {
  sims: { heat },
  ready({ heat }) {
    heat.bind(profile, "fields.0.values", { format: xs => xs.map(x => x.toFixed(2)).join(" / ") });
  },
});
```

`cells` is 2–4096, `length` is positive (default 1). Choose **one** of:

- `fields`: 1–8 uniquely named fields in display order. Give each a uniform
  `initial` (default 0) or `values` with one finite cell average per cell.
  `boundary` is `periodic` (default), `closed` (zero flux at both ends), or
  `open` (copy the adjacent cell into each ghost, unless the field specifies
  a fixed `left` or `right` ghost value). A ghost value is not a forced flux.
- `traffic`: two coupled fields, `density` and `momentum`, with their own
  initial state and open boundaries. See below.

For each ordinary field `u`, the physical flux is `u * (velocity + quadratic * u)`.
Use signed `velocity` for advection, `quadratic: 0.5` for Burgers' flux, and
nonnegative `diffusion` for smoothing. After transport, add
`dt * (source + dot(reaction, transportedValues))` at each cell. All rows
read the same transported values in declaration order. Coefficients default
to zero. For example, these rows transfer material from A to B:

```js
const transfer = CracktroSim.pde1d({ cells: 32, boundary: "closed", fields: [
  { name: "A", initial: 5, reaction: [-2, 0] },
  { name: "B", reaction: [2, 0] },
] });
```

One logical step is 0.01 time units. The explicit finite-volume solver uses
Rusanov face fluxes and centered diffusion, shortening internal substeps so
`dt / dx * (waveSpeed + 2 * diffusion / dx)` stays at most 0.8. Reaction rows
are simultaneous; the largest absolute row sum also limits `dt`. This is not
a guarantee of stability for arbitrary reaction systems. Extremely stiff
settings fail with `RESOURCE_EXHAUSTED` rather than stall the worker.

Snapshots publish `state.dx` and `state.fields[]` with `name`, `values`
(no ghosts; cell `i` is centered at `(i + 0.5) * dx`), `integral`, `inlet`
and `outlet`. The last two integrate signed numerical face fluxes over time.
Before sources, the integral changes only by inflow minus outflow. Use
`CracktroDeck.Sim.Pde1dConfig` and `Pde1dState` for typed declarations and views.

### Traffic comparison

This illustrative law comes from the [steady-throughput worker](https://github.com/githubnext/the-factory-mindset/blob/faf8bd4f0087ea8faa9b2e85ceb96537efd108d3/cracktro/deck/workers/steady-throughput.js#L4-L74).
Pass the two entries below to `attach` with `sync: true`. Use the same seed: arrivals
are sampled on the fixed logical clock, not from particle rendering or adaptive
substeps. Expect the same regimes, not identical trajectories to the old deck.

```js
const traffic = { ramps: [0.22, 0.5, 0.78] };
const sims = {
  free: { ...CracktroSim.pde1d({ cells: 300, traffic }), seed: 20261215 },
  metered: { ...CracktroSim.pde1d({ cells: 300, traffic: { ...traffic, metered: true } }), seed: 20261215 },
};
return CracktroSim.attach({ group: "dark", el }, {
  sims, sync: true,
  ready(_, slide, clock) {
    clock.onFrame(({ free, metered }, position) => {
      drawComparison(free.state.traffic, metered.state.traffic, position.time);
    });
  },
});
```

The normalized road starts in free flow. Density travels with momentum;
momentum has pressure, viscosity and relaxation toward a decreasing logistic
speed. Queued arrivals change the upstream ghost; the downstream ghost uses
equilibrium at density capped at 0.15. Each ramp adds both mass and momentum
before the density floor (0.001) and nonnegative momentum clamp. These guards
are not conservative. Defaults in `traffic`:

| Mechanism | Settings |
|---|---|
| Flow | `inflow: 0.077`, `soundSpeed: 0.27`, `viscosity: 0.003`, `relaxation: 0.6`, `criticalDensity: 0.25`, `transitionWidth: 0.06` |
| Ramps | `ramps: []` (fractional starts), `rampWidth: 8` cells, `rampSpeed: 0.25`, `demand: 0.016` per ramp, `cycle: 3`, `duty: 0.2` |
| Release | `metered: false` uses `freeRate: 0.12`; otherwise the integral controller starts at 0.008 (capped), `target: 0.19`, `gain: 2`, `maxRate: 0.045` |

Leave five cells after each ramp for the downstream sensor. Switch policies
with `await handle.commands.SetMetering({ enabled: true })`. The command,
queues and seeded forcing follow normal checkpoint/seek/replay. Read
`state.traffic` for `speed` (integrated momentum divided by integrated density),
`throughput` (outlet flux averaged over a rolling window of roughly six time
units, zero through 0.2), `backlog`, `metered` and `ramps[]` with `arrived`,
`merged`, `queue` and `meter`. These are model quantities, not car counts;
render lanes, particles and unit conversions separately.

Run `lean -DwarningAsError=true engine/pde1d.lean` and
`node --test engine/pde1d.test.mjs` from the skill directory. The Lean companion
proves exact rational transport balance, linear mixing under its CFL hypothesis,
reaction transfer, equilibrium with matching ghosts and ramp bounds. It also
proves that paired integer steps represent the same logical time. It does
not certify floating-point rounding, the logistic calibration or continuum
convergence. The worker tests check the same heat pulse and the two road regimes.

## 2D physics

Use `physics2d.js` for small illustrative simulations of motion, gravity,
collisions, joints and pulleys. Reference the model file in a slide and rerun the scaffold, or use
`--with physics2d` to copy it and `sim` up front. Load `sim.js` on the page as
above. The worker loads the model; also load `physics2d.js` on the page if you
want its [math and proof references](#pairing-physics-with-lean-and-mathml).
For example, in a slide file:

```js
const model = new URL("../physics2d.js", document.currentScript.src).href;
const config = {
  width: 640, height: 360, gravityY: 400, restitution: 0.8,
  bodies: [
    { x: 100, y: 50, vx: 120, radius: 12 },
    { x: 240, y: 260, radius: 48, kinematic: true },
  ],
};

// Return attachMotion(el, drawCircles) from the slide's build().
function attachMotion(el, drawCircles) {
  return CracktroSim.attach({ group: "dark", el }, {
    sims: { motion: { model, config } },
    ready({ motion }) {
      motion.onFrame(({ state }) => drawCircles(state.bodies));
    },
  });
}
```

Each step advances **1/60 second**. Snapshots keep bodies in config order.
Positions `x, y` are centers; velocities `vx, vy` are units per second and
accelerations `ax, ay` are units per second squared. Choose consistent units;
positive `y` points down on a canvas. All default to zero.

- Free bodies also receive `gravityX, gravityY` (default zero). A positive
  `width` or `height` adds walls from zero to that limit on that axis.
- With `kinematic: true`, a body follows its own velocity and acceleration,
  ignoring gravity, walls and impacts. Leave both at zero for a fixed obstacle.
- `radius` defaults to zero (a point that hits walls but not other bodies).
  Positive-radius circles collide without friction. Free circles have equal
  mass and must be smaller than the bounded dimensions. `restitution` ranges
  from 0 (no bounce) to 1 (elastic, the default).
- Use `await motion.commands.SetVelocity({ index: 0, vx: 80, vy: -120 })`
  to replace both velocity components. Backward seek replays commands from
  the initial scene. Use `seek({ step: 60 })` for an exact one-second target.

The solver checks each pair once per tick. Keep scenes small, avoid dense
stacks and keep travel per tick small compared with circle radii: fast bodies
can pass through each other. There is no rotation or continuous collision detection.
For direct stepping in Node, require `engine/physics2d.js`; as a classic script
it exposes `window.CracktroPhysics2D`. Both provide `createWorld(config)` (copies
the scene) and `step(world)` (updates `world.bodies` in place).

### Distance joints and pulleys

Add `joints` or `pulleys` to the same config in a worker or in direct JS.
Each link names two distinct zero-based body indices `a` and `b`. At least one
must be free. A point (`radius: 0`) can be linked without colliding.

```js
const config = {
  gravityY: 100,
  bodies: [
    { x: 120, y: 40, kinematic: true }, { x: 200, y: 100, radius: 12 },
    { x: 300, y: 100, vy: 40, kinematic: true }, { x: 500, y: 240, radius: 16 },
  ],
  joints: [{ a: 0, b: 1 }], // Pendulum: fixed pivot, 100-unit rod.
  pulleys: [{
    a: 2, b: 3, anchorA: { x: 300, y: 40 }, anchorB: { x: 500, y: 40 }, ratio: 2,
  }],
};
```

- A **distance joint** keeps two centers a fixed distance apart but allows
  swinging. Use a stationary kinematic body as a pivot, or move it to drive the link.
- A **pulley** measures each center's distance to its own fixed guide.
  `distanceA + ratio * distanceB` stays constant; the fixed span between
  guides is excluded. The positive `ratio` defaults to 1. Here, A descends
  at 40 units/s and B rises at 20 units/s while both hang below their guides.
- Both use their initial measurement unless you supply a positive `length`.
  Each tick corrects the length and cancels the velocity along the constraint,
  leaving tangential motion alone. Kinematic bodies never receive corrections.

The rope is ideal and always taut: no slack, friction or wheel inertia.
Keep both legs positive. A load stops at its guide if the other end takes
all the rope; a prescribed driver can exceed the available length. The solver
makes eight passes over links and walls after circle contact. Short chains
are approximate; avoid conflicting lengths, walls or overlapping bodies.

### Try the motion lab

From the consuming checkout, start the [three-slide demo](sim/examples/index.html)
and open the printed HTTP URL:

```sh
node "$SKILL_DIR/serve.mjs" --dir "$SKILL_DIR/sim/examples" --serve "$SKILL_DIR" --port 0
```

On **Gravity**, double B's sideways speed and compare the heights and paths.
On **Collisions**, pin B and watch which velocity changes sign. On **Joints
& pulleys**, switch from a rod to a pulley to reverse B's motion while A
keeps descending. Change the checkbox to rerun, or use Pause, Resume and
Replay. Trials stop at tick 120.
Choose **Show the math** to see the governing laws, the example's numerical
substitution and its companion theorem names.

### Pairing physics with Lean and MathML

[Physics2D.lean](sim/Physics2D.lean) defines the scalar laws once.
[GeneratePhysics.lean](sim/GeneratePhysics.lean) applies them to symbolic
operands to emit both the worker's arithmetic and the formula strings. Each
`CracktroPhysics2D.laws` entry has `lean` (the qualified definition name) and
`math` (input to `CracktroDeck.math` or `CracktroDeck.explain`, not markup).
For example, add this button beside a velocity readout:

```js
const law = window.CracktroPhysics2D.laws.velocity;
const button = window.CracktroDeck.explain({
  title: "Velocity before collisions",
  text: `Start with velocity v, apply acceleration a for t seconds. Lean: ${law.lean}.`,
  math: law.math,
});
```

Use `dt`, `position`, `velocity`, `clearance` and `rebound` for motion and
walls, or `closing`, `impulse`, `correction` and `shift` for contact. For
links, `rope` combines the two radial components and `project` computes a
correction for length or rate (`freeA` and `freeB` are 1 for free bodies,
0 for prescribed ones). `Physics2D.constrained` proves the isolated scalar
correction reaches its target, before guide stops or other constraints. A law
name is not a proof of a slide's conclusion. Write a companion `<slide-id>.lean`
that imports `Physics2D`, states the assumptions and proves the claim using
`stepAxis` for independent axes or `resolve` for contact. Follow
[the Lean guide](lean.md) and the [gravity](sim/examples/deck/gravity.lean),
[collision](sim/examples/deck/collision.lean) and [link](sim/examples/deck/links.lean) proofs. The reference uses
exact rational arithmetic. Geometry supplies contact distances and normals;
the proofs do not verify `Math.hypot`, floating-point rounding error, collision
detection or the ordering of multiple contacts.

Lean 4 is for authoring only. From the skill directory, compile the shared
module outside the deck, then check a companion:

```sh
export LEAN_PATH="$(mktemp -d)"
(cd sim && lean -o "$LEAN_PATH/Physics2D.olean" Physics2D.lean)
lean sim/examples/deck/gravity.lean
lean sim/examples/deck/collision.lean
lean sim/examples/deck/links.lean
```

After changing a law, rebuild the module and run
`lean --run sim/GeneratePhysics.lean`. Replace the generated block in
`engine/physics2d.js` (from the marker through `const laws`) with its output.
`node --test sim/physics2d.lean.test.mjs` checks both proofs and detects stale
generated code when Lean is installed. The scaffold does not ship Lean sources
or compiled modules to the deck.

## Authoring a model

A model is a classic worker script that calls `CracktroSim.simulator(def)` once.
The host injects `CracktroSim`; models do not import anything.

A model is always its own file, never code inside a slide. `model` is the URL
of a same-origin `.js` file. `create` refuses a function, and it refuses a
cross-origin, `blob:`, `data:` or non-`.js` URL, with `INVALID_ARGUMENT`. The
worker is `sim.js` itself, started with `new Worker(<sim.js URL>)`. Its first
frame names the model file, which it checks again and loads with
`importScripts`. Nothing is built from strings, so a deck can serve a
Content-Security-Policy of `worker-src 'self'` with no `blob:`. Put the file in
the deck folder, beside the slide or under `assets/`, and resolve it from the
slide script: `new URL("../assets/sim/queue.js", document.currentScript.src).href`.
Capture this **at file load**, not later in `build` or `enter`. Start from
[a working worker](sim/work-queue.js); the following is a schema sketch,
not an implementation of its scheduling rules.

```js
/* global CracktroSim */
// Illustrative M/M/1 queue. Assumptions: Poisson arrivals, exponential service.
CracktroSim.simulator({
  service: "talk.sim.v1.Queue",          // fully qualified gRPC service name
  model: "discrete-event",               // fixed-step | discrete-event | event-driven | monte-carlo
  capabilities: { deterministic: true, checkpointing: true, backwardSeek: true, replay: true },
  types: {                               // proto3 messages: field: [number, type, label?]
    Config: { rate: [1, "double"], trace: [2, "string"] },
    State: { queued: [1, "uint32"], served: [2, "uint32"], history: [3, "uint32", "repeated"] },
    InjectRequest: { count: [1, "uint32"] },
    InjectResponse: { queued: [1, "uint32"] },
  },
  enums: { Phase: ["PHASE_UNSPECIFIED", "IDLE", "BUSY"] },  // optional
  config: "Config",
  state: "State",

  async init(config, ctx) { /* acquire data, build internal state */ return internal; },
  peek(internal, ctx) { return nextEventTime; },            // discrete-event only; null = nothing scheduled
  step(internal, ctx) { /* advance one step */ return newTime; },
  publicState(internal, at) { return { queued, served, history }; },
  checkpoint: internal => structuredClone(internal),         // required when checkpointing
  restore: data => structuredClone(data),
  dispose(internal) { /* close handles, abort fetches */ },

  commands: {
    Inject: {
      request: "InjectRequest", response: "InjectResponse",
      handle(internal, req, ctx) { /* mutate */ return { queued }; },
      // when: ["RUNNING", "PAUSED"],  // statuses that accept it (default: any live status)
      // readonly: true,               // a pure query: not journaled for replay
    },
  },

  dt: 1, speed: 1, sliceMs: 8, publishHz: 30, checkpointEvery: 64, maxCheckpoints: 32,
});
```

### Reader inputs

Give the reader a lever. Declare one `input` message and describe each field in
`inputs`; the client renders matching controls and sends them through the
standard `Input` RPC, so slides need no domain command for a slider or button.

```js
types: { Input: { agents: [1, "uint32"], burst: [2, "uint32"] } },
input: "Input",
inputs: {
  agents: { label: "Agents", min: 1, max: 8, default: 1 },                   // number → RANGE slider
  burst: { label: "Send 10 issues", trigger: true, min: 1, max: 50, default: 10 }, // trigger → button
  // bool → TOGGLE checkbox; enum → CHOICE select. Optional: step, unit, help,
  // control (presentation hint for the knob kit, see "Knob control kit").
},
onInput(internal, values, ctx) { /* apply only the fields present */ },
```

- Every field of the input message needs an `inputs` entry. Fields are scalar
  numbers, `bool` or an enum; they are made `optional` so a request carries only
  what changed. A number needs `min < max`; values outside are refused with
  `OUT_OF_RANGE`.
- Persistent values (not `trigger`) start at their `default` after every `init`
  (including `Reset` and replay) and are published in each snapshot's `inputs`.
  Triggers are one-shot events and are not stored.
- Inputs are journaled like commands, so a backward seek reproduces them.
- `onInput` may return an object to merge into the published `inputs`.

Field types: `double`, `float`, `int32`, `uint32`, `int64`, `uint64`, `bool`,
`string`, `bytes`, a message name, an enum name, or `google.protobuf.Any`.
Labels: `repeated` or `optional`; maps are not supported (use a repeated
message). Unknown fields
and wrong types are rejected in both directions with `INVALID_ARGUMENT`.

### Internal versus public state

`init` returns the *internal* state: event lists, buffers, indexes, anything the
model needs. Only `publicState(internal, at)` is published, and it must match the
declared `State` message. Keep it small (tens of fields, short arrays):
snapshots are always complete, never patches.

### Acquiring data

Do it in `init`, inside the worker: `fetch()` a trace or JSONL file, parse it, and
index it. Pass URLs or small inline text through `config`. Check
`ctx.token` (`ctx.token.throwIfCancelled()`) between chunks so a slide that is left
during loading cancels the download and parse. Throwing from `init` fails the
Initialize call with a structured error.

### The clock

Logical time is independent of wall-clock time and of the frame rate. `ctx.time`
and `ctx.step` are the current position. The `model` field selects how `Start`
advances it:

| Model | Next time | Typical use |
|---|---|---|
| `fixed-step` | `time + dt` | Physics, tick-based systems |
| `discrete-event` | `peek()` (next scheduled event); the clock jumps to it | Queues, schedulers, trace replay |
| `event-driven` | Only on `Step` or commands; `Start` does not free-run past `peek()` | Protocol state machines driven by the presenter |
| `monte-carlo` | `time + dt`; one step is one batch of samples | Estimators, sampling |

`step` may return the new time (it must not go backwards), `undefined` (use the
default), or `false` (the run is `COMPLETED`). At `speed` 1, one logical unit is
one wall second. `SetSpeed` accepts any positive value, including `Infinity`
(run as fast as the slice budget allows). `capabilities.maxSpeed` caps it.

`Step(count)` and `Seek({time} | {step})` work while paused. Both return the
position actually reached. `Seek` also returns `exact`, `reproducible` and a
`reason`, for example when an event-driven model has nothing scheduled, a run
completes first, or a forward-only model is asked to go back.

### Capabilities

Declare only what the model really supports. Nothing is required.

| Capability | Meaning | Host behaviour |
|---|---|---|
| `deterministic` | Same seed + same commands give the same states | Seek reports `reproducible: true` |
| `checkpointing` | `checkpoint`/`restore` provided | Checkpoint every `checkpointEvery` steps, keeping at most `maxCheckpoints` |
| `backwardSeek` | Seeking to an earlier position is allowed | Restore the nearest earlier checkpoint (or re-init) and roll forward |
| `replay` | Commands are journaled with their positions | Mutating commands are re-applied at the same positions when rolling forward |

Randomness must come from `ctx.random()` (a seeded PRNG) for deterministic models.
Nondeterministic models are fine: leave `deterministic` off, and the host reports
that a seek may land on different state.

### Cancelable computation

Long steps must cooperate. The host runs steps in slices of `sliceMs` and yields
to the message loop between slices, so `Pause`, `Cancel`, `Dispose` and deadlines
get through. Inside a long step:

```js
async step(s, ctx) {
  for (let i = 0; i < s.batch; i++) {
    sample(s, ctx.random);
    if ((i & 0xffff) === 0 && ctx.shouldYield()) await ctx.yield(); // throws if cancelled
  }
}
```

`ctx.token` is the cancellation token for the run and the current call
(`cancelled`, `reason`, `onCancel(fn)`, `throwIfCancelled()`). A model that never
yields is still bounded: when its slide is left, the worker is terminated after
`closeTimeout` (default 250 ms).

## Consuming a simulator from a slide

Wrap the slide object with `CracktroSim.attach`. Its simulators are created when the
slide enters and closed when it leaves. The slide's own `enter`/`leave` hooks still
run. For example, copy `sim/work-queue.js` to `<deck>/sim/work-queue.js`,
scaffold with `--with sim` and register this in `<deck>/deck/queue.js`:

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

Use `ready` to wire controls and `onFrame` for drawing. After asynchronous
UI setup, check `slide.sims.sims?.q === q` before updating a visit. Close
panel/slider listeners in `leave`; let `attach` close the workers.
Reserve `CracktroSim.create(options)` for non-slide hosts such as Node tests
and call `close()` yourself.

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
| `knob(name, opts)`, `band([low, high], opts)`, `panel(layout?, opts)` | Hardware-style controls from `knobs.js` (after `await CracktroSim.knobs()`); see "Knob control kit" |
| `inspect()`, `stats()` | Worker-side and client-side diagnostics |
| `close({timeout})` | Cooperative dispose, then terminate after the deadline |

`create` options: `name`, `slide`, `model` (same-origin `.js` URL) or `worker` (a factory),
`config`, `seed`, `timeout` (default deadline per call), `initTimeout`,
`closeTimeout`, `delivery`, `record`, `recordLimit`, `onError`.

Bindings are renderer-neutral: `onFrame` and `subscribe` give plain objects that
DOM, SVG, Canvas or WebGL code can consume. Keep animation in CSS or existing
slide mechanics; the simulator only supplies numbers.

### Synchronized groups

Use `attach(slide, { sims, sync: true, ready })` to compare fixed-step models
at the same logical instant. Each must declare `dt` equal to `1 / rate` for a
positive integer rate (default 1 Hz). The group clock ticks at the greatest
common divisor of those rates. Two traffic workers pair every step at 100 Hz.
A 100 Hz PDE and 60 Hz physics worker pair at 20 Hz: each tick advances them
by five and three steps respectively, without changing either solver.

`ready(sims, slide, clock)` runs after all initial snapshots arrive. The same
clock is available as `slide.sims.clock` during the visit. The group starts
automatically unless `autostart: false`. For manual playback:

```js
await clock.pause();           // finish the in-flight checkpoint, if any
await clock.seek(clock.hz);    // one logical second from the start
await clock.step();            // one more common checkpoint
clock.start();                 // resume from there
```

`clock.position` gives `{ step, time }` in group ticks and logical seconds.
`seek(step)` and `step(count = 1)` take integer ticks, not seconds. Await each
move before starting another. Rewinding requires backward seek on every member.
The workers never start independent playback; use the group clock instead of
member playback, speed or reset controls. Model commands remain per worker.

`clock.onFrame((snapshots, position) => ...)` returns an unsubscribe function.
It delivers the newest complete set, keyed by simulator name, at most once per
animation frame. Member `onFrame` and `bind` use that same set. `latest()` and
`subscribe` still expose individual deliveries and can be ahead of the group.
Only one move runs at a time: slow workers slow the group rather than building
a backlog. A move resolves when all snapshots match, before the next paint.

Closing a member closes the group. An incompatible model, worker failure,
unreachable checkpoint or missing snapshot stops the group, closes its workers
and reports the error to the attachment's `onError`. The snapshot deadline is
the longest member RPC timeout (default five seconds). Leaving and re-entering
creates a fresh group.

### Showing the math behind a live number

Give each derived metric a "Show the math" button with `CracktroDeck.explain`.
It opens the Show evidence panel with formulas rendered as native MathML (no
library). Use `steps` to interleave explanatory paragraphs and formulas in a
reader-friendly, result-first order: answer and meaning, variable definitions
and assumptions, general formula, substitution, then interpretation and
limitations. A step has explanatory `text` and optional `math`; `steps` may be
an array or a function returning one. Functions run when the panel opens, so
they can use the current values from `latest()`. Formulas use a monospace font
at the same size as the explanation text, on a separate background. Long
explanations scroll below the title and Close button:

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

For backward compatibility, `math` plus `text` still renders all formulas above
one explanatory paragraph. Use `steps` when prose and equations should be
interleaved. Backtick-delimited variable names in explanation text render as
inline code; other Markdown is treated as plain text.

The subset covers `a/b` fractions, `x_i`/`x^2` scripts, `sqrt(...)`,
`sum_(i=1)^n` and `prod`, Greek letter aliases, `*` (⋅), `xx`, `<=`, `>=`,
`!=`, `~~`, `->`, `=>`, `oo`, and `"quoted text"`; malformed input throws.
Prefer descriptive variable names over Greek symbols, and explain each
variable, its units, and the practical meaning of the result in plain language.
In explanation text, wrap variable names in Markdown-style single-backtick
inline code spans; the evidence panel renders these as code without interpreting
any other Markdown.
For authored simulator formulas, use Lean 4 to formalize and prove the relevant
mathematical claims as required by the
[simulation authoring prompt](simulation/SKILL.md): encode the model's `step`
rule and each threshold or formula shown in the explanation, then check the
proof per [Verify slide math with Lean](lean.md). Lean is not a runtime
dependency.
`CracktroDeck.math(src, {display})` returns the bare `<math>` element, and
`aw` node tooltips accept `math` alongside `text`.

### Slider-first experiment

The `sim-capacity` slide in `sim/example.js` is a complete range-control example.
It puts a labelled native slider above a comparison derived from generated
model data (label the visualization `SYNTHETIC`), with a large
value, filled track, numbered stops, keyboard hint, and a summary and meters
drawn from the same snapshot. Its model declares the bounds, step, and default;
`slider()` creates the range input and synchronizes its formatted readout and
tick labels, while reusing `control()` for edits, bound reflection, and keyboard
navigation protection. The unstyled component exposes `.cr-sim-slider`,
`.cr-sim-slider-label`, `.cr-sim-slider-input`, `.cr-sim-slider-value`,
`.cr-sim-slider-hint`, `.cr-sim-slider-ticks`, and `.cr-sim-slider-tick` for
deck-specific styling. It shows every stop for ranges up to 20 steps and only
the endpoints for wider ranges; set `ticks: false` to omit them. Pass
`className`, `format`, and `hint` to customize it, and call its `close()` if
removing it before the simulator closes.

The slider stays disabled while the worker loads. The slide opens a fresh worker
on entry, unwires the control and closes the worker on exit, and ignores stale
asynchronous callbacks. If initialization or the worker fails, it hides the
results and explains how to retry, including restarting a local preview server.
For other models, adapt the labels, tick formatting, visualization, and summary to
the declared inputs and the model's actual assumptions.

### Knob control kit

`engine/knobs.js` (`window.CracktroKnobs`) is a hardware-style control kit modelled
on the githubnext.com control panel: a dark enclosure with a speaker grille,
rows separated by dividers, spaced uppercase mono labels and lit accents. It
is themed by the deck (accent `--ac`/`--ac2` of the slide group, `--mono`
labels, a light variant under `data-scheme="light"`), respects
`prefers-reduced-motion`, and builds its DOM without markup strings.

| Control | Fits | Mechanics |
|---|---|---|
| `knob` | `RANGE`, `CHOICE` | Rotary, −135° to 135°, lit tick ring; with `choices` it clicks through detents and shows the end labels; `size: "sm"` |
| `dial` | `RANGE` | Knob with a coloured ring: `ring: "level"` (lit arc) or `"spectrum"` (hue ring, readout swatch) |
| `fader` | `RANGE` | Ribbed jog strip that scrolls with the value, plus a fill meter |
| `band` | two `RANGE`s | Two thumbs over a gradient (visible spectrum by default); thumbs never cross |
| `switch` | `TOGGLE`, `CHOICE` | Segmented switch with an LED above each position; options may carry an `icon` |
| `button` | `TRIGGER` | Round push button with an icon (`reset`, `play`, `pause`, `bolt`, `sun`, `moon`) |
| `panel` | layout | The enclosure: `rows` of controls, optional `title`, `grille: false` |

Every control is focusable and keyboard operable (arrows, PageUp/PageDown,
Home/End; Space/Enter on switches), exposes `role="slider"` or
`role="radiogroup"` with value text, keeps its own keys from deck navigation,
and is pointer operable. Dragging a knob points it at the mouse (swinging
through the dead zone at the bottom pins the nearer end rather than jumping
across; `drag: "linear"` turns by drag distance instead); a click left or right
of a knob's centre steps one tick down or up (`clickStep: false` turns that
off). Faders and bands drag sideways. Double-click a knob, fader
or band to restore its default. Each returns `{ el, value, default, set(v,
{silent}), on(fn), editing(), disable(), close() }`.

Controls sound like the parts they model, through the deck's own sound (so
they stay silent while the deck is muted, embedded or in the presenter view):
a knob clicks through detents, a stepped knob ratchets, a fader rubs with a
pitch that follows its position, a band thumb slides, a switch snaps, a button
clacks, and pushing past either end bumps a dull stop. Only user edits sound,
never values reflected from the model. `sound: false` silences one control; a
skin or `synth({ ui })` can replace any of the `knob`, `dial`, `fader`, `band`,
`switch`, `button` and `stop` kinds.

A model can suggest a control per input with `control`: `slider`, `knob`,
`dial` or `fader` for `RANGE`; `checkbox` or `switch` for `TOGGLE`; `select`,
`knob` or `switch` for `CHOICE`; `button` for `TRIGGER`. Other values are
refused with `INVALID_ARGUMENT`. The hint travels in `InputDescriptor.control`;
the slide may override it with `as`. Without a hint, numbers render as knobs,
toggles as switches, triggers as buttons, and enums as a switch up to three
choices or a stepped knob above.

```js
await sim.ready;
await CracktroSim.knobs();                           // loads knobs.js beside sim.js once
const panel = sim.panel([
  ["clouds", { name: "style", size: "sm" }, "hue"],  // names or { name, ...options }
  [{ band: ["low", "high"], label: "Visible spectrum" }, "stars"],
  [{ name: "night", options: [{ value: false, label: "day", icon: "sun" }, { value: true, label: "night", icon: "moon" }] }],
], { title: "Sky" });                                // adds a RESET button unless reset: false
stage.append(panel.el);
// on exit: panel.close() (the simulator's close also stops delivery)
```

`sim.knob(name, opts)` and `sim.band([low, high], opts)` build single wired
controls. Wired controls send edits through `input()` (coalesced latest-wins),
reflect `snapshot.inputs` back when the reader is not mid-edit, and the panel's
RESET sends every declared default. The kit also works without a simulator:
`CracktroKnobs.knob({ label, min, max, value }).on(v => …)`. The `sim-sky` slide
in `sim/example.js` uses every control.

## Protocol

The contract is a strict gRPC service, `cracktro.sim.v1.Simulator`, generated to
`engine/sim.proto` (`node -e` with `CracktroSim.toProto` regenerates it; a test
fails if it drifts). Unary methods: `Initialize`, `Start`, `Pause`, `Resume`,
`Reset`, `Step`, `Seek`, `SetSpeed`, `Cancel`, `Dispose`, `Inspect`, `Input`.
Server-streaming: `WatchState`. `Initialize` returns the model's `inputType` and
`inputs` (`InputDescriptor`: name, label, kind `RANGE`/`TOGGLE`/`CHOICE`/`TRIGGER`,
min, max, step, default, unit, help, choices, control); `Input` carries the values as
`google.protobuf.Any` and returns what was `applied`. Models without an input
answer `UNIMPLEMENTED`. Each model's domain methods form a second service
(its `service` name), described in `InitializeResponse.descriptor` as `.proto`
text.

Every `StateSnapshot` carries `instanceId`, `runId`, a monotonic `sequence`, the
`position` (logical `time` and `step`), `status`, the complete `state` as
`google.protobuf.Any`, plus `coalesced`, `dropped` and `computeMs`.

### Wire format

The transport is local `postMessage`, and **every frame is JSON text**:

```json
{"cs":1,"k":"call","id":7,"m":"/cracktro.sim.v1.Simulator/Seek","t":2000,"p":{"step":"40"}}
```

| Kind `k` | Direction | Fields |
|---|---|---|
| `call` | client → worker | `id` correlation, `m` full method path, `t` deadline in ms, `p` request |
| `msg` | worker → client | `id`, `p` response or stream message |
| `end` | worker → client | `id`, `s` status code and message (OK ends a stream) |
| `cancel` | client → worker | `id` |
| `ack` | client → worker | `id`, `n` stream credits |
| `load` | client → worker | First frame: `file`, the same-origin model URL the worker imports |
| `fatal`, `ready` | worker → client | Worker-level failure; bootstrap complete |

Payloads use the proto3 JSON mapping: lowerCamel field names, 64-bit integers
as decimal strings, enums by name, `bytes` as base64, non-finite doubles as
`"NaN"`/`"Infinity"`, and `Any` as `{"@type": "type.googleapis.com/pkg.Type", ...}`.
There is no binary encoding, no structured-clone objects and no transferables.

Differences from standard gRPC: there is no HTTP/2, no headers, trailers or
metadata, no compression, and no wire compatibility with gRPC clients. Deadlines
are relative milliseconds. Status codes and names are gRPC's (`INVALID_ARGUMENT`,
`DEADLINE_EXCEEDED`, `CANCELLED`, `FAILED_PRECONDITION`, `UNAVAILABLE`,
`INTERNAL`, …) and surface as `SimError` with `code`, `codeName` and `method`.
Flow control is credit-based `ack` frames rather than HTTP/2 windows.

### Backpressure

`WatchState` is credit-based. The client grants a `window` of credits and
re-grants them only after its consumer has run. While no credit is available, the
worker keeps only the newest snapshot (`coalesce`, the default) and counts the
rest in `coalesced`. With `delivery: {mode: "queue", maxQueue}`, the client
keeps up to `maxQueue` snapshots and counts overflow in `dropped`. `maxRateHz`
caps the delivery rate. Memory stays bounded in both modes.

## Lifecycle guarantees

- A simulator is initialized when its slide enters. Playback starts by default;
  set `autostart: false` to drive it with inputs, commands, `step` or `start`.
- On leave, the runtime requests `Dispose`, waits at most `closeTimeout`
  and terminates each worker.
- Snapshots and responses carrying an old `runId` (from before a Reset, or from a
  previous visit) are discarded and counted as `stale`.
- Rapid navigation is safe: leaving during Initialize cancels it, and re-entering
  creates a new instance rather than reviving the old one.
- Errors stay local to the simulator or its opt-in synchronized group; unrelated
  simulators and the deck continue running.

## Diagnostics

`CracktroSim.diagnostics()` lists every live instance with its locator
`<slideId>/<name>@step=N`, status, position, RPC counts and durations,
compute time, snapshot sizes and rate, coalesced/dropped counts, and termination
events. `verify/diagnose.mjs` snapshots include the same list under
`simulators` (see `diagnose.md`).

- `CracktroSim.find("slide/name")` returns a handle; `CracktroSim.goto("slide/name@step=40")` navigates to the
  slide and seeks it.
- `CracktroSim.instrument(true)` (or the debug logger's `cracktro:sim:rpc` /
  `cracktro:sim:snap` namespaces) turns on the per-call log and snapshot size tracking. They are off
  by default.
- Perf markers: while instrumented, the client records User Timing measures
  named `cracktro-sim <slide/name> <Method>` for each RPC and
  `cracktro-sim <slide/name> frame` for frame callbacks. A simulator created while
  instrumented (or with `marks: true`) also measures `cracktro-sim <service> init`,
  `slice` (detail: steps, time) and `input` inside the worker. View them in the
  DevTools Performance panel's Timings track, or read
  `performance.getEntriesByType("measure")`.
- `record: true` with `recordLimit: N` keeps a bounded log of commands and
  snapshots in the worker, which `inspect()` returns, for debugging
  nondeterministic runs.

## Testing

Test models in Node with the same worker protocol. For example, from the
skill directory in a Node ES module:

```js
import assert from "node:assert/strict";
import { CracktroSim, nodeWorker } from "./sim.mjs";
const sim = CracktroSim.create({ name: "q", worker: nodeWorker("sim/work-queue.js"), seed: 7 });
try {
  await sim.ready;
  await sim.commands.Inject({ count: 8 });
  assert.equal((await sim.step(10)).position.step, 10);
} finally {
  await sim.close();
}
```

Cover the domain RPCs, a seek (and its `reason` when it cannot be exact), and,
for deterministic models, the same state after a backward seek. Also check that
`close()` finishes promptly while a long step is running. See
`engine/sim.test.mjs` for contract, clock, cancellation, deadline, backpressure
and cleanup tests. `engine/sim.browser.test.mjs` checks the slide lifecycle in
Chrome and benchmarks main-thread responsiveness with three heavy simulators
(see `perf.md` for browser prerequisites).

## Performance and limitations

- Snapshots are full JSON frames. Keep public state at a few KB; tens of KB at
  30 Hz is noticeable. Use `publishHz` or `maxRateHz` to slow the rate.
- The host slices computation at `sliceMs` (8 ms). A step that never yields
  delays control messages until it returns, and only termination stops it.
- Backward seek without checkpoints replays from the start, which can be slow for
  long runs. Checkpoints cost one `structuredClone` of the internal state each.
- Models are classic scripts loaded with `importScripts`; ES module workers are
  not supported. Model files must be same-origin `.js` files; functions,
  cross-origin, `blob:` and `data:` models are refused.
- Each simulator is a separate OS thread. A handful per slide is fine; dozens are
  not.
