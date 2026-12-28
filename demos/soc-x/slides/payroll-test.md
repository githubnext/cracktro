### Matching totals don’t prove review {#payroll-test}

#### Notes

illustrative

#### Summary

A SOC 1 Type 2 test can find missing evidence of review even when payroll totals agree.

#### Keywords

Type 1, operating effectiveness, authorization, reconciliation, 25 sampled runs, payroll run 17, test exception, sign-off, complementary user entity controls

#### Captions

- Suppose every total in the sample checks out. Can we close the review?
- Only if that was the whole test. Here the processor also requires a reviewer to sign before releasing the money.
- One signature is missing. Did somebody get overpaid?
- We don’t know. Trace that run back to the approved rates and ask for dated evidence of the review.

#### Steps

- The 25 sampled payroll slips appear. The auditor checks the totals and looks for a reviewer’s signature dated before release.
- Run 17 expands. Its two $48,600 totals match but the sign-off line is empty. That exception does not establish a payment error.
- Keep run 17 in view. Inspect customer approvals and the ledger reconciliation, then ask who reviewed it and when.

#### Reading

[
  {"type":"text","text":"A SOC 1 Type 1 opinion addresses whether management fairly described the system and whether controls were suitably designed to meet stated objectives as of a date. Type 2 covers those matters throughout a period and adds operating effectiveness, including the auditor’s tests and results. For a year-end review, compare the covered period with the payroll dates you need."},
  {"type":"table","caption":"Synthetic SOC 1 Type 2 example: the missing sign-off","columns":["Report entry","What it means for this payroll"],"rows":[["Control objective","The processor accurately processes only authorized pay. The customer approves rates and submits an approved batch total."],["Provider control","Before release, a reviewer reconciles the payroll register to that total, resolves differences and signs."],["Auditor’s test","For 25 sampled runs, compare the amounts and inspect whether a reviewer signed before release."],["Test result","All 25 totals agreed. Run 17 lacked the required sign-off, even though its $48,600 register matched the approved total."]]},
  {"type":"text","text":"The test exception is missing evidence that a particular check happened. It does not establish that the pay was wrong, that nobody reviewed it, or that the auditor modified the overall opinion. Read that opinion separately. Do not treat the sample as an error rate for all payroll."},
  {"type":"text","text":"Ask which customers and dates were affected, whether other dated evidence exists and what the processor changed. For your own run, retrieve the authorized pay rates, batch approval and register-to-ledger reconciliation. Document any gap for the financial statement auditor."}
]

#### Visualization

slide-type: guide
techniques: unit-chart, small-multiples
composition: juxtaposed
animation: progressive-reveal
devices: predict-reveal, highlight

#### Rank

total: 100
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 3
fingerprint: ce1ef449d03b
review: 7f1fce96-7df4-4e31-b0d4-6ada455632bf
rubric: 3
ranked: 2026-12-28
why: One blank signature amid 24 signed slips expands into run 17. The equal amounts and empty line let the viewer discover the exception without inferring an overpayment.
fix: Unit chart: keep the signed count beside the enlarged exception through the last hold under “Run 17 balances but lacks a sign-off.”
