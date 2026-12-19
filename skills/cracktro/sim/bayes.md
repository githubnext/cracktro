# Bayesian updating · `CracktroSim.bayes`

Can a CI check that catches 90% of regressions be wrong most of the time when it fails?
Pass this to `CracktroSim.bayes(config)`:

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

[Interactive CI lesson](statistics/bayes.js) (**Advance 1 check**, **Rewind to start**). Per 1,000
changes at a 1% base rate: 9 true and 99 false alarms, so P(regression | fail) = 9/108 (8.3%), not
90%; at a 50% base rate it is 90%. With these symmetric rates a following pass cancels the failure.
Illustrative assumptions, not GitHub measurements.

## Observation sources and state

- Source: a numeric `column` of a shared `data` Dataset (1–10,000 rows), **or** `truth` + `count`
  (1–10,000) for seeded independent draws. `truth` is fixed (not drawn from the prior) and only
  drives generation.
- Step 0 shows the prior; each step consumes one row; a step past the last row completes the run.
  Seek backward or reset with another seed. Eight checkpoints with constant-size statistics; no
  observation history is published.
- `BayesState`: `family`, `observations`, `last` (absent initially), `likelihood`, `prior`,
  `posterior`, `predictive`, `level` (default 0.95, range 0.5–0.999).
- Distributions extend `StatisticalResult`: `name` (law), `estimate` (mean), `sd`, equal-tailed
  `low`/`high`. Posterior = the unknown; predictive = **one next observation**, integrating over
  that uncertainty. Discrete intervals can exceed nominal mass. Credible intervals are conditional
  on the model, not frequentist coverage. Likelihoods are functions of the unknown, not densities
  over it.

## Models

- **`binary`**: one fixed yes/no cause with prior `baseRate`; `sensitivity` and `falsePositive` are
  P(1 | yes) and P(1 | no). All three strictly in (0, 1); observations and truth are 0/1. Given
  `successes` of n, `logTrue`/`logFalse` are log likelihoods of the ordered sequence; add their
  difference to prior log odds. Prediction mixes both rates by posterior weight. Extreme odds can
  round to certainty, but later updates use counts. Correlated checks exaggerate evidence.
- **`beta`**: unknown Bernoulli rate, e.g. `{ family: "beta", alpha: 1, beta: 1, truth: 0.2, count: 100 }`.
  Integer shapes 1–1,000; observations 0/1; truth in [0, 1]. Add successes/failures to
  `alpha`/`beta`; next-success probability is the posterior mean. Intervals invert the
  integer-shape binomial tail with 52 bisections per endpoint, summing from the mode until relative
  mass < 1e-20 or support ends (≤ 11,999 trials).
- **`normal`**: unknown mean, normal prior, e.g. `{ family: "normal", mean: 0, sd: 2, noise: 1, truth: 3, count: 100 }`.
  Prior `sd` and known observation SD `noise` in [0.0001, 1,000,000]; |prior mean|, observations and
  truth ≤ 1,000,000. Likelihood kernel after n: normal with sample `mean`, `sd` = noise/√n (flat
  initially). Add precisions; take the precision-weighted mean. Prediction adds noise variance back.

All models assume conditional independence and stable parameters. Evidence can **increase**
uncertainty (a surprise moving a binary posterior toward 50%); compare posterior SD across a step.

## References

[Seeing Theory: Bayesian inference](https://seeing-theory.brown.edu/bayesian-inference/index.html),
[NIST beta distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda366h.htm),
[DLMF 8.17.5](https://dlmf.nist.gov/8.17.E5) (binomial identity). The
[Lean companion](../engine/bayes.lean) checks normalization and pooled Beta updates, not numerical accuracy.
