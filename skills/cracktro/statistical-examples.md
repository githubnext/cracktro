---
keywords: statistical examples, workflow success, Simpson's paradox, survivorship bias, pseudoreplication, sensitivity reversal, confounding, offline fixtures
---

# Five headlines to challenge

**Synthetic only.** These are invented counts and specified models, not
empirical evidence about GitHub. Apply the [claim review](statistical-validity.md)
to the question above each calculation. From the repository root, replay
the tables offline with `node --test skills/cracktro/statistical-validity.test.mjs`.
The test uses Node's in-memory SQLite for A and direct calculations for B–E.

## A: Simpson's paradox

Did the share of successful workflow executions rise across all recorded
traffic? Contract `traffic`: two complete periods, one observation per
execution, no missing outcomes. Count each equally, including
retries. The two workloads are exhaustive and disjoint. Compare After with
Before, not future reliability or a typical workload.

| Period | Workload | Successes | Total |
|---|---|---:|---:|
| Before | Easy | 9 | 10 |
| Before | Hard | 36 | 90 |
| After | Easy | 72 | 90 |
| After | Hard | 3 | 10 |

**Independent expectations.** Before: 9 + 36 = 45 of 100; After: 72 + 3 =
75 of 100. Summing counts weights executions equally. Giving each workload
half the weight instead gives (90 + 40)/2 = 65% and (80 + 30)/2 = 55%.
These are different questions.

**Why the original passes.** The fixture stores the four disjoint cells
above. The [test](statistical-validity.test.mjs) prepares the complete
read-only SQLite query against that local schema. Reconstruction: group by
period, sum successes and totals separately, return both periods, no filters
or joins. That covers every requested observation with no extras. The output
feeds a percentage with a positive denominator. Compare full rows; substituting
successes for the denominator gives 45/45 and 75/75, caught. Doubling the
traffic in every cell doubles both counts without moving either rate.
The question, contract, query, arithmetic and literal headline **“Overall
workflow success rose from 45% to 75%”** agree. This is a worked intent
comparison, not a claim of independent blind review.

Optional [Lean](lean.md) replay of the original headline (`lean --stdin`):

```lean
-- Exact percentages by cross multiplication; no division by zero or rounding.
def exactPercent (passed total percent : Nat) : Prop :=
  0 < total ∧ 100 * passed = percent * total

-- intent: Overall workflow success rose from 45% to 75%.
-- code: statistical-validity.test.mjs, A: pooled.map
theorem traffic :
    exactPercent (9 + 36) (10 + 90) 45 ∧
    exactPercent (72 + 3) (90 + 10) 75 ∧ 45 < 75 := by
  unfold exactPercent
  decide
```

**Why change it anyway?** Easy traffic grew from 10% to 90%. At the original
mix, After would be 10% × 80% + 90% × 30% = 35%: a 10 percentage point
decline within workloads offset by 40 points from mix. No sampling interval
is needed for this census. A within-workload gain is **contradicted**, not
just uncertain. Keep the pooled result but lead with **“Overall success rose
45% → 75% as work shifted to Easy; both workloads fell 10 points.”** Show
Easy 90% → 80% and Hard 40% → 30% alongside the traffic shares.

## B: Survivorship bias

Did the original six repositories improve? One scheduled binary check per
repository per period. The two that failed
initially stop reporting; their next outcomes exist but are unavailable.

| Cohort | Repositories | Before passes | After passes |
|---|---:|---:|---:|
| Still reporting | 4 | 4 | 3 |
| Lost | 2 | 0 | ? |

Changing denominators gives 4/6 → 3/4 (66.7% → 75%). The same four survivors
fell from 4/4 to 3/4. For the original cohort, the two missing checks can
contribute zero, one or two passes: 3/6 to 5/6 (50%–83.3%), including no
change at 4/6. These are bounds, not confidence limits or imputed failures.
**“Survivors declined; the original cohort's direction is inconclusive.”**
Revisit when the missing outcomes arrive.

## C: Pseudoreplication

How much would the observed success rate vary across repeated samples?
In this model each independent repository draws one fair binary outcome.
All executions in that repository share it. One realization:

| Repository | Successes | Executions |
|---|---:|---:|
| North | 100 | 100 |
| South | 100 | 100 |
| East | 0 | 100 |
| West | 0 | 100 |

For 200/400 successes, treating 400 rows as independent suggests a
standard error of 0.5/√400 = 0.025. With four independent draws it is
0.5/√4 = 0.25. Check by enumerating the 16 equally likely repository
outcomes: success counts 0 through 4 have multiplicities 1, 4, 6, 4, 1.
Duplicating executions doesn't narrow that distribution. **“Half of four
repositories passed”**, not a precise fleet estimate from 400 independent
trials. This tenfold error is model-specific, not a general adjustment.

## D: Sensitivity reversal

Defer investigation only if this week's success rate beats the usual
pre-change rate by at least 3 percentage points (an
invented operational tolerance). Before comparing results, choose the most
recent full week for recency, then extend one full week at a time through
the three comparable weeks since instrumentation changed. Assume a stable
underlying baseline; if not, report separate historical comparisons.

| Weeks ago | Successes | Total |
|---|---:|---:|
| 0 | 65 | 100 |
| 1 | 60 | 100 |
| 2 | 66 | 100 |
| 3 | 78 | 100 |

Against 60/100 the gain is +5 points: defer. Against 126/200 = 63% it's
+2: investigate. Against 204/300 = 68% it's −3: investigate. **One extra
week** is the smallest allowed change that flips the action; two flip the
sign. **“The gain clears our threshold only against last week.”** These
are exact window contrasts, not uncertainty bounds for a future week.

## E: Unsupported causality

Does policy adoption reduce team success? Each team contributes one
check. Workload difficulty was measured before adoption.

| Policy | Workload | Successes | Teams |
|---|---|---:|---:|
| Adopted | Easy | 18 | 20 |
| Adopted | Hard | 32 | 80 |
| Not adopted | Easy | 72 | 80 |
| Not adopted | Hard | 8 | 20 |

Adoption is 80% among Hard teams but 20% among Easy. Adopters succeed
50/100 versus 80/100 for non-adopters. Yet both groups succeed at 90%
on Easy and 40% on Hard, or 65% at equal mix. `Difficulty → adoption` and
`difficulty → success` can explain the gap with no policy effect. Unmeasured
staffing differences could also mask benefit or harm. No random assignment
or justification that difficulty alone suffices. **“Adopters had harder
work and lower pooled success; the policy effect is unverified.”** Neither
the pooled gap nor equal conditional rates establish the causal effect.
