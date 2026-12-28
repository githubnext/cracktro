### The review answers half the question {#change-record}

#### Notes

illustrative

#### Summary

A dated approval can identify the reviewer of a particular revision but cannot identify the account that pushed it.

#### Keywords

pull request, commit ID, head revision, stale approval, dismissal, reviewer eligibility, Git push

#### Captions

- The pull request says approved. Can I give the reviewer’s name now?
- First compare the reviewed revision with the branch tip at merge. A later push could have changed the code.
- They match, and the approval still stands. Who sent the code?
- We can’t tell from this review. Someone can push a commit that another person wrote.

#### Steps

- The reviewed commit matches the pull request head at merge, and Finch’s approval still stands.
- The pushing account remains unknown. The review and commit author cannot identify it.

#### Reading

[
  {"type":"text","text":"Synthetic case: on 18 June 2026 a reviewer asks about change #418. The checkout repository has a pull request targeting main."},
  {"type":"table","caption":"Pull request #418 in checkout","columns":["Field","Recorded value"],"rows":[["Review account and state","Finch · APPROVED"],["Submitted","10 June 2026 at 09:26 UTC"],["Reviewed commit","a61e9c2, abbreviated"],["Pull request head at merge","a61e9c2, same full commit ID"],["Dismissal","None"],["Pushing account","Not established by this review"]]},
  {"type":"text","text":"Check the review history for later changes and dismissals. Confirm the reviewer was eligible under the rules in force at merge. A new revision can require fresh review. The pull request head may differ from the resulting merge or squash commit, so trace the build and deployment separately if the question is what reached production."}
]

#### Visualization

slide-type: guide
techniques: custom:record-inspection
composition: juxtaposed
animation: staged-transition
