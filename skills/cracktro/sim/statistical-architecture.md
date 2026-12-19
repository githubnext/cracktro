# Statistical engine inventory and integration decisions

At `fd7b918`, the simulator host already owns schema coercion, JSON transport,
Mulberry32 state, deadlines, yielding, reset, disposal, watch, checkpoints and
seek. Keep it. The pipeline (including workflow graphs), agents, dynamics,
PDE/traffic, physics, UAS, work queue, handshake, capacity, sky and independent
non-replayable teaching π workers are not statistical service implementations.
Leave their lifecycles and seeds alone.

| Worker | Reuse | Gap / decision |
| --- | --- | --- |
| population | imported/mixture frames, expressions, weighted draws, clusters, strata, bias | publish row indices and data together; preserve column kinds through selection |
| monteCarlo | aligned uniforms, paired deltas, histograms, online variance, Algorithm R, quantiles | extract its resumable batch driver; adapt mean/CI to common estimates |
| inference | independent/paired bootstrap, permutation, sampling and power trials | keep trial math and draw order; replace private batch driver |
| bayes | beta inversion, conjugate and binary updates, predictive distributions | consume selected data; keep sequential sufficient statistics |
| regression | split, Cholesky, ridge/IRLS, residuals, prediction | consume selected data; retain fit diagnostics and scores |
| causal | ordered DAG, shared exogenous noise, contrasts and grouped moments | accept external rows; replace private batch driver |

Keep distribution validation/sampling, expressions, Welford updates, normal
quantiles and reservoir slots in `CracktroSim.statistics` or their existing
Sim exports. No new generator or transport. Replace repeated error factories,
manual `.sample.data` unwrapping and per-model lifecycle declarations with
`statistics.invalid`, `statistics.dataset` and `statistics.register`. Raw
column datasets remain valid; prefer passing a sample directly to `data`.
Generated populations must be materialized by population before reuse.
Never infer a causal effect from a fitted coefficient.

The six factories still return worker options. Each full domain state adds
`report` (engine, seed, logical step, algorithm, assumptions, warnings,
diagnostics, estimates); domain fields remain available. Only model code
provides a trial function to `statistics.replicate(ctx, pending, target,
trial, work)`. It increments `pending.samples` before each trial, yielding
between trials; the model commits pending state only at the batch boundary.
Named streams are derived separately from the seed; legacy draws use
`ctx.random`. Catalog metadata lives on `statistics.catalog`, not in the UI.
