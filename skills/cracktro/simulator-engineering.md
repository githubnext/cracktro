# Engineering simulators: pipelines, agents, dynamics, Monte Carlo

Load to configure `CracktroSim.pipeline`, `agents`, `dynamics` or `monteCarlo`. Each factory
returns options for `create` or one entry of `attach`'s `sims`. Load only `sim.js` on the page;
the scaffold detects the factory or worker name, and `--with <name>` also copies `sim`.

## Discrete-event pipelines

```js
const flow = CracktroSim.pipeline({
  arrivalInterval: 1,
  stages: [
    { name: "CI", serviceTime: 2 },
    { name: "Review", serviceTime: 3, workers: 2 },
    { name: "Merge", serviceTime: 0.5 },
  ],
});
// In attach({ ... }, { sims: { flow }, ready({ flow }) { ... } }), wire controls to:
// await flow.call("SetWorkers", { name: "CI", workers: 3 });
// await flow.call("Inject", { count: 8 });
```

- Ask where work piles up after adding CI workers. Draw `state.stages` in order: `name`, `queued`
  (waiting), `busy` (in service), `workers` (capacity), `completed` (departures). Compare
  `state.arrived` with `state.completed` (last-stage departures).
- Commands return the new state and replay on backward seek then forward playback.
- **Illustrative**, not measured CI performance: identical jobs visit 1–32 uniquely named stages in
  order; unlimited waiting space; service time fixed at dispatch; instant transfers.
- `workers` defaults to 1 (0–1024). Lowering capacity lets active jobs finish; zero stops new
  starts; raising it starts waiting jobs immediately.
- Times are seconds (0.001–86400), rounded to microseconds. Periodic arrivals begin after one
  `arrivalInterval`; omit it for `Inject`-only. One step processes all events at the next timestamp.
- `SetTiming { arrivalInterval: 2 }` schedules the next arrival 2 s from now and every 2 s after;
  `SetTiming { name: "CI", serviceTime: 1 }` changes future starts without moving active deadlines.

### Workflow graphs

Use `CracktroSim.pipeline({ graph: { entry, nodes, arrival } })` **instead of** `stages` and
`arrivalInterval`. See the [factory configuration](starter/deck/workflow.js) and
[worker tests](engine/pipeline.test.mjs).

- `arrival`: distribution of interarrival **seconds**; omit for manual arrivals.
- Node: `service` duration distribution, `workers` (default 1), `capacity` (waiting + occupied,
  default 1024), `next` (successor names; omit to exit). ≤ 32 reachable nodes, ≤ 8 successors
  each; forward edges acyclic.
- `routing` picks one successor: `roundRobin` (default), uniform `random`, or `shortest` (prefer
  room, then lowest total depth, then declaration order). Paths may merge. `all` forks to **every**
  successor atomically; set `join` to the downstream node all paths reach (only the last sibling
  enters it). No nested fork, retry or early exit before the join.
- `retry: { to: "Implement", p: 0.3, limit: 2 }` is checked before routing; `limit` (1–32) counts
  retries per job at this node; the next failure ends the job. Retry transfers wait outside node
  capacities (no upstream deadlock); other blocked transfers keep the worker.
- `Inject`: ≤ 1024 jobs, optional signed `priority` (higher first, FIFO ties, no preemption;
  automatic arrivals are 0). A full entry or 1024 live jobs rejects excess. `SetWorkers` resizes;
  `SetTiming` replaces the selected distribution with a constant.
- Read: `arrived` (includes `rejected`), `completed` (successful jobs, not branches), `throughput`
  (successes per elapsed second), `meanLatency` (seconds, including retries), `failed`, `retries`,
  `pendingRetries`; per stage `queued`, `blocked`, `meanWait` (seconds per start), `utilization`
  (occupied worker-time incl. blocked work ÷ available worker-time incl. retiring workers).

### Checking the pipeline with TLC

From the skill directory, with Java and the TLA+ tools jar:

```sh
node --test engine/pipeline.test.mjs
cd engine
java -cp /path/to/tla2tools.jar tlc2.TLC Pipeline
java -cp /path/to/tla2tools.jar tlc2.TLC Workflow
```

- `Pipeline.tla`: job conservation per stage, dispatch whenever capacity is free, in-flight
  deadlines preserved across resizing. `Pipeline.cfg`: six 1 s ticks, service times 1–2 s, arrivals
  every 2 s, ≤ 2 injected jobs, 0–2 workers per stage; the worker test runs one such schedule with
  pause and replay. Bounded, fixed timings only: not `SetTiming`,
  the JavaScript, or arbitrary configs.
- [Workflow.tla](engine/Workflow.tla): all interleavings for two jobs, two parallel checks, ≤ 2
  retries each; checks one phase per job, consistent branch counts, retry limits. Timing and
  capacity are covered by worker tests.

## Engineering lab

- In the full starter, press **↓** on `#feature-simulation` for `#workflow`, `#agents`,
  `#dynamics`, `#experiments`; **→** resumes the talk. Or serve the
  [four-slide deck](sim/lab/index.html):

  ```sh
  node "$SKILL_DIR/serve.mjs" --dir "$SKILL_DIR/sim/lab" --serve "$SKILL_DIR" --port 0
  ```

- Advance with Enter, then **Rewind to start** and repeat. Assumptions are illustrative, not
  forecasts.
- The [slide helper](starter/sim-lab.js) uses `attach`, `autostart: false` and `clock.onFrame`
  for synchronized pairs; only the config crosses the worker boundary.
