# Population surveys

Will more responses fix a biased survey? In the RepoTown lab, **Advance 20
surveys** compares three designs. **Rewind to start** repeats the same draws.
The buttons support Tab and Enter, and each reading has a text label. Predict
the direction of the error before advancing.

Pass this object to `CracktroSim.population(config)` and spread the returned
worker specification into `CracktroSim.create({ ...spec, seed: 42 })`. Await
`sim.ready`, then `sim.step()`; subscribe to snapshots and close when done.

```json
{
  "population": { "size": 4, "data": { "columns": [
    { "name": "team", "labels": ["Fast", "Fast", "Slow", "Slow"] },
    { "name": "hours", "values": [2, 2, 10, 10] },
    { "name": "response", "values": [9, 9, 1, 1] }
  ] } },
  "outcome": "hours", "cohort": "team",
  "method": "biased", "weight": "response", "count": 20, "replacement": true
}
```

The frame mean is 6 hours. With replacement, volunteers average
0.9 × 2 + 0.1 × 10 = 2.8 hours in expectation. The expected error is **−3.2
hours**, not zero. Remove `weight` and change `method` to `random` to center
the estimate on 6, or `stratified` to draw ten of each team every time.
Repeated responses here represent independent draws, not 20 distinct people.

## Constructing a frame

Import aligned numerical `values` or categorical `labels` as above, or omit
`population.data` and generate one frame at initialization. A `mixture` picks
one entire component row per member, independently with relative `weights`.
This is a discrete joint distribution: team and baseline stay together. Add
independent `distribution` draws and derive correlated attributes using earlier
numeric columns (`add`, `sub`, `mul`, `div`, `min`, `max`; no lags or code).
For example, this conditional normal mixture shares the same noise in both
the `noise` and `hours` columns:

```json
{
  "population": { "size": 500 },
  "mixture": { "weights": [1, 3], "data": { "columns": [
    { "name": "team", "labels": ["Fast", "Slow"] },
    { "name": "base", "values": [2, 10] }
  ] } },
  "attributes": [
    { "name": "noise", "distribution": { "kind": "normal", "mean": 0, "sd": 0.25 } },
    { "name": "hours", "expression": { "op": "add", "args": [{ "ref": "base" }, { "ref": "noise" }] } }
  ],
  "outcome": "hours", "cohort": "team", "method": "stratified", "count": 40
}
```

Component counts fluctuate; import rows for exact quotas. Normal noise is
unbounded. Use realistic scales and avoid extreme weight ratios: floating
point and finite random resolution can make tiny probabilities unreachable.

## Designs and readings

One step draws a fresh survey from the fixed frame. `replacement` defaults to
false **within** a survey. `count` counts rows except for cluster sampling.

| Method | Selection |
| --- | --- |
| `random` (default) | Uniform rows, removing each selected row unless replacing. |
| `weighted`, `biased` | Same mechanism: draw in proportion to a numeric `weight` column of nonnegative masses with positive finite sum. Zero excludes a row. Without replacement renormalize after every draw; weights are not final inclusion probabilities. |
| `cluster` | Uniformly draw `count` whole groups by categorical `cohort`, including every member each time. Unequal group sizes give variable sample sizes and can bias the unweighted mean. |
| `stratified` | Within each `cohort`, draw uniformly with proportional quotas. A shared random start rounds cumulative quotas in first-seen order; total is exact but small groups may be missed. |

`state.size`, `populationMean` and `populationVariance` (denominator N)
describe the realized frame, not the generating law. At `draws: 0` the sample
is empty. After a step, `sample.indices` are zero-based frame positions and
`sample.data` is a reusable `Dataset` in draw order. `sampleMean` and
`sampleVariance` (n − 1, absent for one row) are unweighted descriptions,
not complex-survey uncertainty estimates. `error` is sample minus population
mean. `bias.estimate` averages that signed error over surveys, not rows.
One survey's error alone does not establish bias.

With `cohort`, `cohorts` lists population and sample counts; `distance` is
half the sum of absolute share differences (total variation, 0 to 1).
Matching these shares need not balance other characteristics or fix
within-group selection. This is a teaching model, not a weighting correction.

## Limits and replay

Use 1–10,000 rows in frame and worst-case sample, 1–32 unique columns,
at most 50,000 cells per dataset, names and labels up to 64 characters,
128 cohorts, 64 mixture rows, and expressions up to 64 nodes and depth 12.
No missing or nonfinite values. Draw 1–10,000 eligible units (no more than
available without replacement); weighted designs require size × count ≤
1,000,000. Only the latest survey is published. Four checkpoints share the
immutable frame. Cancellation runs between bounded surveys; initialization
also yields during attribute generation. `seek({ step: 0 })` rewinds;
`reset({ seed: 42 })` regenerates the same frame and draws for the same config.

## References

- [NetLogo `n-of`](https://docs.netlogo.org/dict/n-of.html): no-repeat selection and oversampling errors. Here rows retain draw order.
- [Seeing Theory: Point Estimation](https://seeing-theory.brown.edu/frequentist-inference/index.html): repeated observations versus a known target.
- [NIST: Measures of Location](https://www.itl.nist.gov/div898/handbook/eda/section3/eda351.htm): arithmetic mean and sensitivity to distribution shape.
- [Sampling methods](https://learn.math101.ca/probability-and-statistics/sampling/): distinction between sampling within strata and taking whole clusters.
