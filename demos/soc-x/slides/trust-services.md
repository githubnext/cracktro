### Which promise are you relying on? {#trust-services}

#### Notes

illustrative

#### Summary

Security provides the common criteria, while the report’s scope determines which additional Trust Services categories the auditor examined.

#### Keywords

SOC 2, availability, processing integrity, confidentiality, privacy, personal information, service commitments

#### Captions

- I can reach the service, and it recognizes my account. Where did my release go?
- Compare accepted requests with completed releases. A missing request points to a processing question even if the service stayed up.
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
techniques: table
composition: sequential
animation: progressive-reveal
