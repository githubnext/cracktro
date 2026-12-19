# Population surveys

Will more responses fix a biased survey? The RepoTown lab's **Advance 20 surveys** compares three
designs; **Rewind to start** repeats the same draws.

Config for `CracktroSim.population(config)`; spread into
`CracktroSim.create({ ...spec, seed: 42 })`, await `sim.ready`, then `sim.step()`.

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

Frame mean 6 h. With replacement, volunteers average 0.9 × 2 + 0.1 × 10 = 2.8 h in expectation:
expected error **−3.2 h**, not zero. Remove `weight` and use `method: "random"` to center on 6, or
`stratified` to draw ten of each team every time. Repeated responses are independent draws, not 20
distinct people.

## Constructing a frame

Import aligned numeric `values` or categorical `labels` (above), or omit `population.data` to
generate one frame at initialization:

- `mixture` picks one whole component row per member, independently by relative `weights` (a
  discrete joint distribution: team and baseline stay together).
- `attributes` add independent `distribution` draws or `expression`s over earlier numeric columns
  (`add`, `sub`, `mul`, `div`, `min`, `max`; no lags or code). Here `noise` feeds both columns:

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

Component counts fluctuate (import rows for exact quotas); normal noise is unbounded. Use realistic
scales and avoid extreme weight ratios: floating point and finite random resolution can make tiny
probabilities unreachable.

## Designs and readings

One step draws a fresh survey from the fixed frame. `replacement` defaults to false **within** a
survey. `count` counts rows, except for cluster sampling.

| Method | Selection |
| --- | --- |
| `random` (default) | Uniform rows, removing each selected row unless replacing. |
| `weighted`, `biased` | Same mechanism: draw in proportion to a numeric `weight` column of nonnegative masses with positive finite sum. Zero excludes a row. Without replacement renormalize after every draw; weights are not final inclusion probabilities. |
| `cluster` | Uniformly draw `count` whole groups by categorical `cohort`, including every member each time. Unequal group sizes give variable sample sizes and can bias the unweighted mean. |
| `stratified` | Within each `cohort`, draw uniformly with proportional quotas. A shared random start rounds cumulative quotas in first-seen order; total is exact but small groups may be missed. |

- `state.size`, `populationMean`, `populationVariance` (denominator N) describe the realized frame,
  not the generating law.
- At `draws: 0` the sample is empty. After a step `sample.indices` are zero-based frame positions
  and `sample.data` is a reusable `Dataset` in draw order.
- `sampleMean`, `sampleVariance` (n − 1; absent for one row) are unweighted descriptions, not
  complex-survey uncertainty. `error` = sample − population mean; `bias.estimate` averages signed
  error over surveys, not rows. One survey's error does not establish bias.
- With `cohort`, `cohorts` lists population and sample counts; `distance` = total variation (half
  the sum of absolute share differences, 0–1). Matching shares need not balance other
  characteristics or fix within-group selection. Teaching model, not a weighting correction.

## Limits and replay

- Frame and worst-case sample 1–10,000 rows; 1–32 unique columns; ≤ 50,000 cells per dataset;
  names and labels ≤ 64 characters; ≤ 128 cohorts, ≤ 64 mixture rows; expressions ≤ 64 nodes,
  depth ≤ 12. No missing or nonfinite values.
- Draw 1–10,000 eligible units (≤ available without replacement); weighted designs need
  size × count ≤ 1,000,000.
- Only the latest survey is published. Four checkpoints share the immutable frame. Cancellation
  runs between bounded surveys; initialization also yields during attribute generation.
- `seek({ step: 0 })` rewinds; `reset({ seed: 42 })` regenerates the same frame and draws.

## References

- [NetLogo `n-of`](https://docs.netlogo.org/dict/n-of.html): no-repeat selection and oversampling errors. Here rows retain draw order.
- [Seeing Theory: Point Estimation](https://seeing-theory.brown.edu/frequentist-inference/index.html): repeated observations versus a known target.
- [NIST: Measures of Location](https://www.itl.nist.gov/div898/handbook/eda/section3/eda351.htm): arithmetic mean and sensitivity to distribution shape.
- [Sampling methods](https://learn.math101.ca/probability-and-statistics/sampling/): distinction between sampling within strata and taking whole clusters.
