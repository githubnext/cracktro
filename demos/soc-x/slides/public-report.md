### The public report omits test results {#public-report}

#### Summary

SOC 3 provides general-use assurance but omits the detailed tests and results that authorized readers can inspect in SOC 2 Type 2.

#### Keywords

distribution, restricted use, intended users, vendor review, change approval, sample exceptions, assurance level, detailed test results

#### Captions

- The public report lists no missed approvals. Does that mean the auditor found none?
- No. It leaves out the individual tests and results. An eligible reviewer can ask for the detailed report covering that system and period.
- What if I only care about the release we shipped?
- Start with its change identifier. Look for a dated approval tied to that exact change, whether or not the auditor sampled it.

#### Steps

- The restricted SOC 2 Type 2 report opens to show the detailed controls, tests and results that SOC 3 omits.
- An approval receipt appears outside both reports. To identify the approver, look up the change identifier, reviewer and time in the approval system.

#### Reading

[
  {"type":"text","text":"SOC 3 is a general-use report, not level three of an assurance ladder. It addresses effectiveness over a period; there is no SOC 3 Type 1 versus Type 2 choice. Read any use restrictions on the actual report before distributing it."},
  {"type":"table","caption":"Choose the evidence by the question","columns":["Question","Where to look","Limit"],"rows":[["What can we share broadly?","SOC 3: management’s assertion and the independent auditor’s opinion for the stated system and period.","It omits the detailed system description, individual controls, tests and results found in SOC 2 Type 2."],["Were there exceptions in the approval sample?","If you are an intended user, request the restricted SOC 2 Type 2 for the relevant service and period. Locate the approval control, test procedure and results.","First check that approval was in scope and tested. Silence in a public report does not mean a clean sample."],["Who approved this change?","Retrieve the dated approval event and match its reviewer and change identifier to the released version.","A control test may use a sample that never included this change. A record of who pushed it is not evidence of who approved it."]]},
  {"type":"text","text":"Keep the two requests separate: ask the provider for in-scope assurance evidence through the authorized channel, and ask the owner of the approval system to preserve the individual event before it expires."}
]

#### Visualization

slide-type: concept
techniques: illustration, custom:report-cutaway
composition: juxtaposed
animation: progressive-reveal
devices: predict-reveal, highlight

#### Rank

total: 79
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 1
fingerprint: 4715b9b2c2ca
review: e060c84b-5f02-4edf-9da1-8269bfff0acb
rubric: 3
ranked: 2026-12-28
why: The title and captions prevent a dangerous inference from silence, but the stock three-card row gives a local approval the same visual status as two auditor reports.
fix: Illustration — “SOC 3 leaves out the test results”: fan open two reports to show the test pages present only in SOC 2 Type 2, with the repository receipt outside both.
