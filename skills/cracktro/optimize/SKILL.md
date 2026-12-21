---
name: cracktro-optimize
description: Iteratively improve any Cracktro slide, band or deck using bounded narrative experiments, independent verification and comparable browser playtests.
---

# Improve a verified narrative

For an image experiment, use the [matched study and reporting
adapter](../playtest/image-study.md). Compare directed art with a real
control and the live model with its directed still. Never promote on a
proxy preference or a production saving alone.

For scientific experiences use the [Adventure Profile](../adventure-profile.md).
Compare a simpler diagram with animation or a boundary test at scene level;
at band level move a simulation before/after scaffolding, insert reflection
or replace repeated sliders with a graph. At deck level reorder dependencies,
alternate analytical and exploratory bands or repeat a motif. Change one
mechanism per hypothesis when possible. Never optimize engine count or delight.

Use [coordinator rules](../coordinator-card.md), not an in-place rewrite.
No paper required. Pin the original, audience, locked assessment, public
[playtest protocol](../playtest/SKILL.md), primary outcome, minimum meaningful
gain, target and budgets **before** baseline. Freeze protected slides and
host requirements. Separate formative tuning from untouched confirmation.

1. Verify and playtest baseline. A fresh aggregator groups observations by
   task, slide and category, counting distinct affected sessions / exposed
   sessions. Prioritize blockers, then high-frequency consequential errors
   and prerequisites affecting downstream tasks. Preserve counterevidence.
2. Brief two independent proposers on the same sanitized findings. Request
   a minimal and a structural alternative. Each names finding IDs, level,
   bounded files/IDs, mechanism, predicted metric change, risk, rollback and
   falsifier. Don't send test items, keys or transcripts.
3. Branch **each** from the same retained SHA. Slide: try a new encoding,
   worked example, explanation or affordance. Band: reorder prerequisites,
   regroup examples or move a peak. Deck: change hook, pacing or audience
   path; split, merge, replace, reorder or add bands only with evidence.
   Recheck the dependency graph and transitions. Update deck metadata,
   shell, script order, tours, notes and references through their owners.
   One isolated producer per affected slide; coordinator integrates serially.
