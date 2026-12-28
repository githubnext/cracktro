### Can an urgent fix slip past review? {#governance}

#### Notes

illustrative

#### Summary

The release owner communicates the rule, assesses the risk of an urgent bypass and follows a missed review through a fix and a retest of that same route.

#### Keywords

CC1, CC2, CC3, CC4, CC5, control environment, information and communication, risk assessment, monitoring activities, control activities, self-approval, urgent release, retest

#### Captions

- I can show you a setting that blocks me from approving my own work. What else would you ask for?
- Who owns the rule and tells reviewers about it? Now follow the upper route. An urgent release can go around the second reviewer.
- We found a gap last month and closed the ticket. Does that help?
- It gives us a lead. Show the follow-up test where someone tried the same path and the service stopped the release.

#### Steps

- CC3 focuses on risk assessment: the team considers self-approval through an urgent release path.
- CC4 focuses on monitoring: an owner investigates a missed review and retests the fix.
- CC5 focuses on control activities: this team enforces independent review, one possible response to the risk.

#### Reading

[
  {"type":"text","text":"A criterion describes what the auditor evaluates. A control is something the organization does to address a risk. Evidence lets the auditor assess the control. In this synthetic example, a release service chooses independent review to reduce the risk of a developer shipping an unauthorized change."},
  {"type":"table","caption":"Common criteria groups CC1–CC5 applied to one risk","columns":["Group","How it applies","Possible evidence"],"rows":[["CC1 · Control environment","Leadership establishes expectations for conduct, oversight, competence and accountability. Who can change the approval rule and who oversees that person?","A charter assigns the release owner. Oversight minutes record a challenge to that owner’s decision."],["CC2 · Information and communication","Use relevant, reliable information and communicate responsibilities internally and externally as needed. Did reviewers learn about the new rule?","Compare a dated notice and acknowledgments with the list of affected reviewers, including recent hires."],["CC3 · Risk assessment","Set objectives, identify and assess risks including fraud, and reconsider them when conditions change.","A risk assessment considers self-approval and identifies how a newly introduced urgent release path could defeat the intended review."],["CC4 · Monitoring activities","Evaluate whether controls continue to work and communicate deficiencies to the people who can correct them.","Trace a missed review from a monitoring report to an assigned fix, escalation and a retest of the same path."],["CC5 · Control activities","Select, develop and put controls into practice through policies, procedures and technology.","Compare the independent review policy with the deployed configuration and a test showing the author cannot approve their own release."]]},
  {"type":"text","text":"These groups overlap. A monitoring report can also inform a risk assessment. The examples do not define a universal checklist, review frequency or required number of approvers. A successful configuration test today does not establish how the rule worked over an earlier period."}
]

#### Visualization

slide-type: guide
techniques: custom:approval-bypass-loop
composition: single
animation: staged-transition
continuity: Keep the routine route fixed as the urgent bypass opens, monitoring sends the release back for a retest and the new control blocks self-approval.

#### Rank

total: 62.1
scores: thesis 2, arc 2, focus 2, encoding 1, evidence 3, voice 3, memorability 0
fingerprint: abfa210f00c9
review: e060c84b-5f02-4edf-9da1-8269bfff0acb
rubric: 3
ranked: 2026-12-28
why: Another full five-row criteria table, initially highlighting two rows, buries the urgent release that could evade review and never shows how a retest closes that gap.
fix: Flow diagram — “Retest the urgent path that skipped review”: split normal and urgent releases around the approval gate, then show the owner closing the gap and replaying the failed route.