- In a deck: `node "$SKILL_DIR/scaffold.mjs" --with pipeline,agents,dynamics,monte-carlo` (or
  reference the helpers and rerun the scaffold). Use a named entry such as
  `{ trial: { ...CracktroSim.agents(config), seed: 42 } }`; keep the seed outside `config`. Typed
  configs and snapshots: `CracktroDeck.Sim` in [runtime.d.ts](engine/runtime.d.ts). Use handle
  cancellation and step deadlines for long experiments.

### Sampling

Workflow durations and Monte Carlo inputs share distribution objects, validated at init and drawn
from `ctx.random`:

| `kind` | Other fields | Meaning |
|---|---|---|
| `constant` | `value` | Fixed value |
| `uniform` | `min`, `max` | Uniform over a positive-width interval |
| `triangular` | `min`, `mode`, `max` | Linear density on either side of the mode |
| `exponential` | `rate` | Positive rate per unit time, mean `1/rate` |
| `lognormal` | `mean`, `sd` | Mean and nonnegative SD of the **natural log** |
| `normal` | `mean`, `sd` | Gaussian, nonnegative SD; experiments only |
| `bernoulli` | `p` | 1 with probability `p`, else 0; experiments only |

Graph constants and interval endpoints must be 0.001–86400 s; graph exponential and lognormal draws
are clipped to that range before rounding.

### Agent populations

[AgentsConfig](engine/agents.js): closed population ≤ 100,000 in 1–32 `types`, each with `name`,
`count`, starting `state`, optional integer `attributes` and ordered `rules`. Each tick:

1. Refill shared `resources` by `refill` (default 0), capped at `capacity` (`initial` defaults to
   capacity). A seeded shuffle sets claim order.
2. Each agent takes its first eligible rule: match `from`, `neighborType`, `neighborState`,
   `attribute` ≥ `min`, affordable `resource` `cost` (default 1), `chance` (default 1). Claims spend
   immediately.
3. Commit `to`, attribute `add` (saturating signed 32-bit) and `move` together. Contacts see
   pre-tick states. Each agent observes one cyclic-shuffle neighbor globally or in its own cell
   (singletons have none; contacts are not independent). `grid: { width, height }` enables random
   placement (or type-level `x`, `y`) and wrapping one-cell cardinal walks.

Work scales with agents × rules + cells, not all pairs. Read state counts, attribute totals, resource balances;
`sampleSize` exposes the first 0–64 IDs, **not** a random sample. Compare
[runner budgets](starter/deck/agents.js) at the same tick. Equal seeds reproduce a scenario, but
different rule paths may consume different draws.

### Stock and flow dynamics

[DynamicsConfig](engine/dynamics.js): explicit Euler. Each tick advances `interval` model units
(default 1); `state.time` is model time. Match intervals across compared scenarios; use consistent
units and steps small relative to feedback delays (stability not guaranteed).

- 1–16 nonnegative `stocks` (`initial`, optional `capacity`), ≤ 16 ordered `auxiliaries`
  (`equation`), 1–16 `flows` with nonnegative `rate`; omit `from` for external supply, `to` for a sink.
- Equations are data trees: `{ value: 2 }`, `{ ref: "debt", lag: 2 }`,
  `{ op: "mul", args: [{ ref: "features" }, { value: 0.2 }] }`. Ops `add`, `sub`, `mul`, `div`,
  `min`, `max`, two args. Reference `time`, stocks or earlier auxiliaries; feedback passes through
  stocks. Stock lags 1–256 ticks use initial levels before time zero. Depth ≤ 12, ≤ 1024 nodes. No
  source strings or callbacks.
- Flows reserve against old supply and destination headroom in proportion to demand; the tighter
  endpoint wins and unused reservations are not redistributed. `flows` reports effective
  **upcoming** rates. `historyLimit` keeps 1–128 samples (default 32) in declaration order, independent of delay storage.
  See the [debt and productivity model](starter/deck/dynamics.js).

### Monte Carlo experiments

[MonteCarloConfig](engine/monte-carlo.js): 1–8 named experiments, `batch` trials per step (default
1000).

- Reduce 1–32 independent `inputs` by `sum` (default), `sumSquares`, `product`, `min` or `max`.
  Optional `threshold` → 1 if ≤ threshold else 0; then `scale`, `offset` (defaults 1, 0). Seeded π:
  two uniform [0, 1) inputs, `operation: "sumSquares", threshold: 1, scale: 4` (the separate π
  reference stays nondeterministic).
- Inputs align by index: each trial uses common uniform draws across alternatives, even with
  different distributions. `deltaMean`/`deltaStderr` summarize paired differences from experiment 0.
- Welford mean and sample variance over all trials; `ciLow`/`ciHigh` are approximate pointwise 95%
  normal intervals for the **mean**, not completion dates or sequential guarantees. Ignore zero
  uncertainty before two trials.
- For [completion dates](starter/deck/experiments.js) use `quantiles` (≤ 16; default 0.5, 0.9,
  0.99): exact nearest ranks through 2048 trials, then approximate from a shared uniform reservoir.
- `histogram: { min, max, bins }`: underflow, 1–128 equal-width left-inclusive bins, overflow
  (including `max`). Only completed batches publish; use smaller batches for frequent updates.

### Engineering checks

From the skill directory:

```sh
node --test engine/pipeline.test.mjs engine/agents.test.mjs engine/dynamics.test.mjs engine/monte-carlo.test.mjs
node --test sim/lab.browser.test.mjs
lean -DwarningAsError=true engine/agents.lean
lean -DwarningAsError=true engine/dynamics.lean
lean -DwarningAsError=true engine/monte-carlo.lean
```

The Lean companions check resource accounting, constrained stock transfers, the demo's initial
maintenance tradeoff and online moment identities in exact arithmetic, not floating point,
statistical coverage or realism. See also [TLC](#checking-the-pipeline-with-tlc).
