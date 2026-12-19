# Regression: will the fit generalize?

Pass this object to `CracktroSim.regression(config)` and spread the returned
options into `CracktroSim.create` or `attach` with `seed: 42`. After `ready`,
advance one step per fit. These synthetic builds predict CI minutes from two
test counts. For a simple regression remove `integration` from `predictors`
and its value from `predict`.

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

In the [interactive lab](statistics/regression.js), predict which model will
win before pressing **Advance one split**. Compare the training and validation
root mean squared errors (RMSE) in minutes. Repeat: can the two slopes swing
or change sign while predictions remain similar? The counts track each other;
their separate effects are hard to identify. Ridge can trade a worse training
fit for lower validation error, but it need not win every split. **Rewind to
start** and advance to reproduce the comparison. Both panels use the same seed,
row order and split sizes. The lab leaves test data out of model selection.

Each step uses a fresh seeded Fisher-Yates permutation when either holdout
count is positive. `validation` and `test` are row counts (default zero); the
rest train the model, including all centering and scaling. With neither count,
each step fits the same data. `seek({ step: 0 })` rewinds; reset with another
seed to change the permutations. These are repeated random holdouts, **not**
disjoint folds. Never tune on test scores. For a final assessment, reserve
untouched data before exploration, freeze the model and evaluate once. Rows
can change roles across steps; random splits are inappropriate for temporal,
clustered or duplicate builds that leak information across sets.

To reuse the same split across workers, pass a `partition` instead of holdout
counts. Its `train`, `validation` and `test` arrays must cover every zero-based
row exactly once. For example, given a completed population snapshot with
the columns above, reserve three validation and two test rows:

```js
const split = CracktroSim.statistics.splitFrom(survey, 3, 2, 42);
const model = CracktroSim.regression({ ...split, predictors: ["unit", "integration"], response: "minutes" });
```

The split uses the named `regression.split` stream. Save the returned data
and partition together: indices refer to sample order, not population IDs.
With `partition`, subsequent steps and reseeding do not reshuffle rows.

## Reading a snapshot

`fits` counts completed fits. Arrays start empty and describe only the latest
fit, not history. Names refer to numeric `Dataset` columns.

- `associations` pairs each predictor with the response on training rows:
  sample covariance (divisor `n - 1`) and Pearson correlation. Neither shows
  causation, and zero correlation does not exclude nonlinear dependence.
- `coefficients` gives `(intercept)` then slopes in original units. Default
  `family: "linear"` minimizes squared errors. For `family: "logistic"`, supply
  a 0/1 response (e.g. failed build); slopes change log odds, not probability.
  `ridge` defaults to zero. It adds half the penalty times the sum of squared
  standardized slopes to half the **sum** of squared errors or the **sum** of
  binary negative log likelihoods. Training scales use divisor `n`; the
  intercept is never penalized. Penalty strength thus depends on sample size.
- `scores` includes each nonempty split's name, count and RMSE. Linear `r2`
  compares with that split's own mean, can be negative and is omitted for
  constant outcomes. Logistic `logLoss` is mean binary cross-entropy in nats.
- `observations` gives original zero-based index, split, fitted value (or
  probability) and observed-minus-fitted residual. Ordinary least squares
  training rows also give leverage, internally standardized residual and Cook's
  distance. The latter two are omitted at effectively zero residual variance
  or unit leverage. Inspect large absolute standardized residuals for response
  outliers and large Cook's distances for sensitivity to deletion. High
  leverage alone is not influence; investigate rather than auto-delete.
- Optional `predict` supplies one row in predictor order. `prediction.estimate`
  is a response or probability. Only unpenalized fits give `low` and `high`:
  approximate pointwise 95% normal bounds. Linear bounds predict a **new**
  observation using residual variance times `1 + leverage`, assuming a correct
  linear mean and independent normal errors of constant variance. These are
  not small-sample Student intervals. Logistic bounds transform a Wald interval
  on the logit using inverse Fisher information; they describe a **probability**,
  not a future binary outcome. Avoid small samples, rare events, extrapolation
  and interpreting post-selection bounds as guaranteed coverage.

## Limits and methods

Use 1–8 distinct predictors (not the response or `(intercept)`), at most 512
rows, more training rows than coefficients, and `ridge` in `[0, 1000000]`.
Shared dataset limits also apply. Constant training columns, including a
single-class outcome, fail explicitly; splits are not stratified. The worker
uses Cholesky solves on standardized normal equations, not a rank-revealing
SVD. Ill-conditioned designs lose precision. Singular pivots, non-finite
results or nonconvergence fail rather than returning a partial fit. For
separation or collinearity consider ridge. Logistic Newton steps cap the
largest training logit change at one and require an undamped change below
`1e-9` within 64 iterations. The worker keeps at most four checkpoints.

The [NIST residual guide](https://www.itl.nist.gov/div898/handbook/pri/section2/pri24.htm)
and [Penn State STAT 501](https://online.stat.psu.edu/stat501/Lesson11)
motivate inspecting residuals and influence separately. Compare the
[Rossman/Chance correlation and least-squares applets](https://www.rossmanchance.com/applets/)
for prediction-before-reveal exercises. See also the
[linear model reference](https://scikit-learn.org/stable/modules/linear_model.html)
and [NIST Norris certified fit](https://www.itl.nist.gov/div898/strd/lls/data/LINKS/DATA/Norris.dat)
used by the worker tests. The [Lean companion](../engine/regression.lean)
covers the scalar ridge objective and conversion back to original units.
