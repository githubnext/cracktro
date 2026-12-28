### Rewind to the morning of the push {#replay}

#### Notes

illustrative

#### Summary

An early Git events export and a saved push notification can connect the pushing account to the reviewed revision.

#### Keywords

enterprise audit log, Git client, webhook, archive, streaming, change evidence, attribution

#### Captions

- Suppose we could go back to the morning the code arrived. What would you keep?
- Save the push notification with its branch and resulting commit. Export Git events too, while the pushing account is still visible in the log.
- Would that export include a merge I made in the browser?
- No. Test your actual workflow, including web and automated changes. Keep another source for actions the export omits.

#### Steps

- The same-day Git events export names Kite. The saved push delivery matches the account, repository and time.
- Eight days later the archive links Kite’s push to a61e9c2, the revision Finch approved.

#### Reading

[
  {"type":"table","caption":"Synthetic replay of change #418 in checkout, June 2026, UTC","columns":["Time","Record","Evidence"],"rows":[["10 June 09:12","Saved push webhook","A Git client push updates refs/heads/fix-tax to commit a61e9c2, abbreviated."],["10 June 10:00","Git events export","The export names Kite as the pushing account in checkout at 09:12. The saved delivery matches the account, repository and time."],["18 June 09:12","Archive lookup","The resulting commit matches the full ID in Finch’s 09:26 approval on 10 June."]]},
  {"type":"text","text":"The push record here combines the exported actor and time with the archived notification’s branch and resulting commit. Do not assume an export supplies every field. Check for competing events, preserve original identifiers and leave the match unresolved if the evidence is ambiguous."},
  {"type":"text","text":"GitHub’s enterprise Git events export omits events initiated through the browser or the REST and GraphQL interfaces. For example, do not expect the push from a browser merge in that export. Test each path your team uses, including automation."},
  {"type":"text","text":"Arrange timely exports or streaming that includes Git events. Monitor delivery gaps, limit access and test retrieval under the team’s retention policy. Turning on collection after expiry does not restore the missing history."}
]

#### Visualization

slide-type: guide
techniques: table
composition: sequential
animation: progressive-reveal
