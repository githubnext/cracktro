### Keep both records for the same commit {#finale}

#### Notes

illustrative

#### Summary

Join the saved push and approval by repository and revision to show who did what.

#### Keywords

change evidence, audit trail, account attribution, pull request, review history

#### Captions

- Eight days later, can we finally answer both questions about change four eighteen?
- Kite pushed the code. Finch approved it fourteen minutes later. We know because both records point to the same revision in the same repository.

#### Steps

none

#### Reading

[
  {"type":"text","text":"Synthetic case, day eight. The seal between the two records is commit a61e9c2 in the checkout repository. Both records refer to the same full commit ID."},
  {"type":"table","caption":"Change #418 · 10 June 2026","columns":["Time in UTC","Record","Account and action"],"rows":[["09:12","Archived push to fix-tax","Kite pushed a61e9c2."],["09:26","Review of pull request #418","Finch approved a61e9c2."]]},
  {"type":"text","text":"GitHub’s SOC 2 report describes the service. Keep the push and approval together so you can answer for a particular change."}
]

#### Visualization

slide-type: concept
techniques: custom:joined-records
composition: juxtaposed
animation: staged-transition
continuity: The two records answer the opening questions in their original order.
