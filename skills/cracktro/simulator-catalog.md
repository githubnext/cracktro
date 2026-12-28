---
keywords: simulator catalog, model selection, clock, replay, reference models, stock and flow, phase portraits
---

# Simulator model catalog

Design the slide first with [simulation/SKILL.md](simulation/SKILL.md).

## Model catalog

Compare [other engines and stills](adventure-engines.md) for the band's discovery.
For tested settings and recipes, search the [metaphor catalog](metaphors.md#find-a-metaphor).

- Search by **cause** and **observable**, not domain.
- Tune built-in parameters/labels or reuse reference worker. Don't clone logic.
  Missing state, transitions or controls → [write a model](simulator-authoring.md#authoring-a-model).
- Example: "adding CI capacity moves the bottleneck to review" → **pipeline** (stage one must feed
  stage two), not the work queue or runner slider. The starter's Preparation stage plays CI; for
  literal CI labels use the [CI configuration](simulator-engineering.md#discrete-event-pipelines).

**Phase portraits and regime changes:** [CracktroDynamics](dynamics.md)
(`--with phase`) analyzes [reviewed models](dynamics/models.md) or traces
of accepted snapshots. A queue history supports a path, not arrows at
unvisited states. Compare [story recipes](dynamics/recipes.md) and the
[worked deck](dynamics/examples/index.html). For aggregate stocks, flows
and delays use the **System dynamics** worker below (`--with dynamics`).

**Run the examples.** Set `SKILL_DIR` to the absolute installed skill directory; from a consuming
checkout use an empty preview directory (the scaffold preserves existing talk files):

```sh
node "$SKILL_DIR/scaffold.mjs" --dir talk --title "Simulation lab" --with pipeline
node "$SKILL_DIR/serve.mjs" --dir talk --port 0
```

- **Starter**: open `#feature-simulation` or `#feature-uas-explorer`. On the former, wait for
  preparation to queue, press Right twice (1 → 2 → 4 agents): preparation drains, review grows.
  `CracktroSim.find("feature-simulation/queue")` is a `RUNNING` handle with
  `latest().state.stages`, and `null` after leaving the slide.
- **Examples**: [sim/example.js](sim/example.js) registers five teaching slides. Run
  `node --test "$SKILL_DIR/engine/sim.browser.test.mjs"` with Chrome, or copy `sim/example.js`
  plus `capacity.js`, `sky.js`, `handshake.js`, `monte-carlo.js` into `talk/sim/` and, for this
  preview only, add `<script type="module" src="./sim/example.js"></script>` before `deck.js` in
  `talk/index.html`. In a real deck adapt one registration into `deck/<id>.js` and resolve its
  worker URL [at script load](simulator-slides.md#consuming-a-simulator-from-a-slide).
- **Engineering**: press Down from `#feature-simulation`, or serve the
  [engineering lab](simulator-engineering.md#engineering-lab).
- **Lab**: serve the [motion lab](simulator-physics.md#try-the-motion-lab). **Node**: `node --test`
  the linked test from the skill directory (real worker threads, no deck).

`--with` names scaffold modules (each includes `sim`), not page scripts. **Copy** means the
scaffold does not ship that reference worker: copy the linked file to `<deck>/sim/`. Examples are
illustrative, not measured rates or forecasts.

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
| **Variational inference** · ELBO, BBVI, score-function gradients, control variates, reparameterization | [Fit a mean-field Gaussian](sim/variational.md) with several estimators on shared draws; compare gradient variance and the fitted spread, not wall-clock speed. | `CracktroSim.variational(config)` → [variational.js](engine/variational.js), `--with variational` | Node [estimator comparison](engine/variational.test.mjs) |
| **Build → Test** · bursts, backlog, draining | Watch one stage feed another after a shock. One job every two seconds; press Right twice for two `Inject` bursts of eight. | `CracktroSim.pipeline(config)`, `--with pipeline` | Examples `#sim-work-queue` (despite the ID, not M/M/c) |
| **Work queue** · M/M/c, wait, utilization, contention | One shared queue with Poisson arrivals and exponential service. Use a seed; vary `workers` between runs or call `Inject` and step. Rates are illustrative. | Copy [sim/work-queue.js](sim/work-queue.js), `--with sim` | [Attach example](simulator-slides.md#consuming-a-simulator-from-a-slide); Node [queue and journal tests](engine/sim.test.mjs) |
| **Handshake** · protocol, TCP, packet loss, retries, timeout | Explain peer transitions one event at a time. Simplified open/close with fixed timeout, not a TCP stack. `Connect`, then `step()`; `DropNext` forces loss. | Copy [sim/handshake.js](sim/handshake.js), `--with sim` | Examples `#sim-handshake`, Right to connect and advance |
| **Monte Carlo π reference** · sampling, parallel workers | Compare three independent estimates and standard errors as uniform random samples accumulate. `batch` controls work per step; not reproducible. | Copy [sim/monte-carlo.js](sim/monte-carlo.js), `--with sim` | Examples `#sim-monte-carlo`, watch sample counts rise |
| **1D PDE** · heat, diffusion, advection, reaction, conservation | Follow a pulse or coupled fields along a line. Choose the boundary and coefficients; inspect cell averages and integral, not an exact continuum solution. | `CracktroSim.pde1d({ cells, fields })` → [pde1d.js](engine/pde1d.js), `--with pde1d` | [Heat slide](simulator-pde.md#declarative-1d-pdes); Node [heat pulse](engine/pde1d.test.mjs) |
| **Traffic** · road congestion, ramps, metering, throughput | Compare free and metered ramps under the same seeded arrivals. The illustrative density/momentum law models flow, not individual cars. | `CracktroSim.pde1d({ cells, traffic })`, `--with pde1d` | [Paired roads](simulator-pde.md#traffic-comparison); Node [synchronized traffic](engine/sim.test.mjs) |
| **2D physics** · gravity, fall, independent axes | Double horizontal speed and compare landing times under uniform gravity. | [physics2d.js](engine/physics2d.js) as [model URL](simulator-physics.md#2d-physics), `--with physics2d` | Lab [#gravity](sim/examples/deck/gravity.js) |
| **2D physics** · collision, impulse, rebound | Compare equal circles with a free versus pinned target. | [physics2d.js](engine/physics2d.js) as [model URL](simulator-physics.md#2d-physics), `--with physics2d` | Lab [#collision](sim/examples/deck/collision.js) |
| **2D physics** · links, joints, pulley, constraint | Switch a rigid rod to a taut, frictionless rope and predict the direction of motion. | [physics2d.js](engine/physics2d.js) as [model URL](simulator-physics.md#2d-physics), `--with physics2d` | Lab [#links](sim/examples/deck/links.js) |
| **UAS replay** · agent session, trace, fan-out, context, cost | Inspect recorded events at a shared cursor, not hypothetical execution. The starter's five-agent JSONL is synthetic. | [CracktroUASExplorer.slide({ sources })](uas-explorer.md) attaches [uas.js](engine/uas.js); `--with uas`, or `--with uas-demo` for the fixture | Starter [#feature-uas-explorer](starter/deck/feature-uas-explorer.js), Right changes perspective |
| **Runner capacity** · slots, peak waiting, staggering, slider | Compare eight equal jobs at once with two batches of four, no carryover. Increase `slots` from 3 to 4: only the fixed batch still queues. | Copy [sim/capacity.js](sim/capacity.js), `--with sim` | Examples `#sim-capacity`, [native slider](simulator-slides.md#slider-first-experiment) |
| **Sky** · knobs, dial, fader, switch, reset | Demonstrate input binding, not weather. Night reveals the selected star intensity; hue and clouds style the view. Style and spectrum demonstrate controls only. | Copy [sim/sky.js](sim/sky.js), `--with sim`; `await CracktroSim.knobs()` then `sky.panel(...)` | Examples `#sim-sky`, select night then reset |
## Clock and replay

All slide examples use `CracktroSim.attach` (fresh worker on entry, disposed on leave).
Independent workers on one slide are not synchronized;
[synchronized comparisons](simulator-slides.md#synchronized-groups) need fixed integer rates.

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

Input-only → `READY`, empty `step()`. Worker computes; slide renders snapshots.
Never drive models from `tick()`, timers or drawing loops.
