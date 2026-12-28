### A required pull request can skip approval {#customer-controls}

#### Summary

Requiring a pull request can still allow zero approvals. Check the minimum and who can bypass it under the rule in force at merge.

#### Keywords

complementary user entity controls, CUECs, GitHub rulesets, protected branches, bypass permissions, minimum approvals

#### Captions

- Does a GitHub report tell me whether our team required an independent reviewer?
- Look for what the report assumes customers do. Then ask the repository owner how your team meets the applicable responsibilities.
- Our branch requires a pull request. Isn’t that enough?
- At zero required approvals, the gate stays open. Raise the minimum to one, then check which roles, teams or apps can go around it.

#### Steps

- Raising the local minimum from zero approvals to one blocks an unreviewed pull request from merging through the normal path.
- The bypass list identifies eligible roles, teams and apps. Separate evidence establishes whether a bypass occurred.

#### Reading

[
  {"type":"text","text":"Complementary user entity controls are controls the provider assumes customers implement as part of the system’s design. Use the applicable SOC 2 report’s exact wording. Record applicability, responsible owner, frequency and evidence for each item. Document the reason for any item you set aside."},
  {"type":"table","caption":"Local design examples, not quoted GitHub requirements","columns":["Question","Evidence"],"rows":[["Did the rule cover main at merge?","Check historical branch targets, exclusions and enforcement status. A screenshot taken today may not show the earlier setting."],["Did it require independent approval?","Inspect the approval count, reviewer eligibility and treatment of new commits. Requiring a pull request alone does not require a review."],["Could someone bypass it?","List eligible roles, teams and apps. Separately inspect evidence of actual bypasses and compare each with the local exception policy."]]},
  {"type":"text","text":"Compare the policy and effective configuration with a specific review record. A configured rule describes what should happen; the review helps establish what happened for one revision."}
]

#### Visualization

slide-type: guide
techniques: flow-diagram, illustration
composition: single
animation: staged-transition
devices: direct-labels, predict-reveal

#### Rank

total: 77.3
scores: thesis 2, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 1
fingerprint: d8632f9645f3
review: e060c84b-5f02-4edf-9da1-8269bfff0acb
rubric: 3
ranked: 2026-12-28
why: Color separates the report from local choices, but two identically labeled table rows conceal the practical surprise that a required pull request can allow zero approvals.
fix: Flow diagram — “Requiring a pull request need not require approval”: send a change through a zero-approval gate, then raise the minimum and expose the separate bypass route.
