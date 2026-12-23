---
keywords: statistical workers, monteCarlo, inference, bayes, regression, causal, population
---

# Statistical worker catalog

Generated from `CracktroSim.statistics.catalog`. Regenerate from the skill directory
with `node sim/catalog.mjs`. Each JSON block is a runnable `config`; see the
[composition guide](../simulator-statistics.md#statistics-lab) and [review lab](review/index.html).

Run `node "$SKILL_DIR/scaffold.mjs" --dir talk --with statistics` for all six
workers or select individual modules below. Load only `sim.js` after `runtime.js`.
Pass the factory result and a seed to `CracktroSim.attach` in a slide module.

Use `CracktroSim.statistics.dataFrom(state, target)` to pass observations.
For fixed regression holdouts, spread `statistics.splitFrom(state, validationCount, testCount, seed)`
into the fit configuration. For power, pass `statistics.powerFrom(pilotState, experimentName, size)`
to `CracktroSim.inference`. These helpers accept completed snapshots' `state`, not live workers.

## population

Generate or import individuals and select a sample.

`CracktroSim.population(config)` · `--with population` · [worker](../engine/population.js)

- Inputs: Population, Dataset, Distribution
- Outputs: Sample, Dataset, bias
- Compose with: [inference](#inference), [bayes](#bayes), [regression](#regression), [causal](#causal)
- Limits: rows: 10000, cells: 50000, columns: 32, cohorts: 128
- Seed deterministic: true · replay: true
- Assumptions: Rows identify individuals; repeated indices represent repeated draws.
- Limitations: Selection weights are not analysis weights.

```json
{
  "population": {
    "size": 50
  },
  "attributes": [
    {
      "name": "x",
      "distribution": {
        "kind": "uniform",
        "min": 0,
        "max": 1
      }
    }
  ],
  "outcome": "x",
  "count": 20
}
```

## monteCarlo

Replicate paired scalar experiments using common random numbers.

`CracktroSim.monteCarlo(config)` · `--with monte-carlo` · [worker](../engine/monte-carlo.js)

- Inputs: Distribution
- Outputs: means, paired deltas, quantiles, histograms
- Compose with: [inference](#inference)
- Limits: batch: 1000000000, inputDraws: 1000000000, experiments: 8, inputs: 32, bins: 128, reservoir: 2048
- Seed deterministic: true · replay: true
- Assumptions: Independent trials; corresponding input slots share uniforms across experiments.
- Limitations: Reservoir quantiles are approximate. Mean intervals use a normal approximation.

```json
{
  "experiments": [
    {
      "name": "baseline",
      "inputs": [
        {
          "kind": "constant",
          "value": 0
        }
      ]
    },
    {
      "name": "policy",
      "inputs": [
        {
          "kind": "normal",
          "mean": 0.5,
          "sd": 1
        }
      ]
    }
  ]
}
```

## inference

Estimate sampling uncertainty, compare arms or simulate test power.

`CracktroSim.inference(config)` · `--with inference` · [worker](../engine/inference.js)

- Inputs: Dataset, Sample, Population, standardized effect
- Outputs: interval, test, power
- Compose with: —
- Limits: batch: 100000, work: 1000000, comparisons: 100, size: 10000
- Seed deterministic: true · replay: true
- Assumptions: Permutation requires exchangeability under the null. Power assumes a known variance z test.
- Limitations: Resampling does not undo selection bias.

```json
{
  "method": "paired",
  "a": "a",
  "b": "b",
  "data": {
    "columns": [
      {
        "name": "a",
        "values": [
          1,
          2,
          3
        ]
      },
      {
        "name": "b",
        "values": [
          1,
          4,
          4
        ]
      }
    ]
  }
}
```

## bayes

Update a prior one observation at a time and predict the next observation.

`CracktroSim.bayes(config)` · `--with bayes` · [worker](../engine/bayes.js)

- Inputs: Dataset, Sample, Population, prior, truth
- Outputs: posterior, predictive
- Compose with: —
- Limits: observations: 10000, betaShape: 1000
- Seed deterministic: true · replay: true
- Assumptions: Observations are conditionally independent.
- Limitations: Conjugate or binary families only; beta shapes are positive integers.

```json
{
  "family": "beta",
  "alpha": 1,
  "beta": 1,
  "truth": 0.6,
  "count": 20
}
```

## regression

Split observations, fit linear or logistic models and score predictions.

`CracktroSim.regression(config)` · `--with regression` · [worker](../engine/regression.js)

- Inputs: Dataset, Sample, Population, optional fixed partition
- Outputs: coefficients, residuals, prediction
- Compose with: —
- Limits: rows: 512, predictors: 8
- Seed deterministic: true · replay: true
- Assumptions: Rows are independent; the chosen link and predictors specify the conditional mean.
- Limitations: Regression alone does not identify a causal effect.

```json
{
  "predictors": [
    "x"
  ],
  "response": "y",
  "data": {
    "columns": [
      {
        "name": "x",
        "values": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "name": "y",
        "values": [
          2,
          4,
          5,
          9
        ]
      }
    ]
  }
}
```

## causal

Compare factual associations to paired interventions in an ordered structural model.

`CracktroSim.causal(config)` · `--with causal` · [worker](../engine/causal.js)

- Inputs: Dataset, Sample, Population, DAG
- Outputs: Dataset, association, paired effect
- Compose with: [inference](#inference), [bayes](#bayes), [regression](#regression)
- Limits: batch: 1024, nodes: 24, retainedRows: 128
- Seed deterministic: true · replay: true
- Assumptions: Intervention worlds reuse each individual's exogenous noise.
- Limitations: Inputs cycle in row order. Categorical identifiers and cohorts are metadata, not equation inputs. Only the first 128 units are published as data; group estimates use all units. Identification depends on the declared equations and assumptions.

```json
{
  "nodes": [
    {
      "name": "A",
      "draw": {
        "kind": "bernoulli",
        "p": 0.5
      }
    },
    {
      "name": "Y",
      "equation": {
        "ref": "A"
      }
    }
  ],
  "treatment": "A",
  "outcome": "Y",
  "assumptions": "Random assignment, no interference."
}
```