4. Repeat all [audits](../paper/SKILL.md#68-audit-playtest-improve) on
   the exact variant, with equivalent domain evidence for non-paper decks.
   Require current [story ranks and deck liveness](../story-rank.md), not proxy engagement.
   Reject unsupported claims, false results, misleading simulations, broken
   interactions and failed checks **before** optimizing. Missing evidence
   stops comparison; never count skipped checks as passes.
5. Use fresh testers and the same controlled conditions; keep score anchors
   fixed. Compare to the parent, not the previous rejected sibling. Retain
   the strongest verified gain meeting the margin with no dimension worse;
   ties prefer the first (smaller) change. Keep rejected attempts. If results
   are noisy or incomparable, abstain and replicate within budget. Stop at
   target, plateau or first exhausted cap. Promote only the retained SHA
   after independent confirmation; archive other branches and private logs.

## Outcome contract

**Scientific fidelity is a veto**, never a term in a weighted score. For
each other dimension specify the denominator, rater, anchors and direction
in advance; report separately on [0,1], higher better. Example anchors:

| Key | Evidence |
|---|---|
| `coverage` | fraction of assertions with complete, valid source trails |
| `coherence` | fraction of transitions whose motivating question readers recover |
| `progression` | prerequisite edges taught or legitimately assumed before use |
| `comprehension` | mean unaided explanation credit across the fixed panel |
| `transfer` | mean unassisted novel-task credit, distinct from recall |
| `usability` | tasks discovered and completed without hints |
| `engagement` | anchored interest reports, not clicks or elapsed time |
| `accessibility` | equivalent tasks completed across required modalities |
| `reproducibility` | specified reference cases independently matched |

Keep assisted and prediction/reasoning results separate. Use [existing
Monte Carlo and inference tools](../simulator-statistics.md) for seeded
sensitivity analysis, paired differences for matched observations or
independent-arm intervals for randomized comparisons. Respect clustering,
predeclare sequential stopping and adjust repeated comparisons; don't
treat repeated model calls as independent human samples. The deterministic
acceptance rule is a regression policy, not a significance test.

## Host adapter

[experiment.mjs](../story/experiment.mjs) exports `optimize(config, host)`.
Use from a reviewed host source module, not the browser or an imported
participant script. Without a programmatic host execute the dispatches
above using the same ledger and caps. Example configuration:

```json
{
  "baseline": {"revision":"<verified SHA>", "url":"<isolated preview>"},
  "protocol":{"task":"Compare both policies and explain a reversal","form":"A","seconds":180},
  "sealed":"<grader-only handle>", "ledger":"private/trial.jsonl",
  "metric":"usability", "margin":0.1, "target":0.95,
  "budget":{"iterations":2,"sessions":90,"milliseconds":3600000,"units":120,"patience":1}
}
```

Create the private directory first. Use a new ledger per experiment.
`host.agents` records model, effort, prompt revision, browser, seed and
environment (no secrets). Resolve the [routing hint](../child-sessions-coordinate.md#model-and-reasoning)
`modelHint` (`tier`, `reasoning_effort`) consistently for reservation and launch.
Use the [role table](../child-sessions-roles.md#roles-and-preloads) for each proposal lens and variant edit.
`cost(role,input,{modelHint})` reserves a positive integer
upper bound in declared resource units (e.g. CPU-minutes); `run(role,input,
{signal,units,count,modelHint})` starts an isolated job, enforces the reservation, cancels
on abort and cleans up previews. For jobs launching children implement
`sessionCount(role,input)` to reserve the whole subtree (default one);
don't hide producer fan-out behind a single reservation.
Use [child handoff](../child-sessions-handoff.md). No automatic Git writes.

- Audit and [playtester/assess](../playtest/SKILL.md) roles return the contracts above.
- `aggregate` returns `{scores, findings}`; the runner derives comprehension
  and transfer from the panel rather than trusting aggregate estimates.
- `propose` returns `{level, change, ...}`. `modify` returns `{revision,url}`
  for the isolated, integrated result, never a moving shared preview.
- Read JSONL in order: reservations, baseline, parent, modifications, reports,
  observations, decisions, retained revision and stop. `improved` means eligible,
  not promoted. Incomplete rounds do not replace the incumbent. `best` is
  absent when the baseline cannot fit. No scores are invented for blocked runs.

## Verified discovery mode

Set `metric:"verifiedDiscovery"` and `adventure:{pin,channel}` (`synthetic`
or `human`). Pin a reviewed protocol digest over the frozen opportunity
inventory, feasibility decisions, rubric, exposure, sampling, denominator,
assistance, uncertainty method and comparable task forms. Keep the sealed
bank separate. `aggregate` additionally receives `adventure`; return
`adventure: adventureEvidence(review, visit, protocol)` from `story/profile.mjs`
using matched review and observed timeline inputs. Supply `protocol` fields
`pin,inventoryPin,independent,comparable,uncertainty` and human `consent`.
Independently prepare `protocol.route` for the revision from the approved
manifest: ordered `{id,substantive,slides:[slideId],tasks:[taskId]}` bands.
Use opaque `task` codes on discovery attempts in that order, including repeats;
require known assistance and a discovery scene. Never expose the sealed form.
Attest independence and comparability only after checking full exposure and
the locked design. Never recode a browser agent as a human participant.

The cleared result carries `revision,pin,channel,independent:true,comparable:true`,
human `consent:true`, and fractions `coverage,roleFitness,verifiedDiscovery,
uncertainty` (absolute interval radius). Use the larger endpoint distance
for asymmetric intervals. Prespecify the sampling unit and interval method;
use existing Monte Carlo/inference tools for power and sensitivity, accounting
for clustered attempts. Unknown precision is missing, not zero. No skipped
attempts in the measured denominator; report offers and skips independently.
Do not pool human observations into the synthetic panel scores.

Missing or incomparable evidence disqualifies the variant. Require no guardrail
loss and a positive lower-bound gain over the incumbent upper bound meeting the
margin. Overlap is not proof of equivalence. Target and sibling selection use
lower bounds. Keep the last completed incumbent on interruption. Adventure
ledgers omit raw visits, report evidence and free-text proposals; store approved
reasons and negative results privately by revision. Supply only non-sensitive
protocol and agent metadata. Recheck the winner against untouched confirmation.
