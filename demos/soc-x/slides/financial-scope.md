### Two matching totals, one bad rate {#financial-scope}

#### Notes

illustrative

#### Summary

A SOC 1 report examines provider controls relevant to a customer’s internal control over financial reporting, not the accuracy of every ledger entry.

#### Keywords

ICFR, service organization, user entity, pay rate approval, payroll register, wage expense, reconciliation, control objectives, management assertion, restricted use, service auditor

#### Captions

- Imagine a pay raise nobody approved. Would our two totals expose it?
- No. If the processor used the wrong rate and finance copied the result perfectly, both records would agree.
- Where would you look before relying on that processor?
- Find rate changes in the system description. Check which controls the auditor examined and which approvals the customer still owns.

#### Steps

- Follow the pay raise into the provider’s payroll register. Find payroll processing and its control objectives in the system description.
- The raise lacks approval, but both books still show $48,600. Check the customer’s approval record.
- Compare management’s written assertion about the system and control design with the independent auditor’s opinion.

#### Reading

[
  {"type":"text","text":"Synthetic example: for run 17, the provider’s payroll register shows $48,600 in gross pay. Finance records $48,600 of wage expense in the customer’s general ledger. Reconciling those two totals checks the transfer. It cannot detect a pay rate that was wrong in both places."},
  {"type":"text","text":"Start with the customer’s financial statements. Which expense could be misstated, and how? In the service organization’s system description, locate the payroll service used, the inputs it accepts and the control objectives relevant to that risk. A report on a different service from the same provider will not answer the question."},
  {"type":"table","caption":"Who stands behind which part of SOC 1?","columns":["Reader’s check","What to look for"],"rows":[["Provider management","A written assertion about fair presentation of the system description and suitable control design, plus operating effectiveness for Type 2."],["Independent service auditor","An opinion on those matters. Read the scope, dates and any qualifications before relying on the report."],["Customer","Identify any complementary controls the provider assumes customers perform. Here, retain rate approvals and reconcile the register to the ledger."]]},
  {"type":"text","text":"Use is restricted to the service organization’s management, customers using the service and the auditors of those customers’ financial statements. Follow the report’s use restriction rather than forwarding it as a public credential."}
]

#### Visualization

slide-type: concept
techniques: flow-diagram, big-number
composition: sequential
animation: staged-transition
devices: predict-reveal, highlight

#### Rank

total: 86.4
scores: thesis 3, arc 2, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 43dcac538ba3
review: 7f1fce96-7df4-4e31-b0d4-6ada455632bf
rubric: 3
ranked: 2026-12-28
why: The rejected raise tag beside two identical synthetic totals explains exactly how reconciliation can miss a bad input. The last step changes to assertion versus opinion without showing either document.
fix: Flow diagram: finish on the missing authorization at the input tag under “Matching totals can hide an unauthorized raise.”
