### Permission is not approval {#operations}

#### Notes

illustrative

#### Summary

The access grant and deployment alert cannot establish approval. Match the review and tests to the deployed revision, then check timing. Examine host recovery separately.

#### Keywords

CC6, CC7, CC8, CC9, logical and physical access, system operations, change management, risk mitigation, incident response, vendor risk, revision match

#### Captions

- The engineer was on the release team, and the monitoring system saw the deployment. Can we close the review?
- The badge opens the gate. The alert records activity. Neither tells us whether a reviewer approved build B.
- What if the developer pushed another commit after review?
- Match the review to the revision that shipped. Check the decision time too. A host recovery drill answers a different question: could service resume after disruption?

#### Steps

- CC7 traces an unusual deployment alert to investigation, response and recovery. Detection does not establish approval.
- CC8 matches the reviewer’s decision and tests to the revision that shipped, then compares approval and deployment times.
- CC9 checks how the provider manages disruption and supplier risks, including failures at a host.

#### Reading

[
  {"type":"text","text":"In this synthetic release service, a single deployment raises separate questions about access, detection, authorization and resilience. The following records are examples, not prescribed tools or paperwork."},
  {"type":"table","caption":"Common criteria groups CC6–CC9","columns":["Group","What the team addresses","How to examine an example"],"rows":[["CC6 · Logical and physical access controls","Restrict access to systems, data and facilities. Grant, change and remove permissions as responsibilities change.","Compare approved role requests with actual production access and revocation records. Compare badge grants with the server room roster. If the host operates that control and is carved out, look for separate evidence."],["CC7 · System operations","Monitor for vulnerabilities and anomalies, evaluate security events, respond to incidents and recover.","Trace an unusual deployment alert to a triage decision. If it became an incident, inspect containment actions and how the team verified recovery."],["CC8 · Change management","Authorize, develop or acquire, document, test, approve and implement changes in line with objectives.","Use build records to connect the production artifact to the reviewed revision. Compare test results, reviewer identity, decision and timing with the policy that applied to that class of change."],["CC9 · Risk mitigation","Address the risk of disruption and risks from vendors and business partners.","Read the host risk assessment and contingency plan. Inspect a recovery exercise, what failed, who took responsibility and whether the team closed the gaps."]]},
  {"type":"text","text":"For the approval question, start with CC8. A role assignment establishes permission, not a decision on a particular build. A monitoring alert may establish activity, not authorization. Supplier oversight matters even when the supplier’s own controls sit outside this examination."}
]

#### Visualization

slide-type: guide
techniques: custom:revision-interlock
composition: single
animation: staged-transition
continuity: Only the review fits the deployed build. The match stays visible while the host appears beneath it.

#### Rank

total: 65.2
scores: thesis 3, arc 2, focus 2, encoding 1, evidence 3, voice 2, memorability 0
fingerprint: 0dc66a7789c9
review: e060c84b-5f02-4edf-9da1-8269bfff0acb
rubric: 3
ranked: 2026-12-28
why: The title draws a sharp distinction, but the stock index replaces rather than compares evidence and ends on host recovery just as the narration asks about the reviewed revision.
fix: Illustration — “Only the review ties approval to this build”: try fitting an access badge, an alert and a signed revision into a build-shaped slot; keep the host dependency separate.
