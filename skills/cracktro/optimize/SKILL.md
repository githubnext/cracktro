---
name: cracktro-optimize
description: Run controlled narrative experiments on a Cracktro band or deck, with proposers, comparable browser playtests and independent verification. Not for one-slide Story Rank refinement or remakes; use remake-card.md.
metadata:
    keywords: optimization, narrative experiment, band or deck improvement, playtest comparison, verified discovery, outcome contract
---

# Improve a verified narrative

Follow [coordinator rules](../coordinator-card.md). No in-place rewrites.
Refining or remaking one assigned slide (including a Story Rank round)? Stop: use
[the producer card](../remake-card.md) and its `card/finish.mjs` check.
Before baseline pin original, audience, locked assessment, public
[playtest protocol](../playtest/SKILL.md), primary outcome, minimum meaningful
gain, target, budgets. Freeze protected slides/host requirements. Reserve untouched confirmation.

- Images → [matched study](../playtest/image-study.md): directed art vs real
  control; live model vs directed still. No promotion on proxy preference or savings alone.
- Science → [Adventure Profile](../adventure-profile.md). Prefer one mechanism
  per hypothesis (scene encoding, band simulation timing, deck dependencies).
  Never optimize engine count or delight.

1. Verify/playtest baseline. Fresh aggregator → count distinct affected/exposed
   sessions by task/slide/category. Blockers first, then frequent consequential
   errors and missing prerequisites. Keep counterevidence.
2. Two independent proposers, same sanitized findings. No items, keys or transcripts.
   Request minimal and structural alternatives: finding IDs, level, files/IDs,
   mechanism, predicted metric change, risk, rollback, falsifier.
3. Branch each from same retained SHA. Band changes require evidence.
   Isolate one producer per affected slide; integrate serially. Recheck dependencies,
   transitions. Route metadata, shell, script order, tours, notes, references to owners.
4. Per exact variant → repeat [audits](../paper/SKILL.md#68-audit-playtest-improve)
   (non-paper: equivalent domain evidence). Require current [ranks and liveness](../story-rank.md).
   Unsupported claims, false results, misleading simulations, broken interactions,
   failed checks → reject. Missing evidence/skipped checks → stop.
5. Compare against parent: fresh testers, fixed conditions/anchors. Keep strongest
   verified gain meeting margin without regression. Tie → first (smaller) change.
   Noisy/incomparable → abstain, replicate within budget. Target, plateau or
   first exhausted cap → stop. Independently confirm retained SHA before promotion.
   Archive rejects, other branches, private logs.

## Outcome contract

**Scientific fidelity: veto, never weight.** Predeclare denominator, rater,
anchors, direction per remaining dimension. Report separately [0,1], higher better.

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

Separate assisted and prediction/reasoning results. Use [Monte Carlo and
inference](../simulator-statistics.md) for seeded sensitivity. Matched → paired
differences; randomized → independent-arm intervals. Account for clustering;
predeclare sequential stopping; adjust repeated comparisons. Model calls ≠
independent humans. Acceptance rule ≠ significance test.

## Host adapter

Call [experiment.mjs](../story/experiment.mjs) `optimize(config, host)` only
from reviewed host source, never browser or participant scripts. For manual
dispatch use the same ledger and caps:

```json
{
  "baseline": {"revision":"<verified SHA>", "url":"<isolated preview>"},
  "protocol":{"task":"Compare both policies and explain a reversal","form":"A","seconds":180},
  "sealed":"<grader-only handle>", "ledger":"private/trial.jsonl",
  "metric":"usability", "margin":0.1, "target":0.95,
  "budget":{"iterations":2,"sessions":90,"milliseconds":3600000,"units":120,"patience":1}
}
```

Create private directory; fresh ledger per experiment. `host.agents`:
model, effort, prompt revision, browser, seed, environment. No secrets.
Match [routing hint](../child-sessions-coordinate.md#model-and-reasoning)
`modelHint` (`tier`, `reasoning_effort`) at reservation and launch. Follow
[role table](../child-sessions-roles.md#roles-and-preloads) per lens/edit.

- `cost(role,input,{modelHint})` → reserve positive integer upper bound in declared units (e.g. CPU-minutes).
- `run(role,input,{signal,units,count,modelHint})` → isolate, enforce reservation, cancel on abort, clean previews.
- Children → `sessionCount(role,input)` reserves entire subtree (default one).
  Use [child handoff](../child-sessions-handoff.md). No automatic Git writes.
- Audit and [playtester/assess](../playtest/SKILL.md) → contracts above.
- `aggregate` → `{scores, findings}`. Runner derives comprehension/transfer from panel.
- `propose` → `{level, change, ...}`. `modify` → `{revision,url}` for isolated
  integrated result, never moving shared preview.
- JSONL order: reservations, baseline, parent, modifications, reports,
  observations, decisions, retained revision, stop. `improved` = eligible only.
  Incomplete → keep incumbent. Baseline over budget → no `best`. Blocked → no invented scores.

## Verified discovery mode

Set `metric:"verifiedDiscovery"`, `adventure:{pin,channel}` (`synthetic` or
`human`). Never pool channels, relabel agents human or expose sealed bank.

- Pin reviewed protocol digest: frozen opportunities, feasibility decisions,
  rubric, exposure, sampling unit, denominator, assistance, interval method,
  comparable forms. Use Monte Carlo/inference for clustered power and sensitivity.
- `aggregate` receives `adventure` → return `adventure: adventureEvidence(review, visit, protocol)`
  from `story/profile.mjs` with matched review and observed timeline.
- `protocol`: `pin,inventoryPin,independent,comparable,uncertainty`; humans require
  `consent`. Independently derive revision-specific `protocol.route` from approved
  manifest: ordered `{id,substantive,slides:[slideId],tasks:[taskId]}` bands.
  Preserve opaque `task` order including repeats. Require discovery scene,
  known assistance. Verify full exposure and locked design before attestation.
- Cleared result: `revision,pin,channel,independent:true,comparable:true`,
  human `consent:true`, fractions `coverage,roleFitness,verifiedDiscovery,uncertainty`.
  Uncertainty = absolute interval radius; asymmetric → farther endpoint.
  Unknown precision → missing, not zero. Exclude skips from denominator;
  report offers/skips separately.
- Missing/incomparable evidence or guardrail loss → reject. Require positive
  candidate lower bound minus incumbent upper bound meeting margin. Overlap ≠
  equivalence. Use lower bounds for target and siblings. Interrupted → keep
  last completed incumbent. Confirm winner on untouched form.
- Ledgers: nonsensitive protocol/agent metadata only; omit raw visits, report
  evidence and free-text proposals. Store approved reasons and negatives privately by revision.
