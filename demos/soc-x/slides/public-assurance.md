### Which files does the opinion cover? {#public-assurance}

#### Notes

illustrative

#### Summary

A SOC 3 opinion addresses management’s assertion about control effectiveness for the stated system, criteria and period.

#### Keywords

general use, service commitment, system boundary, Trust Services Criteria, security, independent auditor, hosted vault, local copies

#### Captions

- I can open the same document in a browser and on a laptop. Does the report cover both?
- Follow the boundary, not the file. In this example it covers the hosted service, not the desktop app.
- What exactly did the auditor weigh in on?
- Management says the security controls worked over the stated period. The auditor gives an opinion on whether that assertion is fairly stated.

#### Steps

- The system boundary appears. The hosted vault and sign-in service are in scope, but the desktop app and local copies are not.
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
techniques: custom:report-excerpt
composition: sequential
animation: staged-transition
devices: highlight, predict-reveal
