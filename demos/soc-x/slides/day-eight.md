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

total: 97
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 7512cd9f3c8e
review: 7f1fce96-7df4-4e31-b0d4-6ada455632bf
rubric: 3
ranked: 2026-12-28
why: The fork from #418 to two unknown accounts makes the evidence problem immediate. The earlier approval introduces a second trap: the reviewed code may differ from what shipped.
fix: Flow diagram: distinguish the pull request number from its changing head on the fork under “Trace the push and the approval to the shipped revision.”
