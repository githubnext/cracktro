### Which promises does the opinion cover? {#trust-services}

#### Notes

illustrative

#### Summary

The common criteria address Security across all categories. Look for each additional category in the opinion: an available service can still lose an authorized request.

#### Keywords

SOC 2, Trust Services Criteria, Security, Availability, Processing integrity, Confidentiality, Privacy, personal information, service commitments

#### Captions

- I can reach the service, and it recognizes my account. Where did my release go?
- The clock tells us about availability. Look at the missing release in the middle. That raises a processing integrity question. Check whether the opinion covers both.
- And if the deployment history includes my email, is a permission check enough?
- It tells us who can look. We still need to know why the service collected your address and how long it keeps it.

#### Steps

- Availability asks whether customers can use the service when promised.
- Processing integrity asks whether the service completed each valid, authorized request accurately and on time.
- Confidentiality protects information designated confidential, including a private build manifest.
- Privacy covers the handling of personal information such as a reviewer’s email, even without a leak.

#### Reading

[
  {"type":"text","text":"Start with the categories named in the opinion. The common criteria address Security and apply across the categories. Availability, Processing Integrity, Confidentiality and Privacy each have additional criteria when in scope. A Security-only opinion does not cover those additional criteria merely because a control also helps with another goal."},
  {"type":"table","caption":"Five different questions about a synthetic release service","columns":["Category","Meaning","Possible evidence"],"rows":[["Security","Protect information and systems against unauthorized access or disclosure and damage that could compromise the service.","Compare approved deployment privileges with actual access and rejected deployment attempts."],["Availability","Keep information and systems available for operation and use as committed. The commitment sets the target.","Compare outage records and recovery exercises with the agreed operating window and recovery objectives."],["Processing integrity","Processing must be complete, valid, accurate, timely and authorized. An online service can still drop or duplicate requests.","Reconcile accepted requests to completed releases by build identifier and time. Investigate missing, duplicate and invalid requests."],["Confidentiality","Protect information designated confidential from identification through disposal. It need not concern a person.","Trace a private build manifest through access restrictions, retention and disposal records."],["Privacy","Collect, use, retain, disclose and dispose of personal information in line with commitments. Consider notice, choice, access, correction and monitoring as applicable.","Compare the stated purpose for reviewer emails with actual use, retention and responses to correction requests."]]},
  {"type":"text","text":"A confidential manifest might contain no personal data. A reviewer’s address can raise privacy questions without a disclosure incident. These are examples for scoping a review, not evidence that a particular provider included every category."}
]

#### Visualization

slide-type: concept
techniques: custom:shared-security-foundation
composition: juxtaposed
animation: progressive-reveal
continuity: The security foundation stays fixed as four release-service examples acquire their category names.

#### Rank

total: 86.4
scores: thesis 2, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: d675686af1f4
review: 7f1fce96-7df4-4e31-b0d4-6ada455632bf
rubric: 3
ranked: 2026-12-28
why: The security foundation and missing release distinguish availability from processing integrity. At first the question above the icons and a different question below them compete for attention.
fix: Progressive reveal: pair one scenario question at a time with its category on the foundation under “Check which promises the opinion actually covers.”
