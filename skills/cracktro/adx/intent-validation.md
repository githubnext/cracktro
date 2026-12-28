---
keywords: intent validation, semantic review, ambiguity resolution, reverse translation, bidirectional entailment, requirement coverage, contrastive questions, claim drift, reviewer prompt
---

# Did we answer the right question?

Fix the first mismatch in the [existing evidence](query-intent.md#evidence-on-refresh):
wrong reading → revise contract; wrong implementation → fix query;
overclaim → narrow or withhold.

## Resolve material ambiguity

[Before opening the query](query-intent.md#first-read), seek plausible rival
questions. Per material fork: **both readings → smallest distinguishing
fixture → expected answers → decision affected**.

| Listen for | Distinguish with |
|---|---|
| Active users vs users generating activity | One eligible active reader who emits no event |
| Attempts vs logical runs; first-run vs eventual success | One run fails, then succeeds on retry |
| Failure vs non-success | One cancellation or pending outcome |
| Rolling vs complete calendar periods; event vs ingestion time | A partial day; a late event crossing the cutoff |
| Unique identities vs distinct accounts; current vs event-time membership | Two accounts for one person; a contributor who later leaves |
| Average of ratios vs ratio of totals | Groups with 1/1 and 0/9 successes: 50% vs 10% |
| Missing observation vs zero activity | A telemetry gap vs an observed idle interval |
| Latest state vs transitions | An item closes, reopens and closes again |
| Absolute vs relative improvement | 20% to 30%: +10 percentage points vs +50% relative |
| Correlation vs causation; population vs behavior change | A simultaneous rollout; higher pooled success from shifting traffic between unchanged groups |

Prefer authoritative definitions and approved contracts matching scope
and version. Flag conflicts. [Test rival definitions](query-fixtures.md#contrastive-fixtures).

- **Interactive:** [ask](../creative-direction.md#decide-how-to-collaborate)
  only if the decision or conclusion changes. “A run fails then passes.
  Count 1/2 failed attempts or 0/1 failed runs?”
- **Autopilot or unanswered:** keep unresolved. Label defensible readings
  and assumptions explicitly; otherwise withhold. Silence never means approval.

## Reverse translation

Author records contract first, then freezes composition. Use a fresh isolated
reviewer session if authorized and available. Withhold original question,
contract, generator rationale, expected conclusion, results, fixtures and
slides. No inherited conversation. Send only this prompt and its inputs:

> Contract recorded separately. Reconstruct using only final composed query, reviewed
> schema, necessary domain definitions, resolved parameters/bindings and
> downstream transformations. No execution or extra context. What question
> does this answer? Per metric:
> what counts once? Which populations contribute to each component? Exclusions,
> groups, weights, window, completeness? Supported and unsupported conclusions?
> Cite operators, not names, aliases, comments or slide titles. Mark unknowns.

[Source restrictions apply](query-intent.md#before-execution). CAO: named
queries only; inspect exposed behavior, mark hidden internals unverified.

**Single-agent fallback:** set intent aside. Trace outputs back to rows
using only those inputs. Freeze the account before reopening the contract.
Label self-review: weaker independence, prior context can bias it. Disclose leaks.

## Compare both directions

Freeze reconstruction **before** revealing intent. Audit the contract itself
against original wording, decision and cited definitions. Flag lost conditions
and invented requirements even for a perfect implementation. Then independently:

1. **Coverage:** requirement → effective restriction, dimension, comparison,
   population, time boundary or metric component. What's absent or incompatible?
2. **Extras:** operator → authorizing rule. Include downstream limits, narrower
   populations, defaults, exclusions, approximations and deduplication.
   Give unmatched effects IDs. A provably unreachable cap changes nothing.

| Requirement | Intended meaning | Observed meaning | Evidence | Verdict |
|---|---|---|---|---|
| R2 | One vote per run | One per attempt | Retry fixture: 2 votes for 1 run; no collapse before count | contradictory |
| R3 | Compare to prior month | Current month only | Bound window; no baseline input | missing |
| X1 | No size threshold | Drops small groups | Post-aggregate filter on count | additional |

Also `satisfied` (equivalent under stated constraints), `ambiguous` (meaning
unsettled), `unverified` (evidence missing). Cite composed clauses, lineage,
independent fixtures or authoritative definitions. Neither text nor embedding
similarity proves equivalence. [Contradictions block claims](query-intent.md#decide-discrepancies-explicitly).

## Trace the claim

| Boundary | Check for drift |
|---|---|
| Question → contract | “Typical repository” ≠ pooled rate. Who chose the baseline? |
| Contract → composed query | Both passes above, including bound defaults. |
| Query → observations | Truncation, missing groups, partial vs complete periods. Retained sample ≠ population. |
| Observations → calculations | Recheck pooling, conversions, rounding. Unavailable ≠ zero; percentage points ≠ relative change. Arithmetic and Lean don't verify intent. |
| Calculations → visualization | Check marks, labels, units, legends and annotations per view. Estimate ≠ exact count. |
| Visualization → narrative | Headline, captions, speaker notes, narration: per-repo ≠ org-wide; association ≠ causation; trend ≠ forecast. |

After matching intent, [review statistical validity](../statistical-validity.md)
at the claim level. A correct answer to the pooled question can hide
[declines in every workload](../statistical-examples.md#a-simpsons-paradox).
Keep the query verdict separate from the publication decision.

## Reviewer prompt

Use **after** reconstruction and comparison, before publication:

> Challenge the proposed claim against the original request and evidence.
> 1. What question does this implementation actually answer?
> 2. What reasonable interpretation would produce a different answer?
> 3. Which assumptions materially influence the conclusion?
> 4. Which observations are silently excluded?
> 5. What alternative denominator could reverse the conclusion?
> 6. What is the smallest counterexample to the stated claim?
> 7. Is the final headline stronger than the available evidence?
> 8. Which plausible mix, missing outcomes or dependence could change the decision?
>    Check the relevant evidence, not just hypothetical objections.
>
> Cite specific discrepancies, evidence and counterexamples. Report gaps.
> Confidence, consensus and plausible results don't count as evidence.

## Research behind the procedure

- [AmbiQT (2023)](https://aclanthology.org/2023.emnlp-main.436/): vary logical readings, not tokens.
- [Disambiguate First, Parse Later (2025)](https://aclanthology.org/2025.findings-acl.863/): elicit alternatives before parsing.
- [SPLASH (2020)](https://aclanthology.org/2020.acl-main.187/): show the interpreted question so users can correct the parse in plain language.
- [STEPS (2023)](https://arxiv.org/abs/2305.07372): explain each operation so users can correct one step.
- [Distilled Test Suites (2020)](https://arxiv.org/abs/2010.02840): compare answers on discriminating inputs.
- [Mutual Implication Score (2022)](https://aclanthology.org/2022.acl-srw.23/): borrow bidirectional entailment, not the similarity score.
- [Chain-of-Verification (2024)](https://aclanthology.org/2024.findings-acl.212/): isolate answers to reduce anchoring.
