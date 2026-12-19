# Causal modeling: does extra review slow down pull requests?

Pass this object to `CracktroSim.causal(config)`. In this fictional repository,
half the PRs are hard. Hard PRs are more likely to get extra review and less
likely to merge the same day. How would the **same PRs** fare under each policy?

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

The [interactive lab](statistics/causal.js) uses the same config. Advance,
rewind or reset with the lab controls. Read the differences in percentage
points (pp), not relative percentages; a dash means not yet estimable.

## Read the graph

* **Confounder:** `extra ← hard → fast`. Among usual reviews, 10% are hard;
  among extra reviews, 90% are hard. The same-day rate falls from 74% to 36%
  in the pooled comparison, even though it rises from 80% to 90% on easy PRs
  and 20% to 30% on hard ones. This is Simpson's paradox.
* **Mediator:** `extra → help → fast`. The intervention replaces the `extra`
  mechanism, cutting its incoming edge, and recomputes descendants. Holding
  `help` fixed would block the effect we want. At the original 50:50 mix,
  the rates under usual and extra review are 50% and 60%.
* **Collider:** `extra → highlight ← fast`. Restricting to highlighted PRs
  (extra review **or** fast merge) guarantees all remaining usual reviews
  merged fast. The selected association is now −64 pp. Selection is factual:
  paired outcomes for this cohort keep its membership fixed, not the set
  that would be highlighted under each policy.

These are population targets, not measured GitHub behavior. Standardizing
the two observed within-difficulty differences to the population mix identifies
the total effect **if** treatment is well defined and consistent, PRs do not
interfere, both treatments have support in each stratum (positivity), and
potential outcomes are independent of assignment given difficulty (conditional
exchangeability). Shared reviewer queues could break these assumptions.
`assumptions` is required text (1–512 characters), not a proof. A pre-treatment
variable can itself be a collider. The worker neither discovers a graph nor
checks back-door sufficiency or learns mechanisms from observational data.

## Worker contract

Declare 2–24 nodes in topological order. Use unique ASCII identifiers starting
with a letter, then letters, digits or underscores (32 characters total).
Each node has exactly one mechanism:

* `draw`: an independent shared `Distribution` (constant, uniform, Bernoulli,
  normal, lognormal, exponential or triangular).
* `equation`: a finite number expression using `value`, earlier `ref` or
  `op` with two `args` (`add`, `sub`, `mul`, `div`, `min`, `max`). No lags;
  depth ≤12 and ≤256 expression nodes across the graph.
* `probability`: the same expression, required in [0,1], compared against
  one independent uniform draw per unit and node to produce 0 or 1.

Use distinct roles: binary `treatment` A, numeric `outcome` Y, optionally
binary `stratum` (not a descendant of A) and binary `selection` (keep ones).
Without external rows each step draws `batch` independent units (1–1024,
default 256). With `data: survey.sample` (or a dataset or materialized
population), each numeric or boolean input column is available by name
before the first node. Categorical columns declared as individual, arm, pair,
cohort or stratum labels travel with the exported rows. They cannot appear in
equations; supply numeric indicators for those. Keep treatment and outcome in the graph, not the
input. `batch` defaults to the input row count; set it explicitly for more
than 1,024 rows. The worker cycles through the rows in order, so additional
passes generate fresh noise for the same individuals, not new individuals.
Only the first 128 rows feed downstream analyses via `state.data`; group
estimates use every trial. For each unit,
reuse the entire noise vector in the factual and alternate treatment worlds.
This coupling is a **model assumption**: shared thresholds imply monotone
responses where probabilities increase. Marginal rates alone do not identify
individual effects. These are simulated counterfactuals, not inference of
unobserved noise for a real PR.

`CausalState.groups` contains the population, then optional strata 0 and 1,
then optional selected cohort. Each reports factual `counts` by arm,
`observed` conditional means named `A=0` and `A=1` (empty arms omitted),
`interventions` means for both policies over the entire group, `association`
(observed difference when both arms occur), and `effect` (mean paired
difference). All contrasts are 1 minus 0. Empty groups have no effect or
intervention estimates. Means and paired effects include Monte Carlo `stderr`
from two units onward, not uncertainty in assumptions. `standardized` is
absent unless both arms occur in both strata. Sparse cells can still mislead.

`samples` and summaries accumulate; `data` retains only the first 128 aligned
rows of factual nodes plus `Y(0)` and `Y(1)` for empirical distributions.
Wait for a nonempty snapshot before composing; exclude potential outcomes
from observational analyses. The host retains up to eight checkpoints; long
rewinds may replay from zero. Use `sim.cancel()` to interrupt long runs.

## References

* Hernán and Robins, [Causal Inference: What If](https://miguelhernan.org/whatifbook),
  chapters 1–3 and 6–8: standardization, identification and selection.
* Pearl, [Causal inference in statistics: An overview](https://doi.org/10.1214/09-SS057):
  structural equations, interventions and counterfactuals.
* [Seeing Theory: Basic Probability](https://seeing-theory.brown.edu/basic-probability/index.html):
  repeated sampling and comparing empirical results with theoretical targets.
