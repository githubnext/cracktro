### Whose controls did the auditor test? {#boundary}

#### Notes

illustrative

#### Summary

Match the customer promise to the system description, management’s assertion and the auditor’s opinion before relying on a provider or its host.

#### Keywords

SOC 2 Type 2, service commitments, system requirements, DC 200, subservice organization, carve-out, inclusive method, complementary user entity controls

#### Captions

- Our release service rents servers. If the report mentions the host, did anyone check who can walk into the server room?
- Look for the method beside the hosting service. Under a carve-out, we need separate evidence about the host’s door controls.
- But the release provider still has work to do, right?
- Yes. Find how it monitors the host. Then compare what management claims with what the independent auditor actually concluded.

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
techniques: custom:report-index
composition: juxtaposed
animation: staged-transition
