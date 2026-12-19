# Statistical simulators

Load to build or compose `population`, `monteCarlo`, `inference`, `bayes`, `regression` or
`causal` workers.

## Statistics lab

The [generated statistical catalog](sim/catalog.md) (source: `CracktroSim.statistics.catalog`)
lists each worker's assumptions, limits, replay support, compatible next steps and example config.
Per-method guides: [population](sim/population.md), [inference](sim/inference.md),
[bayes](sim/bayes.md), [regression](sim/regression.md), [causal](sim/causal.md).

### Scaffold

```sh
node "$SKILL_DIR/scaffold.mjs" --dir talk --minimal --with statistics
node "$SKILL_DIR/serve.mjs" --dir talk --port 0
```

- `statistics` copies all six workers and the shared host, not the lab slides. For fewer, use
  catalog names, e.g. `--with population,inference` or `--with monte-carlo,inference`.
- Direct `CracktroSim.population(...)` calls are detected on refresh; keep `--with` for aliases or
  dynamic factory selection, including when staging.
- New pages load `sim.js`; on existing pages add `<script defer src="./sim.js"></script>` after
  `runtime.js` and before slide scripts. Never load the six workers as page scripts.

### Run a model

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

`slide` and `out` come from the slide builder; `attach` closes the worker on leave. For another method, copy the first JSON object of
its guide as `config` and swap the factory. Feed the next engine from a completed frame's `state`,
never from text read back out of the DOM.

### Reports, replay and composition helpers

- `state.report`: seed, step, algorithm, assumptions, warnings, diagnostics, estimates (beside the
  domain state). Downstream reports carry the immediate source's engine, seed, generator and step
  in `source`, plus any sampling `design`.
- `CracktroSim.statistics.dataFrom(state, "regression")`: from a completed population or causal
  state, checks the catalog edge and freezes the rows. Causal snapshots expose ≤ 128 rows even when
  summaries cover more trials.
- `statistics.splitFrom(state, 0, 32, 42)`: frozen `{ data, partition }` reserving 0 validation and
  32 test rows with seed 42; spread into [regression](sim/regression.md) configs to hold rows fixed
  across fits without coupling worker RNGs.
- `statistics.powerFrom(monteCarloState, 'policy', 25)`: plans a 25-pair z test from the
  [Monte Carlo example](sim/catalog.md#montecarlo)'s paired policy-minus-baseline mean ÷ SD of
  differences; pass to `CracktroSim.inference(...)`. Pilot estimates are treated as known (no
  predictive guarantee); the plan includes `pilot` so the report records the source.
- `statistics.serialize(value)`: sorted-key JSON for plain finite data; omit unset fields. Keep the
  config with the report for replay.
- `statistics.stream(seed, name)`: fresh named generator (the review lab derives per-worker seeds
  this way). Same config + seed reproduces a run. Reset regression workers with
  `CracktroSim.regression(config).config`, not a raw sample.

### Data contracts

- `Dataset`: `columns`, each with a unique `name` and finite numeric `values`, categorical `labels`
  or `booleans`, aligned by row. `missing` lists zero-based indices (keep typed placeholders).
  Numeric analysis reads booleans as 0/1 and rejects missing values in selected columns. Limits: 32
  columns, 10,000 rows, 50,000 cells, 64 characters per name or label; models may be stricter.
- `Population`: `size` and optional imported `data`; must contain materialized `data` before
  another worker consumes it.
- `Sample`: `data` plus zero-based source `indices` (duplicates can be meaningful). Pass the sample
  itself as `data` to keep its sampling design.
- Use the existing [distributions](engine/runtime.d.ts) and arithmetic trees, never callbacks.
- `StatisticalResult`: `estimate`, optional `stderr`, `low`, `high`; the method defines the bounds.

### Compose workers, not estimates

Example (`--with population,inference`): draw four of six review times, then study means of pairs
drawn from **that sample**.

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

- Across two slides: save **data only** from the first slide's `onFrame` after a completed draw; on
  entering the second, `await study.reset({ config: second.config, seed: 42 })` before stepping.
  Provide a labelled valid initial dataset for direct navigation. Never carry a worker across slides.
- Resampling a biased survey does not repair selection bias. A [causal](sim/causal.md) snapshot's
  `data` can feed regression, but fitting an association does not establish identification.

### Labs

- [Who gets a review?](sim/review/index.html) — one connected study, no deck:

  ```sh
  node "$SKILL_DIR/serve.mjs" --dir "$SKILL_DIR/sim/review" --serve "$SKILL_DIR" --port 0
  ```

  Compare the regression slope with the intervention effect; **Randomize mentoring** changes
  assignment, not the sampled developers or their potential outcomes; unchecking **Recruit
  volunteers** changes the sampling design. The [source](sim/review/review.js) chains population →
  causal → regression, bootstrap/permutation on paired `Y(0)`/`Y(1)`, a sequential Bayes update and
  a logistic fit on 32 held-out PRs. Potential outcomes are synthetic.
- [#feature-statistics](starter/deck/feature-statistics.js) (starter Features band): five engines
  on one slide; six rounds at 0.5 s each (paused under reduced motion); **Pause**, **Replay each PR
  both ways**, **Next round**, **Replay from start**, **Resume**.
- [Five lessons](sim/statistics/index.html):

  ```sh
  node "$SKILL_DIR/serve.mjs" --dir "$SKILL_DIR/sim/statistics" --serve "$SKILL_DIR" --port 0
  ```

  Left/Right switches lessons; Tab + Enter advances or rewinds; rewind and replay to hold draws
  fixed. Traces show ≤ 16 readings on **independent vertical scales**: compare numbers, not
  heights. Scenarios are illustrative, not measurements of GitHub or RepoTown.

### Checks

`node --test "$SKILL_DIR/sim/statistics.test.mjs" "$SKILL_DIR/sim/catalog.test.mjs"` exercises
catalog configs, composition and replay without a deck. After changing catalog metadata, regenerate
with `node "$SKILL_DIR/sim/catalog.mjs"`.
