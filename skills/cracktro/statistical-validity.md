---
keywords: statistical validity, analytical robustness, selection bias, Simpson's paradox, effective sample size, sensitivity analysis, multiverse, multiple comparisons, causal inference, forecasting
---

# What conclusion survives the evidence?

[Success rose overall, fell in both workloads](statistical-examples.md#a-simpsons-paradox).
Review material claims only. Combine applicable rows; scale effort to stakes.

## Classify before selecting checks

[Contract first](adx/query-intent.md#first-read). Per claim ID, record:
`type | target population | observation unit | independent sampling/assignment unit + why | estimand (weights, horizon) | baseline | generalization limits`.
Papers/imports: use existing claim record. Analysis only: permitted report.
Flag unknowns and prior exposure to results.

| Claim | Risk → check |
|---|---|
| Descriptive observation | Exact census count → verify coverage and scope. No inference needed. |
| Population estimate | Undercoverage → [selection, bounds](#who-could-be-observed), [uncertainty](#how-large-and-how-uncertain). |
| Group comparison | Mix shifts, repeats → [stratify](#what-changed-within-groups), [check dependence](#dependence-and-precision). |
| Temporal trend | Drift → [align periods and cohorts](#time-and-prediction). |
| Association | Common causes, outliers → compare strata, residuals and [influence](#which-choices-matter). |
| Prediction | Leakage → [holdout matching deployment](#time-and-prediction), baseline, prediction interval. |
| Causal effect | Confounding → [justify identification](#what-would-have-happened-instead) or report association. |
| Counterfactual | Unobserved alternative → separate identified effect from model scenario. |
| Decision or recommendation | Borderline benefit → justify threshold against costs; [stress-test action](#which-choices-matter). |

Plan [specifications](#which-choices-matter) and [search limits](#how-was-this-finding-selected)
before results. Withhold from [blind reconstruction](adx/intent-validation.md#reverse-translation).
Test assumptions against observations, not fixtures.

Every variant: [authorized bounded read-only access](adx/query-intent.md#before-execution).
ADX in public repos: demo only. [CAO](cao-mining.md): named queries only.
Honor [GitHub caps](github-usage-collect.md), licenses and suppression rules.
No hidden-cell reconstruction by differencing. No sensitive rows, small groups
or identifiers in reports or controls.

## Who could be observed?

**Target → observable → recorded → eligible → analyzed population.**
Per transition: inclusion rule, counts and losses by group/period, reason
or unknown. Compare retained vs lost on pre-existing traits.

- Selection: opt-in, [survivorship](statistical-examples.md#b-survivorship-bias),
  nonresponse, missing-not-at-random outcomes, deleted/inactive entities,
  repeat entries, unequal opportunities, turnover.
- Timing: left truncation, right censoring, incomplete retention windows,
  reporting/ingestion lag, instrumentation or collection-policy changes.
- Missing ≠ failed ≠ no opportunity. Known eligible binary outcomes:
  bound missing cases both ways; justify tighter bounds. Can't generalize?
  Name the narrower population on slide.

## What changed within groups?

Stratify on plausible drivers of **both** exposure and outcome: repository,
organization, team, workload, language, maturity, complexity, size, period.
Avoid colliders and post-treatment adjustment. Sparse cells? Flag them.
Absent rate ≠ zero.

Compare pooled vs within-group rates and shares. With common support,
standardize to one justified mix. With baseline shares, pooled change minus fixed-mix
change gives the mix contribution at final rates. Flag attenuation or
reversal (Simpson's paradox). Compare equal-group vs observation weights,
matched or stable cohorts. Label changed estimands; don't replace the original.

## Dependence and precision

Report **observations and independent units** per arm. Check jobs → runs →
repositories, PRs per developer, repeated users, shared incidents, overlapping
windows and autocorrelation. [Event count](statistical-examples.md#c-pseudoreplication)
and cluster count needn't equal effective sample size.

Preserve pairs. Match design: aggregate to independent units (check weights),
cluster-aware errors, whole-cluster bootstrap, contiguous block bootstrap
(justify length) or hierarchical model. Insufficient replication or dependence
unaccounted for → descriptive only. No universal minimum n.

## How large and how uncertain?

Inference: effect + confidence or credible interval **for the contrast**,
units, level, method, assumptions. 20% → 30%: risk difference +10 percentage
points (pp), relative change +50%, risk ratio 1.5. Tails: compare like quantiles.

Separate sampling, measurement, model, Monte Carlo and approximation errors
from systematic bias. Preserve covariance through derivations (recompute
ratios per paired resample); carry bounds into charts and decisions.

Compare interval to minimum practical effect, not an automatic p-value cutoff.
Detectable ≠ useful. Non-rejection ≠ equivalence. Justify margins up front:
equivalence needs both bounds met (e.g. two one-sided tests); non-inferiority
needs a one-sided bound excluding unacceptable harm.

## Which choices matter?

Consequential finding → bounded multiverse. **Before inspecting alternatives**,
fix primary specification, plausible ranges and smallest meaningful increments.
Run all chosen variants. Combine only compatible assumptions.

- Forks: window length/alignment, baseline, cohort maturity, eligibility,
  deduplication, missingness, outliers, aggregation, weights, dominant
  contributors, thresholds, lags, model.
- Influence: contributor concentration, leave-one-group/period-out, jackknife,
  mean vs median, trimmed estimates, quantiles, tails, median absolute deviation.
  Fitted models: leverage **and** deletion influence. Preserve legitimate
  extremes; justify removal, trimming or winsorization and show originals.

Per specification, including primary:
`change + rationale | same estimand or nearby question | population n / independent n | effect + applicable uncertainty | direction | decision change`.

Report same-estimand range, reversals, threshold crossings, drivers and
[smallest change that flips the action](statistical-examples.md#d-sensitivity-reversal)
or tested limits if none. Range ≠ confidence interval. Fraction favorable
≠ probability of correctness.

## How was this finding selected?

Log search across agents, retries and adaptive queries: metrics, repositories,
cohorts, windows, thresholds, segments, models, headlines. Include material
negative and contradictory results. Unknown search history limits confirmation.

Prespecify primary outcomes. Exploratory winner → freeze analysis before
untouched holdout or independent replication. One false positive costly →
family-wise error control. Screening → false discovery rate control. Check
dependence assumptions. Repeated looks → sequential design.

## What would have happened instead?

Specify treatment, comparator, outcome, timing, target effect and assignment.
Map confounders (`adoption ← difficulty → failure`), mediators, colliders,
selection, spillovers and interference.

Justify identification: randomization unit and follow-up; adjustment requires
consistency, conditional exchangeability and overlap; difference-in-differences
requires parallel untreated trends, not just similar pre-trends.

Rivals: reverse causality, regression to mean, concurrent interventions,
seasonality, workload changes, differential adoption, turnover. Probe placebo
dates/outcomes, negative controls, pre-trends and alternative comparators.
No identification → [association only](statistical-examples.md#e-unsupported-causality).
Simulated counterfactuals: state mechanisms, inputs and shared-noise assumptions;
label scenarios, not empirical effects.

## Time and prediction

Align follow-up and calendar exposure. Check seasonality, partial periods,
reporting lag, structural breaks, instrumentation, autocorrelation and
population/baseline drift. Split incomparable regimes.

Hold out the deployment unit (e.g. whole repositories for unseen repositories).
Forecasts: validate chronologically, preferably rolling origin. At each cutoff
refit preprocessing and model using only then-available data and labels.
Check leakage from overlapping outcomes and revisions. Compare holdout loss
per horizon against a justified baseline (last value or same season). Report
prediction intervals, coverage where estimable and extrapolation limits.

## Record the decision

[Refresh §6](data-refresh.md#statistical-review-on-refresh): cite §4 and snapshot.
Rate **population validity, uncertainty, sensitivity and causal justification
separately** with evidence or `N/A` + reason. No composite score.

| Finding | Publication decision |
|---|---|
| Supported within stated scope | Use the bounded wording, not a stronger inference. |
| Sensitive to assumptions | Qualify visibly or present the competing results together. |
| Inconclusive | Evidence permits materially different answers; withhold the verdict. |
| Contradicted | Block the affected claim and correct its consumers. |
| Unverified | Analysis unavailable or not run; name the gap, withhold dependent assertions. |

Preserve valid descriptions. [Example A](statistical-examples.md#a-simpsons-paradox):
`complete census; sampling N/A; pooled +30 pp supported; fixed mix −10 pp;
within-workload gain contradicted; causality N/A (description); show mix;
revisit on workload reclassification`.

## Show the turning point

Decision-changing caveat **beside the claim**, including static and reading views.

- [Plot](visualizations/plot.md#uncertainty-and-grouping): supplied confidence
  or prediction bands, distributions, shared-scale small multiples by cohort
  with mix shares. Label bounds.
- Sensitivity curve + decision line; specification curve keyed to assumptions;
  deletion effects by group. [Decision](visualizations/decision.md#alternative-one-way-sensitivity):
  one-factor endpoints, not confidence limits or interactions.
- Controls: switch baseline, drop largest repository, fix mix or vary missing
  outcomes. Update denominator, effect and recommendation together. Reset to
  primary; show reversal without interaction.

## Optional simulation

Prefer reviewed alternatives for routine checks. [Workers](simulator-statistics.md):
[shared lifecycle](sim/statistical-architecture.md), reviewed model files,
data-only inputs, bounded batches/steps, deadlines, `cancel()` and close on exit.
Log permitted config, fixed seed, version, completed step and `state.report`;
replay via `reset` or `seek`. No partial runs. Trials ≠ observed units.

| Worker | Good use and limit |
|---|---|
| [population](sim/population.md) | Compare biased, stratified and whole-cluster draws from a known frame. Sample means are unweighted; no correction for unknown selection. |
| [inference](sim/inference.md) | Percentile bootstrap for mean differences between equal-size independent arms or independent pairs; permutation needs exchangeable labels, paired sign flips need a valid swap null. `comparisons` uses Bonferroni. Not cluster/block bootstrap or sequential testing. |
| [regression](sim/regression.md) | Inspect OLS training leverage and Cook's distance where defined. Supply chronological `partition` indices per origin; random holdouts aren't backtests. Unpenalized linear prediction bounds are approximate; logistic bounds target probability. |
| [bayes](sim/bayes.md) | Vary priors for binary, beta or known-noise normal updates. Posterior and next-observation bounds assume conditional independence and stable parameters; not hierarchical inference. |
| [causal](sim/causal.md) | Compare associations and paired binary interventions in a supplied graph with shared noise. It doesn't learn the graph or establish identification. |
| [monteCarlo](sim/catalog.md#montecarlo) | Compare aligned scalar scenarios using paired deltas. Simulation standard error isn't empirical uncertainty. |

## Method references

- Simpson (1951), [The Interpretation of Interaction in Contingency Tables](https://doi.org/10.1111/j.2517-6161.1951.tb00088.x): investigate marginal versus conditional comparisons.
- Rubin (1976), [Inference and Missing Data](https://doi.org/10.1093/biomet/63.3.581): justify when the missingness mechanism may be ignored.
- Tukey (1977), [Exploratory Data Analysis](https://searchworks.stanford.edu/view/1464640): inspect distributions and resistant summaries before modeling.
- Efron (1979), [Bootstrap Methods: Another Look at the Jackknife](https://doi.org/10.1214/aos/1176344552): approximate sampling variation by resampling independent units.
- Hurlbert (1984), [Pseudoreplication and the Design of Ecological Field Experiments](https://doi.org/10.2307/1942661): distinguish experimental replication from subsampling.
- Schuirmann (1987), [Two one-sided tests](https://pubmed.ncbi.nlm.nih.gov/3450848/): test equivalence against margins rather than accepting a null.
- Benjamini & Hochberg (1995), [Controlling the False Discovery Rate](https://doi.org/10.1111/j.2517-6161.1995.tb02031.x): screen families of independent tests while controlling expected false discovery proportion.
- Tashman (2000), [Out-of-sample tests of forecasting accuracy](https://doi.org/10.1016/S0169-2070(00)00065-0): compare horizons across rolling origins.
- Ioannidis (2005), [Why Most Published Research Findings Are False](https://doi.org/10.1371/journal.pmed.0020124): reason about power, prior odds and bias, not a universal false-finding rate.
- Gelman & Loken (2013), [The garden of forking paths](https://sites.stat.columbia.edu/gelman/research/unpublished/p_hacking.pdf): recognize data-dependent choices even with one reported test.
- Steegen et al. (2016), [Increasing Transparency Through a Multiverse Analysis](https://doi.org/10.1177/1745691616658637): vary reasonable data-construction decisions.
- Wasserstein & Lazar (2016), [The ASA Statement on p-Values](https://doi.org/10.1080/00031305.2016.1154108): distinguish evidence against a model from effect size or practical importance.
- Simonsohn, Simmons & Nelson (2020), [Specification curve analysis](https://doi.org/10.1038/s41562-020-0912-z): display defensible, nonredundant specifications; visual agreement isn't joint inference.
- Hernán & Robins (2020), [Causal Inference: What If](https://miguelhernan.org/whatifbook): justify identification, adjustment and selection assumptions.
- Cinelli & Hazlett (2020), [Making Sense of Sensitivity](https://doi.org/10.1111/rssb.12348): benchmark how strongly omitted confounding would need to relate to exposure and outcome to overturn a regression result.
