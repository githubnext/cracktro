# Adaptation: design decisions

Produce conceptual decisions, not a learner-state schema or selected algorithm.
[Evidence rules](SKILL.md#evidence-rules).

## Separate the objects

| Object | Meaning | Invariant |
| --- | --- | --- |
| Competency graph | Capabilities, scope, evidence, justified prerequisites | Partial order, not one mandatory route; mark uncertain/contextual edges |
| Modules | Activities targeting competencies | Many activities per competency; multi-skill activity needs evidence for each claim |
| Learner trajectory | One learner's observed activities and evidence | May branch, revisit, pause, or enrich without changing the graph |
| Learner estimate | Competency/version, evidence provenance, task, assistance, exposure, recency, uncertainty | Missing != failed; assisted != independent; probability != diagnosis |

Validate prerequisite edges with experts and assessment evidence, not
co-occurrence alone. Check cycles, missing links, alternate preparation, and
unreachable modules. Preserve learner review, route choice, and overrides where safe.

## Specify a policy

For each recommendation, record **evidence -> trigger -> action -> rationale ->
fallback -> independent recheck**. Expose uncertainty to authors and explain
routes to learners.

| Decision | Trigger/action | Fallback / constraint |
| --- | --- | --- |
| Progress | Sufficient criterion-level independent evidence | Review or equivalent second form; no endless gate |
| Remediate | Supported misconception/prerequisite gap -> targeted activity | Discriminating question or learner choice when uncertain |
| Enrich | Readiness -> harder context or transfer task | Optional; speed alone is not mastery |
| Tune difficulty | Change concept count, steps, distractors, representation, ambiguity, prerequisite load, or time pressure | One axis at a time for causal tests; inaccessible layout/motion is not difficulty |
| Scaffold | Orienting cue -> strategy -> partial step -> worked example -> explanation | Learner-requested help; fade/restore by evidence, not punishment |
| Revisit | Objective and retention interval -> later retrieval | Late return/failure is new evidence, not misconduct |
| Preserve agency | Explain recommendation; allow review, bypass with evidence, alternate routes | Safety/access requirements remain explicit |

## Model reference

| Family | Estimates / use | Trade-off | Sources |
| --- | --- | --- | --- |
| Expert rules | Explicit criteria; transparent at small scale | Brittle; checklist alone lacks uncertainty/forgetting | Local design option |
| Bayesian Knowledge Tracing (BKT) | Latent per-skill mastery; learn/guess/slip parameters | Compact/interpretable; skill tags, forgetting, individual differences, multi-skill assumptions matter | [R16-R17] |
| Performance Factors Analysis (PFA) | Response probability from prior skill successes/failures | No BKT transition parameters; feature/skill-label dependence | [R18] |
| Item Response Theory (IRT) | Latent ability/item characteristics; adaptive assessment | Calibrated item bank, dimensionality/local-independence/population fit; not learning/sequencing theory | [R19] |
| Deep Knowledge Tracing (DKT) | Future responses from learned interaction-history representation | Complex sequences; data hungry, opaque, leakage/distribution-shift risks | [R20] |
| Competency graph | Relations among goals, evidence, activities | Explainable routes; costly edge validation; not a mastery estimator | Local design option |
| Adaptive hypermedia | Presentation/navigation from knowledge, goals, preferences, history | Learner control possible; more branches to validate, opaque recommendations possible | [R38] |

Prediction fit != useful instruction. Compare calibration on held-out human
data, downstream learning, subgroup error, drift, and item quality.

## Diagnosis and evaluation

Source misconception taxonomy; include uncertain and execution/access failures.
Validate classifiers against expert-coded target-population responses:
precision, recall, class imbalance, abstention. Test whether remediation helps.
Guessing/copying can inflate correctness; language, interface, or broken items
can depress it.

Validate a fixed experience first. Compare adaptation with equivalent
non-adaptive content/practice; separate extra time/attention from policy effects.
Log eligibility, recommendation, choice, exposure, assistance, outcomes,
missingness. Report uncertainty, subgroup effects, fallbacks, and harms.
Use [assessment](assessment.md); unresolved thresholds/data requirements belong
in the [research backlog](https://github.com/githubnext/cracktro/blob/main/docs/learning-references.md#research-backlog).
