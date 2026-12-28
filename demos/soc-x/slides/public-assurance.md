### Which files does the opinion cover? {#public-assurance}

#### Notes

illustrative

#### Summary

A SOC 3 opinion addresses management’s assertion about control effectiveness for the stated system, criteria and period.

#### Keywords

general use, service commitment, system boundary, Trust Services Criteria, security, independent auditor, hosted vault, desktop app, local copies

#### Captions

- I can open the same document in a browser and on a laptop. Does the report cover both?
- Follow the boundary, not the file. In this example it covers the hosted service, not the desktop app.
- What exactly did the auditor weigh in on?
- Management says the security controls worked over the stated period. The auditor gives an opinion on whether that assertion is fairly stated.

#### Steps

- A copy lands on the laptop beyond the report boundary. Hosted storage and sign-in are in scope, but the desktop app and local copies are not.
- Management asserts that the controls were effective from January through June under the applicable security criteria, without making an uptime claim.
- The independent auditor gives an opinion on whether the assertion is fairly stated in all material respects. It cannot extend the boundary or period.

#### Reading

[
  {"type":"text","text":"A SOC 3 report is intended for general use. It addresses the effectiveness of controls over a period based on the applicable Trust Services Criteria. Start with the commitment the service organization makes and the system requirements needed to keep it. Do not assume every service or every trust category is covered."},
  {"type":"table","caption":"Synthetic example: a hosted file vault","columns":["What to find","How it limits the claim"],"rows":[["Service commitment","Only authorized users may open hosted files. The service must check access before returning a file."],["System boundary","The hosted vault, including sign-in and storage, is in scope. A desktop app and files saved locally are outside this example’s boundary."],["Management’s written assertion","Management says controls were effective throughout January to June to provide reasonable assurance that the commitments and system requirements were met under the applicable security criteria."],["Independent auditor’s opinion","The auditor addresses whether the assertion is fairly stated in all material respects based on the applicable criteria. Read the actual conclusion and any modifications."]]},
  {"type":"text","text":"A favorable opinion here would not establish how a laptop protects a local copy, whether the service met an uptime target, or how the controls worked in July. For a local copy, ask the device owner for evidence about who can read files on that device."}
]

#### Visualization

slide-type: guide
techniques: illustration, custom:system-perimeter
composition: juxtaposed
animation: staged-transition
devices: predict-reveal, highlight

#### Rank

total: 59.1
scores: thesis 2, arc 2, focus 2, encoding 1, evidence 3, voice 2, memorability 0
fingerprint: 9a881927a75f
review: e060c84b-5f02-4edf-9da1-8269bfff0acb
rubric: 3
ranked: 2026-12-28
why: The reusable index swaps out the hosted-only answer for abstract opinion language, so neither the vault nor the laptop remains visible when the audience needs to distinguish them.
fix: Illustration — “The opinion stops at the hosted vault”: move a copy onto a laptop beyond a labeled security perimeter while the dated opinion stays attached to the vault.
