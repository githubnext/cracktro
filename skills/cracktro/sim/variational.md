---
keywords: variational inference, CracktroSim.variational, ELBO, black box variational inference, BBVI, score function gradient, control variates, reparameterization, mean-field Gaussian, AdaGrad
---

# Variational inference · `CracktroSim.variational`

Fit a mean-field Gaussian q(z) = ∏ N(zᵢ; μᵢ, σᵢ²) to a built-in target by
stochastic gradient ascent on the evidence lower bound (ELBO). Each step draws
`samples` standard-normal vectors once and gives the **same draws** to every
listed estimator, so a slide can compare gradient noise on identical randomness.

```js
const spec = CracktroSim.variational({
  target: "gaussian", mean: [1, -2], cov: [{ values: [1, 0.8] }, { values: [0.8, 1] }],
  estimators: ["score", "score-cv", "reparam"], samples: 16, draws: 8,
  schedule: "adagrad", rate: 0.2, start: { mean: [3, 3], sd: [2, 2] },
});
const sim = CracktroSim.create({ ...spec, seed: 42 });
await sim.ready;
const off = sim.onFrame(({ state }) => paint(state.runs));
await sim.step();
const grid = await sim.commands.Density({ axes: [0, 1], lower: [-2, -5], upper: [4, 1], size: 64 });
off();
await sim.close();
```

Use `--with variational`. Targets are data, never functions:

| `target` | Fields | Notes |
|---|---|---|
| `gaussian` | `mean[d]`, `cov[d]` rows `{ values }` | Normalized. State adds `optimum`: the mean-field minimizer of KL(q‖p), μ = mean and σᵢ = 1/√(Σ⁻¹)ᵢᵢ, which underestimates marginal spread when coordinates correlate. |
| `mixture` | `components[]` `{ weight, mean[d], sd[d] }` | Normalized, diagonal components. Reverse KL is mode seeking: q usually settles on one mode. |
| `logistic` | `x[n]` rows `{ values }`, `y[n]` 0/1, `priorSd` (default 1) | Bayesian logistic regression with N(0, priorSd²) priors. Unnormalized, so the ELBO bounds the log evidence instead of equalling −KL. Add a column of ones for an intercept. |

Limits: dimension 1–8, 512 logistic rows, 8 mixture components, 1–1,024 samples,
0–64 published `draws`, `maxSteps` up to 100,000 (default 2,000).

## Estimators

Gradients are over λ = (μ, log σ). With z = μ + σ ⊙ ε and
f(z) = log p(z) − log q(z):

- **`score`**: the score-function (likelihood-ratio, REINFORCE) estimator of
  [Ranganath, Gerrish and Blei (2014)](https://proceedings.mlr.press/v33/ranganath14.html),
  Algorithm 1: average ∇λ log q(z) · f(z). It needs only log p, so it treats the model as a black box.
- **`score-cv`**: the same terms with the paper's §3.2 control variate. For each parameter j,
  subtract a*ⱼ ∇λⱼ log q with a*ⱼ = Cov(fhⱼ, hⱼ) / Var(hⱼ) estimated from the step's draws.
  The score has mean zero, so only variance changes (plus a small bias from estimating a* on the same draws). Needs `samples ≥ 2`.
- **`reparam`**: the pathwise (reparameterization) gradient ∇z log p · ∂z/∂λ plus the closed-form entropy
  gradient. It is later work than the 2014 paper and needs a differentiable target; label it a comparison, not the paper's method.

The paper's Rao-Blackwellization conditions each latent on its Markov blanket.
These targets don't expose that structure, so the engine doesn't fake it; disclose the omission.

## Schedules

- `adagrad` (default, rate 0.1): per-parameter step `rate · g / √Σg²`, as in the paper's experiments.
- `robbins-monro` (rate 0.05): ρₜ = `rate` · (t + `delay`)^−`forget`, `delay` ≥ 0 (default 1),
  `forget` in (0.5, 1] (default 0.7), satisfying Σρ = ∞ and Σρ² < ∞.

log σ is clamped to [−10, 5]. A non-finite gradient marks that run `diverged` and stops updating it.

## State

`VariationalState`: `target`, `dimension`, `normalized`, `samples`, optional `optimum`, and `runs[]` in
estimator order. Each run has `estimator`, `mean`, `sd`, `gradient` (2d values, means first), `draws`
(the first `draws` samples from the q used this step, flattened by row), `diverged`, and after the first step:

- `elbo`: this step's Monte Carlo ELBO estimate. Shared draws make it identical across runs at step 1.
- `average`: exponential moving average (weight 0.05) of `elbo` for a readable trace.
- `variance`: sum over parameters of the estimated variance of the averaged gradient (per-term variance / S).
  Compare it across runs on the same step; absent with one sample.

Step 0 is the starting q. Seek backward or replay with the same seed for identical runs.

## Density for contours

`commands.Density({ axes, lower, upper, size, at })` is read-only. It returns `values`, the log target
density on a 1D line (`axes` of length 1, `size` points) or a 2D grid (`size × size`, row-major, second
axis outer) through `at` (default zeros). Pass the grid to the
[field engine](../visualizations/field.md) for contours and paint q's ellipse and `draws` over it.
Exponentiate only after subtracting the maximum.

## Story uses

- **Noisy compass:** plot each run's `gradient` arrow per step on the same contours; `variance` beside it.
- **Variance budget:** compare `samples` needed for equal `variance` across estimators.
- **Mean-field shrinkage:** the `gaussian` optimum shows an exact KL(q‖p) fit narrower than the target.
- **Mode seeking:** start a `mixture` run between modes and watch it commit.

These are illustrative computations, not the paper's reported experiments. Keep reported results
from the paper in a separate, cited visual.
