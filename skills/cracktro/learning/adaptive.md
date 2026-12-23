---
keywords: adaptive learning, policy, learner model, diagnosis, personalization
---

# Adaptation: design decisions

Design only. No state schemas or algorithm selection.
[Evidence rules](SKILL.md#evidence-rules).

## Separate the objects

| Object | Meaning | Invariant |
| --- | --- | --- |
| Competency graph | Capabilities, scope, evidence, justified prerequisites | Partial order, not one mandatory route; mark uncertain/contextual edges |
| Modules | Activities targeting competencies | Many activities per competency; multi-skill activity needs evidence for each claim |
| Learner trajectory | One learner's observed activities and evidence | May branch, revisit, pause, or enrich without changing the graph |
| Learner estimate | Competency/version, evidence provenance, task, assistance, exposure, recency, uncertainty | Missing != failed; assisted != independent; probability != diagnosis |

Validate prerequisites via experts + assessment, not co-occurrence.
Check cycles, gaps, alternate preparation, unreachable modules.

## Specify a policy

Per recommendation: **evidence → trigger → action → rationale → fallback →
independent recheck**. Authors get uncertainty; learners get route rationale.

| Decision | Trigger/action | Fallback / constraint |
| --- | --- | --- |
| Progress | Sufficient criterion-level independent evidence | Review or equivalent second form; no endless gate |
| Remediate | Supported misconception/prerequisite gap -> targeted activity | Discriminating question or learner choice when uncertain |
| Enrich | Readiness -> harder context or transfer task | Optional; speed alone is not mastery |
| Tune difficulty | Vary concept count, steps, distractors, representation, ambiguity, prerequisite load or time pressure | Causal test → one axis; inaccessible layout/motion ≠ difficulty |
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

Fit ≠ instruction. Check held-out human calibration, downstream learning,
subgroup error, drift, item quality.

## Diagnosis and evaluation

Source misconception categories; include uncertainty and execution/access failures.
Check precision, recall, imbalance and abstention against expert-coded target
responses. Test remediation. Account for guessing, copying, language, UI and item defects.

Validate fixed baseline first. Match content/practice; isolate extra time/attention.
Log eligibility, recommendation, choice, exposure, assistance, outcomes, missingness.
Report uncertainty, subgroup effects, fallbacks, harms. Follow [assessment](assessment.md).
Unresolved thresholds/data needs → [research backlog](https://github.com/githubnext/cracktro/blob/main/docs/learning-references.md#research-backlog).
