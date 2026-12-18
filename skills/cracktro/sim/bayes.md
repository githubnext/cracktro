# Bayesian updating · `CracktroSim.bayes`

Can a GitHub CI check catch 90% of regressions yet be wrong most of the
time when it fails? Pass this config to `CracktroSim.bayes(config)`:

```json
{
  "family": "binary",
  "baseRate": 0.01,
  "sensitivity": 0.9,
  "falsePositive": 0.1,
  "column": "failed",
  "data": { "columns": [{ "name": "failed", "values": [1, 0, 1, 1, 0, 1] }] }
}
```

```js
const sim = CracktroSim.create({ ...CracktroSim.bayes(config), seed: 42 });
await sim.ready;
const off = sim.subscribe(({ state }) => console.log(state.posterior, state.predictive));
await sim.step();
await sim.seek({ step: 0 });
off();
await sim.close();
```

In the [interactive CI lesson](statistics/bayes.js), use Tab and Enter on
**Advance 1 check** and **Rewind to start**. Read both risk estimates after
the first failure. Out of 1,000 changes, expect 9 true alarms and 99 false
alarms at a 1% base rate. So the chance of a regression given failure is
9/108 (8.3%), not 90%. With a 50% base rate it is 90%. A pass next cancels
the failure's evidence for these symmetric test rates. These are illustrative
assumptions, not GitHub measurements.

## Observation sources and state

Choose a numeric `column` from a shared `data` Dataset (1–10,000 rows), or
give `truth` and `count` (1–10,000) for seeded independent draws. Truth is
fixed, not sampled from the prior; it drives generation only. Step zero
shows the prior. Each fixed step consumes one row; a step beyond the last
completes the run. Seek backward to revisit evidence, or reset with a
different seed. The host checks cancellation between steps and restores
the generator on replay. Eight checkpoints share immutable inputs; each
retains only constant-size changing statistics. No observation history is
published.

`BayesState` reports `family`, `observations`, `last` (absent initially),
`likelihood`, `prior`, `posterior`, `predictive` and `level` (default 0.95,
range 0.5–0.999). Distributions extend `StatisticalResult`: `name` identifies
the law, `estimate` is its mean, `sd` its standard deviation, and `low` and
`high` are equal-tailed quantiles. The posterior describes the unknown;
the predictive distribution describes **one next observation**, integrating
over that uncertainty. Discrete intervals can exceed nominal mass. Credible
intervals are conditional on the model, not frequentist coverage guarantees.
Likelihoods are functions of the unknown, not probability densities over it.

## Models

- **`binary`**: one fixed yes/no cause, with `baseRate` probability of yes.
  `sensitivity` and `falsePositive` are probabilities of a 1 given yes and
  no respectively. All three rates must be strictly between 0 and 1.
  Observations and truth are 0 or 1. Given `successes` among n checks,
  `logTrue` and `logFalse` are log likelihoods of the ordered sequence.
  Add their difference to prior log odds. Prediction mixes both rates
  using posterior weights. Extreme odds can round to certainty, but future
  updates use counts. Correlated checks can exaggerate evidence.
- **`beta`**: unknown Bernoulli rate, e.g. `{ family: "beta", alpha: 1,
  beta: 1, truth: 0.2, count: 100 }`. Integer shapes 1–1,000 only;
  observations are 0 or 1, truth in [0, 1]. The likelihood is the rate
  raised to `successes` times its complement raised to the remaining count.
  Add these counts to `alpha` and `beta` respectively. The next success
  probability is the posterior mean. Invert the integer-shape binomial
  tail by 52 bisections per endpoint, summing from the mode until relative
  mass falls below 1e-20 or the support ends (at most 11,999 trials).
- **`normal`**: unknown mean with normal prior, e.g. `{ family: "normal",
  mean: 0, sd: 2, noise: 1, truth: 3, count: 100 }`. Prior `sd` and known
  observation SD `noise` are in [0.0001, 1,000,000]; absolute prior mean,
  supplied observations and truth at most 1,000,000. After n observations
  the likelihood kernel is normal with sample `mean` and `sd` equal to
  noise divided by the square root of n (flat initially). Add inverse
  variances and take the precision-weighted mean. Posterior variance
  shrinks, but prediction adds noise variance back. Normal quantiles use
  the shared numerical approximation.

All models assume conditional independence and stable parameters. Evidence
can **increase** uncertainty, especially when a surprising result moves a
binary posterior toward 50%. Compare posterior SD before and after a step.

## References

[Seeing Theory: Bayesian inference](https://seeing-theory.brown.edu/bayesian-inference/index.html)
illustrates changing priors and sequential evidence. See also the
[NIST beta distribution handbook](https://www.itl.nist.gov/div898/handbook/eda/section3/eda366h.htm)
and [DLMF 8.17.5](https://dlmf.nist.gov/8.17.E5) for the binomial identity.
The [Lean companion](../engine/bayes.lean) checks normalization and pooled
Beta updates, not numerical accuracy.
