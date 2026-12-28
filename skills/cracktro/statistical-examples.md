---
keywords: statistical examples, workflow success, Simpson's paradox, survivorship bias, pseudoreplication, sensitivity reversal, confounding, offline fixtures
---

# Five headlines to challenge

**Synthetic [claim reviews](statistical-validity.md), not telemetry.**
Offline replay: `node --test skills/cracktro/statistical-validity.test.mjs`.

## A: Simpson's paradox

Contract `traffic`: did pooled workflow success rise? Two complete periods,
disjoint workloads, no missing outcomes. Equal weight per execution, retries included.

| Period | Workload | Successes | Total |
|---|---|---:|---:|
| Before | Easy | 9 | 10 |
| Before | Hard | 36 | 90 |
| After | Easy | 72 | 90 |
| After | Hard | 3 | 10 |

**Expected:** 9 + 36 = 45 of 100 → 72 + 3 = 75 of 100.
Equal workload weights answer a different question:
(90 + 40)/2 = 65% → (80 + 30)/2 = 55%.

**[SQLite fixture](statistical-validity.test.mjs), in memory.** Reconstruction
(self-review): sum successes and totals by period, no joins or filters.
All executions counted once. Full rows match. Denominator mutation caught
(45/45, 75/75). Double each cell → counts double, rates unchanged.
Intent and arithmetic pass: **“Overall workflow success rose from 45% to 75%.”**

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

**Within-workload improvement contradicted.** Easy 90% → 80%, Hard 40% → 30%.
At original mix: 10% × 80% + 90% × 30% = 35%. Within −10 percentage
points (pp), mix +40 pp. Easy share rose from 10% to 90%.

**Rewrite:** “Overall success rose from 45% to 75% as work shifted to Easy.
Both workloads fell 10 points.”

## B: Survivorship bias

One binary check per repository per period. Both failing repositories stop
reporting; their next checks ran but outcomes are unknown.

| Cohort | Repositories | Before passes | After passes |
|---|---:|---:|---:|
| Still reporting | 4 | 4 | 3 |
| Lost | 2 | 0 | ? |

Observed: 4/6 → 3/4 (66.7% → 75%). Survivors: 4/4 → 3/4.
Original six: 0–2 missing passes → 3/6 to 5/6 (50%–83.3%), including
no change at 4/6. Bounds, not confidence limits.

**“Survivors declined; the original cohort's direction is inconclusive.”**

## C: Pseudoreplication

One independent fair coin toss per repository. All its executions share the result.

| Repository | Successes | Executions |
|---|---:|---:|
| North | 100 | 100 |
| South | 100 | 100 |
| East | 0 | 100 |
| West | 0 | 100 |

200/400 successes. Naive standard error: 0.5/√400 = 0.025. Actual under
this model: 0.5/√4 = 0.25. Enumerate 16 equally likely outcomes: 0–4
passing repositories occur 1, 4, 6, 4, 1 times. Repeating rows changes none.

**“Half of four repositories passed.”**

## D: Sensitivity reversal

Rule: defer investigation only for a gain ≥3 pp. Week 0 = latest complete
week. Prespecify week 1 for recency; extend by whole weeks back to the
instrumentation change. Assume stable baseline; otherwise compare distinct windows.

| Weeks ago | Successes | Total |
|---|---:|---:|
| 0 | 65 | 100 |
| 1 | 60 | 100 |
| 2 | 66 | 100 |
| 3 | 78 | 100 |

- Week 1: 60/100 → +5 pp. Defer.
- Weeks 1–2: 126/200 = 63% → +2 pp. Investigate.
- Weeks 1–3: 204/300 = 68% → −3 pp. Investigate.

**“One extra baseline week flips the decision; two reverse the gain.”**

## E: Unsupported causality

One check per team. Difficulty measured before policy adoption.

| Policy | Workload | Successes | Teams |
|---|---|---:|---:|
| Adopted | Easy | 18 | 20 |
| Adopted | Hard | 32 | 80 |
| Not adopted | Easy | 72 | 80 |
| Not adopted | Hard | 8 | 20 |

Adoption: Hard 80%, Easy 20%. Success: adopters 50/100 vs others 80/100.
Both groups: Easy 90%, Hard 40%, equal mix 65%.
`Adoption ← difficulty → success` explains the gap without a policy effect.
Unmeasured staffing could mask benefit or harm.

**“Adopters had harder work and lower pooled success; the policy effect is unverified.”**
