### Where does the checkmark go? {#title}

#### Summary

A check is state on a native HTML element stamped `n2`. If the same records arrive in a different order, predict whether that element stays in the same row or follows the same record. This original example opens *D3: Data-Driven Documents*, by Michael Bostock, Vadim Ogievetsky and Jeffrey Heer (2011).

#### Keywords

D3, data join, DOM, native HTML element, reorder, node identity, checkmark

#### Captions

- One HTML element, stamped n2, carries a checkmark. When we reorder the records, where do you expect to see that check?
- Pick a side: same position or same item. The check belongs to the element, so we’ll need to find out what happens to that very element.

#### Reading

[
  {"type":"text","text":"D3: Data-Driven Documents is a 2011 paper by Michael Bostock, Vadim Ogievetsky and Jeffrey Heer. Its data join pairs incoming records with existing elements in the browser’s native document object model (DOM). In §3.2 and Figure 6, the matches form the update selection; unmatched incoming records enter and unmatched old elements exit."},
  {"type":"text","text":"In this original example a large tag stamped n2 stands for one specific HTML list element, not its current row number or a record ID. A checkmark marks state on that element. After the records change order, should the check appear in the same position or beside the same item? Predict where the actual element will be before comparing the joins."}
]

#### Visualization

slide-type: title
techniques: illustration, custom:identity-stamp
composition: single
animation: staged-transition
devices: direct-labels, predict-reveal

#### Bibliography

- ref: d3-paper
  role: supporting
  claim: A data join matches incoming records to existing document nodes; unmatched data and nodes form enter and exit selections.
  locator: §3.2, p. 4, Figure 6
  note: PDF page numbering; the stamped checkmark illustration is original.
  display: footer

#### Rank

total: 84.8
scores: thesis 2, arc 3, focus 3, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: dabcc3eaa1eb
rubric: 3
ranked: 2026-12-28
why: The checked n2 stamp makes the bet tangible; the routes label two possibilities rather than demonstrating movement.
fix: Forked path: put a fixed slot ruler on one branch and a movable B label on the other. Title: Track the node that owns the check.
