---
keywords: statistical architecture, worker integration, JSON transport, schema, Mulberry32
---

# Statistical engine integration rules

- Reuse simulator host for schema coercion, JSON transport, Mulberry32 state, deadlines,
  yielding, reset, disposal, watch, checkpoints and seek. No new generator or transport.
- Change only six workers below. Preserve other workers' lifecycles and seeds.

| Worker | Reuse | Gap / decision |
| --- | --- | --- |
| population | imported/mixture frames, expressions, weighted draws, clusters, strata, bias | publish row indices and data together; preserve column kinds through selection |
| monteCarlo | aligned uniforms, paired deltas, histograms, online variance, Algorithm R, quantiles | extract its resumable batch driver; adapt mean/CI to common estimates |
| inference | independent/paired bootstrap, permutation, sampling and power trials | keep trial math and draw order; replace private batch driver |
| bayes | beta inversion, conjugate and binary updates, predictive distributions | consume selected data; keep sequential sufficient statistics |
| regression | split, Cholesky, ridge/IRLS, residuals, prediction | consume selected data; retain fit diagnostics and scores |
| causal | ordered DAG, shared exogenous noise, contrasts and grouped moments | accept external rows; replace private batch driver |

- Keep distribution validation/sampling, expressions, Welford updates, normal quantiles and
  reservoir slots in `CracktroSim.statistics` or their existing Sim exports.
- Use `statistics.invalid`, `statistics.dataset` and `statistics.register` instead of per-model
  error factories, manual `.sample.data` unwrapping and lifecycle declarations.
- Prefer sample → `data`; raw columns still valid. Materialize generated frames via
  population before reuse. Never infer causal effects from fitted coefficients.
- Factories return worker options. Each full domain state adds `report` (engine, seed, logical step,
  algorithm, assumptions, warnings, diagnostics, estimates) beside the domain fields.
- Only model code supplies `trial` to `statistics.replicate(ctx, pending, target, trial,
  work)`. Helper increments `pending.samples` before trials, yields between.
  Commit pending state only at batch boundary.
- Named streams derive separately from the seed; legacy draws use `ctx.random`. Catalog metadata
  lives on `statistics.catalog`, not in the UI.
