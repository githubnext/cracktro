### SOC-x {#title}

#### Summary

GitHub Enterprise Cloud is our case for separating what a System and Organization Controls report says about a service from what happened in a repository.

#### Keywords

SOC 1, SOC 2, SOC 3, vendor review, audit evidence, production change

#### Captions

- If I hand you an auditor’s report on GitHub, how close are you to explaining last week’s release?
- I’d know where to look for the controls the auditor examined. For the release itself, I’d start with the repository.

#### Steps

none

#### Reading

[
  {"type":"text","text":"SOC stands for System and Organization Controls. An independent auditor examines controls at a service provider and gives an opinion within a defined scope. The report is not a certification."},
  {"type":"text","text":"Consider two files. In the first, a vendor reviewer checks which GitHub service, controls and dates the opinion covers. In the second, an engineer collects records of a production change. Which file could identify the account that pushed the code?"}
]

#### Visualization

slide-type: title
techniques: illustration
composition: single
animation: staged-transition

#### Rank

total: 82.5
scores: thesis 2, arc 3, focus 3, encoding 2, evidence -, voice 3, memorability 2
fingerprint: c0cb0f3a4c55
review: e060c84b-5f02-4edf-9da1-8269bfff0acb
rubric: 3
ranked: 2026-12-28
why: The crossed folders give SOC-x a recognizable silhouette and the question gives engineers a reason to listen, but the X does not yet distinguish an audit from a push record.
fix: Illustration — “Look in the repository for who pushed”: pull a commit slip out beside the SOC folder, leaving the actor field absent from the report.
