### Who required the second pair of eyes? {#customer-controls}

#### Summary

Map each applicable customer responsibility to an owner, then test the local rule and its bypasses.

#### Keywords

complementary user entity controls, CUECs, GitHub rulesets, protected branches, review dismissal, minimum approvals

#### Captions

- Does a GitHub report tell me whether our team required an independent reviewer?
- Look for what the report assumes customers do. Then ask the repository owner how your team meets the applicable responsibilities.
- Our branch requires a pull request. Isn’t that enough?
- You can require a pull request without an approving review. Check the approval count and who could skip it, including apps.

#### Steps

- A local branch rule illustrates why the reviewer must check the approval count as well as the pull request requirement.
- The bypass list identifies eligible roles, teams and apps. Separate evidence establishes whether a bypass occurred.

#### Reading

[
  {"type":"text","text":"Complementary user entity controls are controls the provider assumes customers implement as part of the system’s design. Use the applicable SOC 2 report’s exact wording. Record applicability, responsible owner, frequency and evidence for each item. Document the reason for any item you set aside."},
  {"type":"table","caption":"Local design examples, not quoted GitHub requirements","columns":["Question","Evidence"],"rows":[["Did the rule cover main at merge?","Check historical branch targets, exclusions and enforcement status. A screenshot taken today may not show the earlier setting."],["Did it require independent approval?","Inspect the approval count, reviewer eligibility and treatment of new commits. Requiring a pull request alone does not require a review."],["Could someone bypass it?","List eligible roles, teams and apps. Separately inspect evidence of actual bypasses and compare each with the local exception policy."]]},
  {"type":"text","text":"Compare the policy and effective configuration with a specific review record. A configured rule describes what should happen; the review helps establish what happened for one revision."}
]

#### Visualization

slide-type: guide
techniques: table
composition: single
animation: staged-transition
