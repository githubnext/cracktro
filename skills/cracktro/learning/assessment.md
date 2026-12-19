# Assessment: task protocols

## Design the assessment

Emit **claim -> evidence -> task -> alternative explanations -> decision** [R21].
Example: diagnose CI failure -> cite log/cause/safe action -> novel failed
workflow -> rule out tool/access barriers -> targeted feedback or readiness.

Before outcomes: define rubric, criterion, adjudication, equivalent forms,
assistance policy. Pilot clarity/alignment/difficulty/shortcuts; sample enough
tasks and estimate scorer agreement. Validity concerns interpretation/use in
context, not a permanent property of a grader.

Embedded predictions, choices, and explanations can support assessment [R21].
Disclose collection, purpose, decision effects, access/challenge rights; minimize
data. Code tests establish artifact behavior, not understanding. Add explanation,
novel debugging, or delayed unsupported work. Validate automated labels/graders
against human-coded responses; include abstention.

## Metric reference

Suggested operational definitions, not a single validated instrument.
[Evidence rules](SKILL.md#evidence-rules).

| Metric | Protocol / observations | Main threats |
| --- | --- | --- |
| Pre/post gain | Objective-aligned equivalent forms; baseline/post item scores, rubric, assignment, missingness; raw + justified adjusted estimate [R21] | Practice, ceiling/floor, unequal forms, attrition, regression to mean; no causal claim without comparison |
| Delayed retention | Predeclared interval, no reteaching; dates, form, independent score, intervening exposure [R2-R3] | Outside practice, attrition, context; test itself prompts retrieval |
| Near/far transfer | Predefine changed task/context/representation; novel prompts, rubric, assistance [R14, R21] | Distance multidimensional; domain/reading prerequisites |
| Time to mastery | Time/opportunities to predeclared independent criterion; timestamps, attempts, exposure, censored learners | Idle time, prior knowledge, retries/stopping rules; faster != better |
| Unassisted success | Correct reasoning with specified help removed; task/rationale/score/independence record | Guessing, overfit, unobserved outside help |
| Hint dependency | Distribution of offered/requested/viewed/followed hint levels, next actions, later independent score | Healthy help-seeking, access needs, ambiguity |
| Misconception recurrence | Predefined wrong model across distinct/delayed tasks; taxonomy, coding, context, adjudication [R21] | Classifier/item errors, ambiguous responses, scorer disagreement |
| Confidence calibration | Repeated confidence/correctness pairs; plot calibration or use suitable proper score, e.g. Brier | Scale/sample dependence; elicitation changes behavior; not all metacognition |
| Cognitive load | Consistent validated/piloted post-task mental-effort scale; wording, timing, task/context [R34] | Self-report, not direct cognitive state; gaze/time/clicks/errors not interchangeable |
| Mastery coverage | Competencies meeting evidence criterion / defined denominator; separate uncertainty [R12, R21] | Weak/redundant objectives, invalid criteria, changing denominator |

Keep engagement proxies separate; do not invent one weighted "learning score."

## Run a study

1. Preregister hypothesis, primary outcome, meaningful effect/margin, scoring,
   sample size/attrition rationale, exclusions, missing-data handling, subgroup
   analyses, assignment, and stopping rule. Candidates:
   [research backlog](https://github.com/githubnext/cracktro/blob/main/docs/learning-references.md#research-backlog).
2. Randomize learners/groups where feasible. Match content/exposure; plan
   clustering, contamination, consent/privacy/ethics.
3. Use equivalent pre/post/delayed forms; counterbalance where practical.
   Blind open-response scorers; estimate agreement.
4. Record version, actual exposure, help, deviations, noncompletion, outside
   practice. Analyze assigned conditions as planned; report uncertainty/harms.
5. Pilot small workshops for instrumentation, task clarity, variance; do not
   turn an underpowered null or synthetic run into efficacy evidence.

## Agent tasks

Load only the row needed. Findings need source location, evidence, consequence,
and bounded correction; separate machine checks from human validation.

| Task | Agent output | Human/empirical boundary |
| --- | --- | --- |
| Research curriculum gap | Focus, primary source/date/type, population/outcome, gap, rationale, proposed objective | Verify accuracy, applicability, copyright; summary != systematic review |
| Author lesson | Completed [activity contract](recipes.md#activity-contract), prerequisites/checkpoint, citations | Instructor checks subject matter, audience, access |
| Review pedagogy | Claim/evidence/task mismatches; retrieval, transfer, feedback, scaffolding defects | Prose polish != learning |
| Validate graph | Cycles, missing/unreachable nodes, questionable edges with locations | Experts establish pedagogical necessity |
| Generate assessment | Blueprint, equivalent variants, checked keys, coverage | Validate construct/fairness/scoring; pilot ambiguity |
| Validate exercise | State/constraint/solver tests, required concepts, unintended solutions | Correct simulator != learner competence |
| Replay synthetic student | Explicit profile/transition assumptions; dead ends, missing prerequisites, state conflicts | No population or efficacy inference |
| Review cognitive load | Jargon, density, split attention, hidden controls, unnecessary steps | Heuristic flags != measured load |
| Review accessibility | Keyboard, semantics, contrast, captions, motion, alternate inputs | Automated checks partial; assistive-tech/user review |
| Review misconceptions | Sourced taxonomy -> discriminating task -> feedback/remediation; coverage gaps | Human-coded validation, precision/recall, remediation outcomes |
| Improve experimentally | Versioned variants, preregistered comparison/outcomes, uncertainty | Human outcomes/ethics, not grader/completion optimization |

Process provenance: [pinned upstream workshop](https://github.com/githubnext/cracktro/blob/main/docs/learning-references.md#upstream-workshop).
