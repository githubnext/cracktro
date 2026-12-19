# Causal modeling: does extra review slow down pull requests?

Config for `CracktroSim.causal(config)`. Fictional repository: half the PRs are hard; hard PRs are
more likely to get extra review and less likely to merge the same day. How would the **same PRs**
fare under each policy?

```json
{
  "batch": 500,
  "treatment": "extra",
  "outcome": "fast",
  "stratum": "hard",
  "selection": "highlight",
  "assumptions": "Difficulty alone confounds review and merge. Both reviews are possible at each level. Consistent treatment, independent PRs, no interference.",
  "nodes": [
    {"name":"hard","draw":{"kind":"bernoulli","p":0.5}},
    {"name":"extra","probability":{"op":"add","args":[
      {"value":0.1},{"op":"mul","args":[{"value":0.8},{"ref":"hard"}]}
    ]}},
    {"name":"help","equation":{"op":"mul","args":[{"value":0.1},{"ref":"extra"}]}},
    {"name":"fast","probability":{"op":"add","args":[
      {"op":"sub","args":[{"value":0.8},{"op":"mul","args":[{"value":0.6},{"ref":"hard"}]}]},
      {"ref":"help"}
    ]}},
    {"name":"highlight","equation":{"op":"max","args":[{"ref":"extra"},{"ref":"fast"}]}}
  ]
}
```

```js
const sim = CracktroSim.create({ ...CracktroSim.causal(config), seed: 42 });
await sim.ready;
await sim.step(10);
await sim.seek({ step: 2 });
await sim.reset({ seed: 42 });
await sim.close();
```

The [interactive lab](statistics/causal.js) uses this config. Read differences in percentage points
(pp), not relative percentages; a dash means not yet estimable.

## Read the graph

* **Confounder** `extra ← hard → fast`: 10% of usual reviews and 90% of extra reviews are hard.
  Pooled same-day rate falls 74% → 36% though it rises 80% → 90% on easy and 20% → 30% on hard PRs
  (Simpson's paradox).
* **Mediator** `extra → help → fast`: the intervention replaces the `extra` mechanism (cutting its
  incoming edge) and recomputes descendants. Holding `help` fixed would block the wanted effect. At
  the original 50:50 mix, usual vs extra review give 50% vs 60%.
* **Collider** `extra → highlight ← fast`: restricting to highlighted PRs (extra review **or** fast
  merge) makes every remaining usual review fast; the selected association is −64 pp. Selection is
  factual: paired outcomes keep this cohort's membership fixed, not the set highlighted under each
  policy.

These are population targets, not measured GitHub behavior. Standardizing the two within-difficulty
differences to the population mix identifies the total effect **only if**: treatment is well
defined and consistent, PRs do not interfere (shared reviewer queues could break this), both
treatments occur in each stratum (positivity), and potential outcomes are independent of assignment
given difficulty (conditional exchangeability).

- `assumptions` is required text (1–512 characters), not a proof.
- A pre-treatment variable can itself be a collider.
- The worker does not discover graphs, check back-door sufficiency or learn mechanisms from data.

## Worker contract

**Nodes**: 2–24 in topological order; unique ASCII identifiers (letter first, then letters, digits
or underscores; ≤ 32 characters). Exactly one mechanism each:

* `draw`: independent shared `Distribution` (constant, uniform, Bernoulli, normal, lognormal,
  exponential, triangular).
* `equation`: finite expression of `value`, earlier `ref`, or `op` with two `args` (`add`, `sub`,
  `mul`, `div`, `min`, `max`). No lags; depth ≤ 12, ≤ 256 expression nodes across the graph.
* `probability`: same expression, must lie in [0,1]; compared with one independent uniform per unit
  and node to give 0 or 1.

**Roles**: binary `treatment` A, numeric `outcome` Y, optional binary `stratum` (not a descendant
of A) and binary `selection` (keeps ones).

**Units**:

- Without external rows each step draws `batch` independent units (1–1024, default 256).
- With `data: survey.sample` (or a dataset or materialized population), each numeric or boolean
  input column is available by name before the first node. Categorical columns declared as
  individual, arm, pair, cohort or stratum labels travel with exported rows but cannot appear in
  equations (supply numeric indicators). Keep treatment and outcome in the graph, not the input.
- `batch` defaults to the input row count; set it explicitly above 1,024 rows. Rows cycle in order:
  extra passes give fresh noise for the same individuals, not new individuals.
- Each unit reuses its entire noise vector in the factual and alternate worlds. This coupling is a
  **model assumption** (shared thresholds imply monotone responses where probabilities increase).
  Marginal rates alone do not identify individual effects; these are simulated counterfactuals,
  not inference of unobserved noise for a real PR.

**State**: `CausalState.groups` = population, then optional strata 0 and 1, then optional selected
cohort. Each has factual `counts` by arm, `observed` conditional means `A=0`/`A=1` (empty arms
omitted), `interventions` (both policies over the whole group), `association` (observed difference
when both arms occur) and `effect` (mean paired difference).

- All contrasts are 1 minus 0. Empty groups have no effect or intervention estimates.
- Means and paired effects carry Monte Carlo `stderr` from two units on, not assumption
  uncertainty. `standardized` appears only when both arms occur in both strata; sparse cells can
  still mislead.
- `samples` and summaries accumulate over every trial; `data` keeps only the first 128 aligned rows
  of factual nodes plus `Y(0)` and `Y(1)`. Wait for a nonempty snapshot before composing; exclude
  potential outcomes from observational analyses.
- ≤ 8 checkpoints are kept (long rewinds may replay from zero); `sim.cancel()` interrupts long runs.

## References

* Hernán and Robins, [Causal Inference: What If](https://miguelhernan.org/whatifbook),
  chapters 1–3 and 6–8: standardization, identification and selection.
* Pearl, [Causal inference in statistics: An overview](https://doi.org/10.1214/09-SS057):
  structural equations, interventions and counterfactuals.
* [Seeing Theory: Basic Probability](https://seeing-theory.brown.edu/basic-probability/index.html):
  repeated sampling and comparing empirical results with theoretical targets.
