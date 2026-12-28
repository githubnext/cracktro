### Did the auditor test the host’s door controls? {#boundary}

#### Notes

illustrative

#### Summary

Naming a host in the system description does not put its controls in scope. Check the method, then compare management’s assertion with the auditor’s opinion.

#### Keywords

SOC 2 Type 2, service commitments, system requirements, DC 200, subservice organization, carve-out, inclusive method, complementary user entity controls, physical access

#### Captions

- Our release service rents servers. If the report mentions the host, did anyone check who can walk into the server room?
- Under a carve-out, the examination stops at the handoff. The inclusive method brings the host’s relevant controls inside. Check which method the report names.
- But the release provider still has work to do, right?
- Yes. Find how it monitors the host. With a carve-out, seek separate evidence about the door. Compare management’s claim with the auditor’s actual opinion.

#### Steps

- The system description traces the release path to the host. Mentioning the host alone does not establish coverage.
- Carve-out excludes the host’s controls from testing here. Inclusive brings its relevant controls into the examination.
- Management asserts that the description presents the system and that controls were suitably designed and operated effectively throughout the period.
- The independent auditor gives a scoped opinion, not a record of who approved a release.

#### Reading

[
  {"type":"text","text":"Synthetic example: a release service promises customers that only authorized releases will reach production. Its system must check approval for the exact build before deployment. The first statement is a service commitment. The second is a system requirement the provider chose to meet it."},
  {"type":"table","caption":"How to read a SOC 2 Type 2 report","columns":["Part","What to check"],"rows":[["Management’s system description","Match the service, period and applicable criteria to your use. Trace infrastructure, software, people, procedures and data from build to deployment. Look for significant changes during the period and incidents that meet the disclosure criteria."],["Management’s assertion","Management takes responsibility for presenting the system as designed and implemented under the description criteria. It addresses whether the controls were suitably designed and operated effectively throughout the period to give reasonable assurance that commitments and requirements would be met."],["Independent service auditor’s opinion","Check the auditor’s conclusion on the description, design and operating effectiveness in all material respects. Read the basis for any modification and the assumptions about controls others must operate."],["Tests and results","Find which controls the auditor tested, how, and what deviations appeared. This section serves a different purpose from the opinion."]]},
  {"type":"text","text":"The host is a subservice organization if the release service needs the host’s controls alongside its own. Under carve-out, look for the service provided, the criteria involved and the types of controls assumed at the host. The auditor does not examine the host’s controls here. Check how the provider monitors the host and obtain separate assurance about physical access if it matters. Under the inclusive method, the relevant hosting components and controls form part of the description and examination."},
  {"type":"text","text":"Also check complementary user entity controls: actions management assumes customers take. For example, the service can enforce an approver list while the customer remains responsible for removing departed reviewers. Neither the host’s report nor the service’s opinion shows whether your team removed a specific person."}
]

#### Visualization

slide-type: guide
techniques: custom:examination-perimeter
composition: single
animation: staged-transition
continuity: The build crosses the same threshold in both methods. Only the inclusive examination extends to the host’s relevant controls.

#### Rank

total: 80.3
scores: thesis 3, arc 2, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 9a10242cd585
review: 7f1fce96-7df4-4e31-b0d4-6ada455632bf
rubric: 3
ranked: 2026-12-28
why: The door makes the host’s role tangible, but the adjacent outlines look like separate territories rather than nested alternatives. The last two steps add customer assumptions and opinion language to an unchanged perimeter.
fix: Progressive reveal: expand one examination outline from the service to the host’s door under “Naming the host doesn’t put its controls in scope.”
