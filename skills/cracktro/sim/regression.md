---
keywords: regression, generalization, holdout, validation, prediction, model fit
---

# Regression: will the fit generalize?

Spread `CracktroSim.regression(config)` into `CracktroSim.create` or `attach` with
`seed: 42`. Await `ready`; step once per fit. Predict synthetic CI minutes from two
test counts; drop `integration` from `predictors` and `predict` for simple regression.

```json
{
  "data": { "columns": [
    { "name": "unit", "values": [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120] },
    { "name": "integration", "values": [6, 9, 15, 21, 24, 30, 36, 39, 45, 51, 54, 60] },
    { "name": "minutes", "values": [4, 7, 5, 9, 7, 10, 12, 10, 14, 12, 17, 15] }
  ] },
  "predictors": ["unit", "integration"],
  "response": "minutes",
  "validation": 3,
  "test": 2,
  "predict": [70, 35]
}
```

## Experiment

In the [interactive lab](statistics/regression.js), compare training and validation RMSE (minutes)
across splits. The two counts track each other, so slopes can swing or flip sign while predictions
stay similar (separate effects are hard to identify). Ridge can trade worse training fit for lower
validation error but need not win every split. Both panels share seed, row order and split sizes;
test data stays out of model selection.

- With a positive holdout count, each step draws a fresh seeded Fisher-Yates permutation.
  `validation` and `test` are row counts (default 0); the rest train the model, including all
  centering and scaling. With neither, every step fits the same data.
- `seek({ step: 0 })` rewinds; reseed to change permutations. These are repeated random holdouts,
  **not** disjoint folds; rows can change roles across steps.
- Never tune on test scores. For a final assessment reserve untouched data before exploring, freeze
  the model and evaluate once. Random splits leak for temporal, clustered or duplicate builds.
- To reuse one split across workers pass a `partition` instead: `train`, `validation`, `test`
  arrays covering every zero-based row exactly once. From a completed population snapshot with the
  columns above (3 validation, 2 test rows):

```js
const split = CracktroSim.statistics.splitFrom(survey, 3, 2, 42);
const model = CracktroSim.regression({ ...split, predictors: ["unit", "integration"], response: "minutes" });
```

The split uses the named `regression.split` stream. Save data and partition together (indices are
sample order, not population IDs). With `partition`, steps and reseeding never reshuffle.

## Reading a snapshot

`fits` counts completed fits. Arrays start empty and describe only the latest fit. Names refer to
numeric `Dataset` columns.

- `associations`: each predictor vs the response on training rows, sample covariance (divisor
  `n - 1`) and Pearson correlation. Not causation; zero correlation does not exclude nonlinear
  dependence.
- `coefficients`: `(intercept)` then slopes in original units. Default `family: "linear"` minimizes
  squared error. `family: "logistic"` needs a 0/1 response (e.g. failed build); slopes change log
  odds, not probability.
- `standardized`: completed fits retain the training `means`, `scales` and standardized `beta`
  (intercept first). For new predictions subtract each mean and divide by its scale before
  applying `beta`. This avoids subtracting a large intercept from large predictor terms.
- `ridge` (default 0) adds half the penalty × sum of squared standardized slopes to half the
  **sum** of squared errors or of binary negative log likelihoods. Training scales use divisor `n`;
  the intercept is never penalized; penalty strength therefore depends on sample size.
- `scores`: per nonempty split, name, count, RMSE. Linear `r2` is relative to that split's own mean,
  can be negative, omitted for constant outcomes. Logistic `logLoss` = mean binary cross-entropy
  (nats).
- `observations`: original zero-based index, split, fitted value (or probability), observed −
  fitted residual. OLS training rows add leverage, internally standardized residual and Cook's
  distance (last two omitted at ~zero residual variance or unit leverage). Large |standardized
  residual| flags response outliers; large Cook's distance flags deletion sensitivity. High
  leverage alone is not influence; investigate, don't auto-delete.
- `predict`: one row in predictor order. `prediction.estimate` is a response or probability. Only
  unpenalized fits give `low`/`high` (approximate pointwise 95% normal bounds):
  - Linear: a **new** observation, residual variance × `1 + leverage`; assumes a correct linear
    mean and independent constant-variance normal errors; not small-sample Student intervals.
  - Logistic: Wald interval on the logit via inverse Fisher information, describing a
    **probability**, not a future binary outcome.
  - Avoid small samples, rare events, extrapolation, and reading post-selection bounds as
    guaranteed coverage.

## Limits and methods

- 1–8 distinct predictors (not the response or `(intercept)`), ≤ 512 rows, more training rows than
  coefficients, `ridge` in `[0, 1000000]`; shared dataset limits apply.
- Unstratified splits. Constant training columns (including single-class outcome) → error.
- Cholesky on standardized normal equations, not rank-revealing SVD. Ill-conditioning
  costs precision. Singular pivots, nonfinite results or nonconvergence → error, no partial fit.
  Separation/collinearity → consider ridge.
- Logistic Newton: cap training logit change at 1. Require undamped change below `1e-9`
  within 64 iterations. ≤ 4 checkpoints.

The [NIST residual guide](https://www.itl.nist.gov/div898/handbook/pri/section2/pri24.htm)
and [Penn State STAT 501](https://online.stat.psu.edu/stat501/Lesson11)
motivate inspecting residuals and influence separately. Compare the
[Rossman/Chance correlation and least-squares applets](https://www.rossmanchance.com/applets/)
for prediction-before-reveal exercises. See also the
[linear model reference](https://scikit-learn.org/stable/modules/linear_model.html)
and [NIST Norris certified fit](https://www.itl.nist.gov/div898/strd/lls/data/LINKS/DATA/Norris.dat)
used by the worker tests. The [Lean companion](../engine/regression.lean)
covers the scalar ridge objective and conversion back to original units.
