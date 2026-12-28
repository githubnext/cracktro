### Eight days later {#day-eight}

#### Notes

illustrative

#### Summary

Identifying who pushed a change and who approved it takes separate evidence tied to the same revision.

#### Keywords

GitHub, change #418, day eight, pull request review, commit author, account identity, production release

#### Captions

- Eight days after we shipped, a reviewer calls. Can I read them the name on the commit?
- That tells you who the commit lists as author. Someone else could have pushed it.
- I can see an approval on the pull request. Does that settle the other question?
- Check the revision first. If someone pushed more code after the review, the approval may cover a different change.

#### Steps

- The push question comes into focus. The author on the commit may differ from the account that pushed it.
- The approval question comes into focus. Check whether a later push changed the revision after review.

#### Reading

[
  {"type":"text","text":"Fictional case: eight days after your team shipped change #418, a reviewer asks who pushed it and who approved it. You have GitHub’s SOC 2 report. What other records would you ask for?"},
  {"type":"table","caption":"Two questions about change #418","columns":["Question","Record to seek","Check before answering"],"rows":[["Who pushed it?","A push event with the account, repository, time and revision.","Do the repository and commit match the change? The author field alone cannot establish who pushed it."],["Who approved it?","An approving pull request review with its reviewer, time and revision.","Did the reviewer approve the shipped revision? Look for later pushes or a dismissed review."]]},
  {"type":"text","text":"Start with the release record to identify the code that shipped. If a merge or squash produced a new commit, trace it back to the reviewed revision. If one record is missing, mark that question unresolved rather than copying a name from the other record."}
]

#### Visualization

slide-type: concept
techniques: custom:paired-records
composition: juxtaposed
animation: staged-transition
