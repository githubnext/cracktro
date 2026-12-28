### Would this release pass the test? {#exception}

#### Notes

illustrative

#### Summary

In this alternate version of change #418, approval arrives seven minutes after deployment. One exception in three tests does not determine the auditor’s opinion.

#### Keywords

SOC 2 Type 2, CC8, change management, sampling, population, operating effectiveness, late approval, deviation, materiality, compensating controls

#### Captions

- Suppose build B went live at 10:02. Before I mark this alternate version of change #418 as reviewed, what am I missing?
- Find the first independent approval of that build. Here it lands at 10:09, seven minutes past the cutoff.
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
techniques: custom:approval-cutoff-timeline
composition: sequential
animation: progressive-reveal
continuity: Hold deployment at 10:02 and mark the seven one-minute intervals to approval on the same clock. Keep the gap visible when reporting the sample result.

#### Rank

total: 79
scores: thesis 3, arc 3, focus 3, encoding 2, evidence 3, voice 3, memorability 1
fingerprint: b83b67c258ea
review: e060c84b-5f02-4edf-9da1-8269bfff0acb
rubric: 3
ranked: 2026-12-28
why: The reveal lets the audience judge a late approval without generalizing from one sample, but identical cards leave the audience to calculate the interval and remember this is an alternate #418.
fix: Timeline — “Approval came seven minutes too late”: mark the 10:02 deployment as a cutoff and land the 10:09 approval beyond it on a clearly labeled alternate release path.
