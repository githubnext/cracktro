---
keywords: statistical inference, paired, outcomes, hypothesis testing, replay
---

# Statistical inference

Pass `spec = CracktroSim.inference(config)` to `CracktroSim.create({ ...spec, seed: 42 })`.
Await `ready`; each `step()` adds a batch. Compare one vs five planned outcomes
on the same seed in the [interactive lab](statistics/inference.js).

```json
{
  "method": "paired", "a": "baseline", "b": "agent", "batch": 1000,
  "data": { "columns": [
    { "name": "baseline", "values": [12, 19, 15, 10, 13, 20, 18, 11] },
    { "name": "agent", "values": [10, 16, 11, 8, 10, 18, 14, 12] }
  ] }
}
```

Illustrative minutes per task, not telemetry. Expect mean change −2.375 min and
p approaching 0.015625 (4/256 sign assignments at least as extreme in absolute value).
Fix the family in advance: cutoffs 0.05 vs 0.01 change the decision, not the evidence.

## Designs and readings

- **Sampling distribution** `{ method: "sampling", data, column: "baseline", size: 1 }`, then
  `size` 25 and 100. Each trial averages `size` draws with replacement from the empirical
  population. Compare `result.estimate` (mean of trial means) and `result.stderr` (their SD) with
  the population mean and `theoreticalSE` (population SD ÷ √size). The CLT concerns the shape of
  standardized means, not observations. `low`/`high` is the central sampling range (compare with
  mean ± 1.96 SE), **not** a confidence interval. Skew and rare events delay convergence.
- **Independent A/B** `method: "independent"`: two independent equal-size groups, one numeric
  column per arm. Bootstraps within arms and, separately, reassigns pooled observations without
  replacement, preserving arm sizes. The null requires exchangeable labels (equal means are not
  enough). Use 0/1 for success-rate differences.
- **Paired**: one row per pair. Bootstrap whole rows. Null swaps labels within pairs
  (sign flips); require random within-pair assignment under sharp null or symmetric null
  differences. Account for order, carryover and task clustering.
- **Power** `{ method: "power", size: 25, effect: 0.5, comparisons: 5 }`: independent two-sided
  known-SD normal tests. `size` counts independent observations or pairs, **not** subjects per arm;
  `effect` is the assumed nonzero mean shift in SD units (|effect| ≤ 100), applied as a standard
  normal draw shifted by `effect * sqrt(size)` at the adjusted critical value. `falsePositive` is
  the per-test null rejection rate; `power`/`falseNegative` the alternative rejection/miss rates;
  `familyError`/`adjustedFamilyError` count trials with any false positive under the global null
  before/after Bonferroni (five independent tests at 0.05: ≈ 22.6% vs 4.9%). Bonferroni bounds
  family error without independence but can cost power. Does not estimate the permutation test's
  power from observed data.

Comparisons report `result.estimate` (mean B − A), `standardizedEffect` (Cohen's d with pooled
sample SD, or paired d-z with difference SD; omitted for zero SD), `result.stderr` (bootstrap SD)
and a percentile bootstrap CI (`low`, `high`).

- Counts include ties within relative tolerance 1e-12. `pValue = (extreme + 1) / (samples + 1)`
  for absolute differences at least as large as observed; `reject` means `pValue <= cutoff`.
- A p-value is not the probability the null is true; non-rejection is not equivalence.
- Percentile intervals can under-cover with small, biased or discrete samples and do not invert the
  permutation test; interval and test may disagree.

## Limits and replay

- `batch` default 100 (1–100,000); `size` 1–10,000; column comparisons need ≥ 2 rows. Shared
  `Dataset` with aligned finite numeric columns (≤ 32 columns, 10,000 rows, 50,000 cells); avoid
  extreme scales.
- `alpha` default 0.05 (0.0001–0.5), `comparisons` default 1 (1–100); `cutoff = alpha /
  comparisons` also sets the combined interval tail mass.
- ≤ one million units per batch (trials × size, rows per arm, or tests per family).
- Shares Monte Carlo's PRNG interface, normal sampler, running moments and uniform reservoir.
  Nearest-rank endpoints use ≤ 2,048 trial values, so small tail probabilities may stay unresolved;
  all trials still count toward counts and moments. Results appear after one trial, SD after two.
- Prespecify enough trials to resolve cutoff. Repeated peeking ≠ sequential test.
- `cancel()` → no partial batches. Backward `seek({ step })`: ≤ 8 checkpoints.
  `reset({ seed: 42 })` repeats stream. `samples` = completed trials.
  Publish summaries only, never rows/reservoir.

## References

[StatKey](https://www.lock5stat.com/StatKey/) separates bootstrap intervals
from randomization tests. [Rossman/Chance](https://www.rossmanchance.com/applets/)
illustrates repeated sampling and power. See also
[NIST on known-SD sample sizes and error risks](https://www.itl.nist.gov/div898/handbook/prc/section2/prc222.htm)
and [SciPy's permutation designs and plus-one correction](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.permutation_test.html).
Here the two-sided statistic is the absolute difference, not twice a one-sided tail.
