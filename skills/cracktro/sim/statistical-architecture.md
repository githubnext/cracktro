# Statistical engine integration rules

For changing the six statistical workers (`population`, `monteCarlo`, `inference`, `bayes`,
`regression`, `causal`).

- Reuse the simulator host for schema coercion, JSON transport, Mulberry32 state, deadlines,
  yielding, reset, disposal, watch, checkpoints and seek. No new generator or transport.
- Pipeline/workflow graphs, agents, dynamics, PDE/traffic, physics, UAS, work queue, handshake,
  capacity, sky and the non-replayable π workers are not statistical services: leave their
  lifecycles and seeds alone.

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
- Raw column datasets stay valid; prefer passing a sample directly to `data`. Generated populations
  must be materialized by population before reuse. Never infer a causal effect from a fitted
  coefficient.
- Factories return worker options. Each full domain state adds `report` (engine, seed, logical step,
  algorithm, assumptions, warnings, diagnostics, estimates) beside the domain fields.
- Only model code passes a trial function to `statistics.replicate(ctx, pending, target, trial,
  work)`: it increments `pending.samples` before each trial and yields between trials; the model
  commits pending state only at the batch boundary.
- Named streams derive separately from the seed; legacy draws use `ctx.random`. Catalog metadata
  lives on `statistics.catalog`, not in the UI.
