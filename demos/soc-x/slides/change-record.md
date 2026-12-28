### Finch approved it. Who pushed it? {#change-record}

#### Notes

illustrative

#### Summary

Finch’s approval matches the pull request head at merge. It identifies the reviewer but not the account that pushed the code.

#### Keywords

pull request, commit ID, head revision, stale approval, dismissal, reviewer eligibility, Git push, Finch

#### Captions

- The pull request says approved. Can I give the reviewer’s name now?
- First compare the reviewed revision with the branch tip at merge. A later push could have changed the code.
- Both IDs match, and Finch’s approval still stands. Who sent the code?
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
techniques: illustration
composition: juxtaposed
animation: staged-transition
devices: direct-labels, predict-reveal

#### Rank

total: 78.8
scores: thesis 3, arc 3, focus 3, encoding 1, evidence 3, voice 3, memorability 0
fingerprint: a7e0d7df25af
review: e060c84b-5f02-4edf-9da1-8269bfff0acb
rubric: 3
ranked: 2026-12-28
why: The orange menu makes a novice remember the reviewed ID across panes instead of comparing both IDs, then removes Finch and the revision entirely from the unresolved hold.
fix: Illustration — “Finch approved this revision, but who pushed it?”: line up the review stamp with the branch-tip ID on one commit and leave a conspicuous empty pusher field.
