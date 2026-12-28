### One change, two records to find {#day-eight}

#### Notes

illustrative

#### Summary

Identifying who pushed a change and who approved it takes separate evidence tied to the same revision.

#### Keywords

GitHub, change #418, day eight, push event, pull request review, commit author, account identity, production release, stale approval

#### Captions

- Eight days after we shipped, a reviewer calls. Can I read them the name on the commit?
- That tells you who the commit lists as author. Someone else could have pushed it.
- I can see an approval on the pull request. Does that settle the other question?
- Check the revision first. If someone pushed more code after the review, the approval may cover a different change.

#### Steps

- Follow the push branch from change #418. The author on the commit may differ from the account that pushed it.
- An approval appears on an earlier revision. If someone pushed again, check whether the reviewer approved what shipped.

#### Reading

[
  {"type":"text","text":"Fictional case: eight days after your team shipped change #418, a reviewer asks who pushed it and who approved it. You have GitHub’s SOC 2 report. What other records would you ask for?"},
  {"type":"table","caption":"Two questions about change #418","columns":["Question","Record to seek","Check before answering"],"rows":[["Who pushed it?","A push event with the account, repository, time and revision.","Do the repository and commit match the change? The author field alone cannot establish who pushed it."],["Who approved it?","An approving pull request review with its reviewer, time and revision.","Did the reviewer approve the shipped revision? Look for later pushes or a dismissed review."]]},
  {"type":"text","text":"Start with the release record to identify the code that shipped. If a merge or squash produced a new commit, trace it back to the reviewed revision. If one record is missing, mark that question unresolved rather than copying a name from the other record."}
]

#### Visualization

slide-type: concept
techniques: flow-diagram, timeline
composition: single
animation: staged-transition
devices: predict-reveal, highlight

#### Rank

total: 79
scores: thesis 2, arc 3, focus 3, encoding 2, evidence 3, voice 3, memorability 1
fingerprint: bd7345636144
review: e060c84b-5f02-4edf-9da1-8269bfff0acb
rubric: 3
ranked: 2026-12-28
why: The author-versus-pusher and stale-review questions set up a real investigation, but alternating highlights on twin question cards never show what could have changed.
fix: Timeline — “A push and an approval need separate proof”: draw a branch with an approval stamped on one commit, then extend the branch past the stamp to day eight.
