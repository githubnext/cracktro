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
review: 7f1fce96-7df4-4e31-b0d4-6ada455632bf
rubric: 3
ranked: 2026-12-28
why: The crossed folders make a recognizable SOC-x cover and the push question gives it stakes, but only the dialogue contrasts the report with the repository.
fix: Illustration: slip an unidentified push receipt out of the SOC folder under “A service report can’t name your pusher.”
