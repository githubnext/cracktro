### Would this release pass the test? {#exception}

#### Notes

illustrative

#### Summary

A late approval can be a test exception without determining the service auditor’s opinion on the system.

#### Keywords

SOC 2 Type 2, CC8, change management, sampling, population, operating effectiveness, deviation, materiality, compensating controls

#### Captions

- The build has an independent approval. Before I mark it as reviewed, what am I missing?
- Check the order. This team requires approval before release, and the first decision arrived seven minutes too late.
- Does one miss mean the auditor had to change the opinion?
- The auditor considers how serious and widespread the problem is and what other controls worked. Read the opinion separately from the test results.

#### Steps

- The first independent approval for build B appears at 10:09, seven minutes after the 10:02 deployment of change #418.
- One of three sampled releases failed this team’s timing rule. The test result alone does not determine the auditor’s opinion.

#### Reading

[
  {"type":"text","text":"Synthetic what-if for change #418. This is a fictional release service, not a GitHub observation or a finding from an actual report. The team’s own control requires an independent reviewer to approve the exact build before every routine production release. Neither the sample size nor that particular workflow is a universal SOC 2 requirement."},
  {"type":"table","caption":"Worked Type 2 test of operating effectiveness","columns":["Test stage","What the auditor does or finds"],"rows":[["Population","Reconcile the deployment log to production release records for the examination period. In this example there are 12 routine releases. Check that urgent changes follow a separately defined path rather than silently dropping them."],["Sample and procedure","Select 3 routine releases across the period. Match each deployed build to its review history. Verify reviewer independence, the decision, the exact revision and the order of events on a common clock."],["Observation","Two sampled releases had timely approval. For change #418, build B went live at 10:02. The complete review history shows its first independent approval at 10:09 on the same day."],["Result","One exception in 3 tested: the right reviewer approved the right build 7 minutes too late. The timing rule failed. The sample does not establish how many of the other 9 releases had exceptions."]]},
  {"type":"text","text":"A missing record would pose a different question: can other reliable evidence establish timely approval? Here the records establish the wrong order. A later approval does not retroactively satisfy the preventive control."},
  {"type":"text","text":"The auditor evaluates the cause, significance and extent of the deviation, may test further, and considers whether other controls addressed the risk. An exception can coexist with an unmodified opinion. A material problem may change the opinion. Read the actual opinion and its basis rather than calculating a verdict from the sample. Then assess whether the issue affects your own reliance on the service."}
]

#### Visualization

slide-type: guide
techniques: custom:paired-records
composition: sequential
animation: progressive-reveal
