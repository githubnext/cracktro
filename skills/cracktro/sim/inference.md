# Statistical inference

Pass this object to `CracktroSim.inference(config)` and spread its return value into
`CracktroSim.create({ ...spec, seed: 42 })`. Await `ready`, then `step()` to add a
batch. The [interactive lab](statistics/inference.js) compares one planned outcome
with five using the same seed. Advance with the keyboard or rewind to replay.

```json
{
  "method": "paired", "a": "baseline", "b": "agent", "batch": 1000,
  "data": { "columns": [
    { "name": "baseline", "values": [12, 19, 15, 10, 13, 20, 18, 11] },
    { "name": "agent", "values": [10, 16, 11, 8, 10, 18, 14, 12] }
  ] }
}
```

These are illustrative minutes per task, not workflow telemetry. The mean change
is −2.375 minutes. Of 256 possible sign assignments, four are at least that
extreme in absolute value. The simulated p-value should approach 0.015625:
below 0.05 but above 0.01. Changing the number of planned comparisons changes
the decision, not the evidence. Do not choose the family after seeing results.

## Designs and readings

- **Sampling distribution:** try `{ method: "sampling", data, column: "baseline",
  size: 1 }`, then increase `size` to 25 and 100. Each trial averages that many
  independent draws with replacement from the empirical population. Compare
  `result.estimate` (average of trial means) and `result.stderr` (their sample
  SD) with the population mean and `theoreticalSE` (population SD divided by
  square root of size). The central limit theorem concerns the shape of the
  standardized means, not the observations. Compare `low` and `high`, the
  central sampling range, with mean ± 1.96 SE at default settings. This range
  is **not** a confidence interval. Skew and rare events can delay convergence.
- **Independent A/B:** set `method: "independent"` for two independent equal-size
  groups, one numeric column per arm. Each trial bootstraps within arms and,
  separately, randomly reassigns the pooled observations without replacement,
  preserving arm sizes. Under the null, labels must be exchangeable; equal
  means alone are insufficient. Use 0/1 for differences in success rates.
- **Paired:** keep the two values for each independent unit in the same row.
  Bootstrap whole rows and randomly swap labels within each pair for the null
  distribution (equivalently, flip difference signs). This requires random
  within-pair assignment under a sharp null or symmetric null differences.
  Account for order, carryover and task clustering in the design.
- **Power:** `{ method: "power", size: 25, effect: 0.5, comparisons: 5 }`
  simulates independent two-sided known-SD normal tests. `size` counts independent
  observations or pairs, **not** subjects per A/B arm. `effect` is the assumed
  nonzero mean shift in SD units (magnitude at most 100). Compare a standard
  normal draw with the same draw shifted by `effect * sqrt(size)` at the adjusted
  critical value. `falsePositive` is the per-test null rejection rate; `power`
  and `falseNegative` are the alternative rejection and miss rates. `familyError`
  and `adjustedFamilyError` count trials with any false positive under the global
  null before and after Bonferroni adjustment. For five independent tests at
  0.05, expect about 22.6% versus 4.9%. Bonferroni bounds family error without
  independence but can sacrifice power. This planning model does not estimate
  the power of the permutation test from observed data.

Both comparisons report `result.estimate` (mean B minus A), `standardizedEffect`
(Cohen's d using pooled sample SD, or paired d-z using difference SD; omitted
for zero SD), `result.stderr` (bootstrap SD) and a percentile bootstrap confidence
interval (`low`, `high`). Counts include ties within relative tolerance 1e-12.
`pValue` is `(extreme + 1) / (samples + 1)` for absolute differences at least
as large as observed. `reject` means `pValue <= cutoff`. A p-value is not the
probability the null is true. Non-rejection is not equivalence. Percentile
intervals can under-cover with small, biased or discrete samples and do not
invert the permutation test; the interval and test may disagree.

## Limits and replay

`samples` counts completed trials. `batch` defaults to 100 (1–100,000);
`size` is 1–10,000; comparisons of columns need at least two rows. Use a
shared `Dataset` with aligned finite numeric columns (up to 32 columns,
10,000 rows, 50,000 cells). Avoid extreme scales. `alpha` defaults to 0.05
(0.0001–0.5), `comparisons` to 1 (1–100); `cutoff = alpha / comparisons`
also sets the combined tail mass for intervals. Each batch is limited to
one million units: trials times size, rows per arm, or tests per family.

The worker shares Monte Carlo's PRNG interface, normal sampler, running
moments and uniform reservoir. Nearest-rank endpoints use at most 2,048
trial values, so small tail probabilities may be unresolved even with many
trials. All trials contribute to counts and moments. Resampled results appear
after one trial, SD after two. Use enough trials to resolve the cutoff and
preselect the run length; repeated peeking is not a sequential test.
`cancel()` interrupts work without publishing partial batches. At most eight
checkpoints support backward `seek({ step })`; `reset({ seed: 42 })` repeats
the stream. Snapshots contain summaries only, never the input rows or reservoir.

## References

[StatKey](https://www.lock5stat.com/StatKey/) separates bootstrap intervals
from randomization tests. [Rossman/Chance](https://www.rossmanchance.com/applets/)
illustrates repeated sampling and power. See also
[NIST on known-SD sample sizes and error risks](https://www.itl.nist.gov/div898/handbook/prc/section2/prc222.htm)
and [SciPy's permutation designs and plus-one correction](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.permutation_test.html).
Here the two-sided statistic is the absolute difference, not twice a one-sided tail.
