---
keywords: statistical validity, analytical robustness, selection bias, Simpson's paradox, effective sample size, sensitivity analysis, multiverse, multiple comparisons, causal inference, forecasting
---

# What conclusion survives the evidence?

Correct rows can still tell the wrong story. [Both workloads got worse](statistical-examples.md#a-simpsons-paradox)
even though the pooled success rate rose. Review **each material claim**, not
every number. Use the table to load only the checks the design and stakes need.
No new service, simulator, score or evidence file required.

## Classify before selecting checks

Extend the [measurement contract](adx/query-intent.md#one-contract-per-active-id)
before looking at results. Reuse its IDs, definitions and provenance. For a
paper or imported dataset use the same questions in the existing claim record;
for analysis only, use the permitted report. Disclose prior exposure to results.

Record **claim type(s), target population, observation unit, independent
sampling or assignment unit and why, estimand** (the quantity sought, including
weights and horizon), **baseline and scope of generalization**. Distinguish
what happened from what to do about it. State what difference would matter
and to whom. Mark unknowns; don't invent a sampling design.

| Claim | Risk → check |
|---|---|
| Descriptive observation | Complete census of the stated frame → verify coverage and scope, then stop. No automatic inference. |
| Population estimate | Unseen members → [selection and bounds](#who-could-be-observed), [design-aware uncertainty](#how-large-and-how-uncertain). |
| Group comparison | Unequal mix or repeat exposure → [stratify](#what-changed-within-groups) and [check dependence](#dependence-and-precision). |
| Temporal trend | Changing windows or composition → [align periods and cohorts](#time-and-prediction). |
| Association | Common causes or influential cases → examine stratified relationships, residuals and [influence](#which-choices-matter). |
| Prediction | Leakage or drift → [future holdout, baseline and prediction uncertainty](#time-and-prediction). |
| Causal effect | Nonrandom assignment → [identify the effect](#what-would-have-happened-instead) or report association. |
| Counterfactual | Unobserved alternative → separate identification from a conditional scenario; vary its assumptions. |
| Decision or recommendation | Wrong action near a boundary → compare costs, benefits and plausible effects against a justified threshold; [stress-test](#which-choices-matter) the decision. |

Combine applicable rows. For consequential findings plan the primary analysis,
[sensitivity checks](#which-choices-matter) and [search limits](#how-was-this-finding-selected) now. For
queries, keep these out of [blind reconstruction](adx/intent-validation.md#reverse-translation).
After the existing checks, compare **actual observations** with the assumptions
before approving copy. A fixture proves neither representativeness nor stability.

Stay within source permissions for every variant. [ADX and SQL](adx/query-intent.md#before-execution):
authorized bounded read-only requests only; respect ADX demo-only restrictions
in public repositories. [CAO](cao-mining.md): named queries only. Respect
[GitHub mining](github-usage-mining.md) caps, paper and dataset licenses,
suppression and privacy rules. Don't reconstruct hidden cells by differencing,
or expose private rows, small groups or identifiers in reports or controls.
Unavailable detail stays unverified.

## Who could be observed?

Trace **target → observable → recorded → eligible → analyzed population**.
For each transition give the inclusion mechanism, counts in the same units,
loss and reason by group/period where possible. Mark unknown losses explicitly.
Compare retained and lost groups on available pre-existing characteristics.

- Who opts in? Check selection, self-selection, survivorship, nonresponse
  and missing-not-at-random outcomes. Do inactive or deleted entities disappear?
  Can prolific entities enter repeatedly or get more opportunities to succeed?
- Who enters late (left truncation), or hasn't finished by cutoff (right
  censoring)? Check incomplete retention windows, reporting and ingestion lag,
  instrumentation or collection-policy changes and population turnover.
- **Unavailable is not negative.** Separate a recorded failure from no signal
  and no opportunity. For known eligible binary outcomes bound missing cases
  both ways; justify any tighter assumptions. Don't count unfinished cases as
  failures by default. If transport to the target is unsupported, name the
  narrower population visibly. See [surviving repositories](statistical-examples.md#b-survivorship-bias).

## What changed within groups?

For a material aggregate comparison, name plausible drivers of **both**
exposure and outcome: repository, organization, team, workload, language,
maturity, task complexity, project size or period. Check support in each
cell. Avoid conditioning on colliders or post-treatment variables; finer
breakdowns aren't automatically less biased.

Compare pooled totals with within-group estimates and group shares. Where
meaningful, apply the **same justified reference shares** to each period's
group rates and sum. Compare observation vs equal-group weights and matched
or stable cohorts. Show the change at fixed mix alongside the pooled change;
with baseline shares, the remainder reflects reweighting at final rates.
Flag reversals (Simpson's paradox), attenuation, sparse or absent cells and
mix-driven gains. Don't impute an absent rate as zero. Keep the original
estimand; label a typical group or common mix as a different question.

## Dependence and precision

Report **observations and independent units**, by arm where relevant.
Jobs share runs, runs share repositories, PRs share developers, users repeat,
windows overlap and incidents hit many workloads. Identify nesting, crossed
clusters, pairs and temporal autocorrelation. Count at the level of independent
variation relevant to the claim; cluster count isn't automatically effective
sample size. Millions of events can be [pseudoreplication](statistical-examples.md#c-pseudoreplication).

Analyze paired changes together. If justified, aggregate to independent units
(check weighting), use cluster-aware errors, resample whole independent
clusters or contiguous time blocks of justified length, or fit a supported
hierarchical model. Preserve the design through transformations and resampling.
If independence, sufficient replication or a suitable method is missing,
restrict the finding to description. No universal minimum sample size.

## How large and how uncertain?

For inference give the effect, units, interval type, level, method and
assumptions. Choose a confidence or credible interval for the contrast, not
just separate arm intervals. Show absolute and relative effects where useful:
20% to 30% is +10 percentage points (risk difference), +50% relative
(risk ratio 1.5). Avoid ratios over zero. For tails, compare like quantiles.
For a future observation use prediction uncertainty.

Separate sampling variability from measurement error, model uncertainty,
Monte Carlo error, numerical or query approximation and systematic bias.
More draws reduce simulation noise, not selection bias. Propagate joint
uncertainty through derived quantities (e.g. recompute the entire ratio in
each paired resample), rounding, chart bounds and decisions.

Compare the interval with the minimum practically important effect. A
detectable shift may be immaterial. Don't use an automatic p-value cutoff
or read non-rejection as equivalence. Prespecify and justify margins:
equivalence needs evidence inside both bounds (e.g. two one-sided tests);
non-inferiority needs the appropriate one-sided bound excluding unacceptable
harm. If meaningful harm and benefit remain plausible, say so.

## Which choices matter?

For consequential findings run a bounded multiverse analysis. **Before
inspecting alternative results**, fix a primary specification and a small
set of defensible alternatives. Choose the forks likely to change the
action, their plausible limits and what
counts as a small change. Include interactions only when jointly credible;
don't cross incompatible assumptions or stop at a favorable answer.

- Consider window length/alignment, baseline, cohort maturity, eligibility,
  deduplication, missing values, outliers, aggregation, weighting, dominant
  entities, thresholds, lags and model specification.
- For influence, measure contributor concentration; leave out each group or
  period in turn or use jackknife influence. Compare mean, median, trimmed
  estimates, quantiles, tails and robust scale (e.g. median absolute deviation).
  For fitted models inspect leverage **and** deletion influence. Does the
  enterprise gain disappear without one repository? Keep legitimate extremes
  in view; justify removal, trimming or winsorization and show the original.
- For **each** specification including the primary, record:
  `change + rationale | same estimand or nearby question | population n / independent n | effect + applicable uncertainty | direction | decision and change`.
  Keep changed targets separate from the same-estimand range.

Report the range, reversals, practical threshold crossings and which groups
or assumptions drive them. Find the [smallest reasonable change](statistical-examples.md#d-sensitivity-reversal)
that flips the headline or action, or state the tested limits within which
none did. A specification range isn't a confidence interval; the fraction
favorable isn't a probability of correctness.

## How was this finding selected?

Record the search family across agents, retries and adaptive query refinements:
metrics, repositories, cohorts, windows, thresholds, segmentations, models
and candidate headlines tried. Include material negative and contradictory
findings. Unknown search history limits confirmation.

Separate exploration from prespecified primary outcomes. Freeze the chosen
analysis before untouched validation or independent replication. For planned
families choose family-wise error control when even one false positive matters,
or false discovery rate control for screening, checking dependence assumptions.
Repeated looks need a justified sequential design, not repeated fixed-sample
tests. An exploratory winner isn't confirmed by rerunning it on the same data.

## What would have happened instead?

For explanations or interventions specify treatment versions, comparator,
outcome, timing, target causal effect and assignment mechanism. Sketch the
data-generating process where helpful: `difficulty → adoption`, `difficulty →
failure`, `adoption → review → failure`. Identify confounders, mediators,
colliders, selection, spillovers and interference. Justify identification
for **this design**: e.g. randomization at the right unit and follow-up, or
consistency, conditional exchangeability and overlap for adjustment. For
difference-in-differences justify parallel untreated trends, not just similar
pre-trends.

Challenge reverse causality, regression to the mean, concurrent interventions,
seasonality, workload changes, differential adoption and population turnover.
Where applicable check placebo dates/outcomes, negative controls, pre-intervention
trends and alternative comparison groups. Passing diagnostics doesn't prove
identification. Without it, [downgrade to association](statistical-examples.md#e-unsupported-causality).
Label simulated counterfactuals **conditional on** the stated mechanisms,
inputs and shared-noise assumptions, not empirical intervention effects.

## Time and prediction

Compare complete periods with equivalent follow-up and calendar exposure.
Check seasonality, holidays, partial periods, reporting lag, structural breaks,
instrumentation, autocorrelation and population or baseline drift. Separate
regimes when measures stop being comparable.

For forecasts specify issue time, horizon and loss. Validate chronologically;
where feasible roll the origin forward and refit using only information
available then, including preprocessing and labels. Guard against leakage
from overlapping outcomes and revised data. Compare out-of-sample errors
at each horizon against a justified simple baseline (last value or same
season). Show prediction intervals and check coverage where possible. Name
extrapolation beyond observed conditions. Historical fit isn't predictive skill.

## Record the decision

In [refresh §6](data-refresh.md) reference §4 and the snapshot. For **population
validity, uncertainty, sensitivity and causal justification separately**,
give a finding with evidence or `N/A` with reason. Record the resulting
interpretation, not a composite score:

| Finding | Publication decision |
|---|---|
| Supported within stated scope | Use the bounded wording, not a stronger inference. |
| Sensitive to assumptions | Qualify visibly or present the competing results together. |
| Inconclusive | Evidence permits materially different answers; withhold the verdict. |
| Contradicted | Block the affected claim and correct its consumers. |
| Unverified | Analysis unavailable or not run; name the gap, withhold dependent assertions. |

Keep independently supported descriptions when stronger claims fail. For
example: `A / population: both periods complete; sampling uncertainty: N/A
(census); sensitivity: pooled +30 pp vs fixed mix −10 pp; causality: N/A
(descriptive); within-workload gain contradicted; show mix; revisit on
workload reclassification`. Carry the decision through
[editorial review](story-review.md), not just a footnote.

## Show the turning point

Put qualifications that change the takeaway **beside the claim**, including
in static and reading views. Not only in notes, hover or a later step.
Use [plot](visualizations/plot.md#uncertainty-and-grouping) for supplied
confidence or prediction bands, distributions and shared-scale small multiples
of stratified outcomes and cohort composition. Label what the bounds cover.
Plot ordered sensitivity curves against a decision line, or rank specifications
as points keyed to assumptions. Show deletion effects as influence diagnostics.
[Decision](visualizations/decision.md#alternative-one-way-sensitivity) compares
one-at-a-time scenario endpoints, not confidence limits or interactions.

When useful let readers change the baseline, exclude the largest repository,
hold cohort mix fixed or vary missing outcomes to find the tipping point.
Show the assumption, denominator, effect and revised recommendation together.
Start at the primary result, permit reset and keep the reversal visible without
interaction. Prefer a few reviewed alternatives to a simulator for routine review.

## Optional simulation

Use [existing workers](simulator-statistics.md) only when the model fits.
Follow the [shared lifecycle](sim/statistical-architecture.md): reviewed model
files, data-only inputs, fixed seed, bounded batches and steps, deadlines,
`cancel()` and close on exit. Record permitted config, seed, version, completed
step and `state.report`; verify replay with `reset` or `seek`. Don't use
partial runs or treat synthetic trials as new observed units.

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
