# Statistical architecture and migration inventory

The worker boundary is `sim.js` / `sim.proto` (as in #341). `create` and
`attach` own worker lifecycle, deadlines, reset, watch, full state, seek and
shutdown. Never start a nested worker or send code. Pipeline (including
workflow graphs), agents, dynamics and the scalar Monte Carlo model from
#343 already use this boundary. Leave pipeline, agents, dynamics, PDE/traffic,
physics, UAS replay and custom workers (capacity, handshake, sky, work queue
and the independent pi example) alone.

Before migration:

| Model | Reuse | Gap to close |
| --- | --- | --- |
| Population | finite frame, mixture, derived attributes, random/weighted/biased/cluster/stratified selection, cohort distance | private column slicing and weights; sample indices lost when passing just data |
| Monte Carlo | aligned uniforms, transformations, thresholds, paired deltas, Welford variance, reservoir ranks, histogram tails | private resumable batch loop; mean/ciLow/ciHigh rather than estimates; unbounded batch |
| Inference | sample means, bootstrap, permutation/sign flip, standardized differences, normal power and family error | copied batch loop and reservoir recording; implicit arms |
| Bayes | beta/binomial inversion, normal and binary likelihoods, sequential updates and prediction | column or generated truth; no common provenance |
| Regression | correlation, shuffled partitions, Cholesky/IRLS, ridge, scores, residuals, influence and prediction | private partition, coefficients and scores only |
| Causal | ordered structural expressions, shared exogenous noise, factual and paired interventions, strata and selection | copied batch loop, generated roots only, capped factual extract |

Keep the existing mulberry32 sequence, distribution descriptors and draws,
expression validator, normal quantile, moments, Algorithm R and nearest ranks
in `CracktroSim.statistics` or the adjacent simulator API. Generalize these
in place, not in another script or transport. Replace local error constructors
with `statistics.invalid`. Keep domain-specific validation and interpretation
in each engine. No legacy public shape is removed or deprecated; prefer
`state.report` over reconstructing metadata from model-specific fields.

Composition passes values, not live workers: `data` accepts a Dataset, Sample
or populated Population, normalized to a validated dataset before dispatch.
Boolean columns normalize to 0/1; explicitly handle missing observations
before fitting. A paired comparison uses aligned columns. Causal root nodes
can bind a `column` from `data`. Monte Carlo estimates can parameterize
power with an explicit standardized effect. The existing model-specific
state remains available alongside the shared report.
