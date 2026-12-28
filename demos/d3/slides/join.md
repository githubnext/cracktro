### Same order. Different checked labels. {#join}

#### Notes

illustrative

#### Summary

Both D3 joins sort the labels from A, B, C to C, A, B. Node 02 keeps its check in each list: the index join rebinds it to A in slot 2, while the keyed join moves it with B to slot 3.

#### Keywords

D3, data join, index join, stable key, native HTML, DOM identity, sorting, show evidence

#### Captions

- Both copies start with B on checked node 02. After sorting to C, A, B, which label gets the check in each list?
- By index, D3 pairs the second record with the second node. Node 02 stays put, keeps its check, and now shows A.
- Both copies still read C, A, B. Why is the other check beside B?
- A stable ID matches B back to the same native node, even in a new slot. The check is on the node, not in the data.

#### Steps

- Sort both lists to C, A, B. Node 02 is still checked in both lists: it now shows A by index and still shows B by key.

#### Reading

[{"type":"text","text":"Predict the check owner before pressing Right. Both lists start with A on node 01, B on checked node 02, and C on node 03. Both end in record order C, A, B. By index, the serials stay 01, 02, 03, so checked node 02 now displays A in the second slot. By stable ID, the serials become 03, 01, 02, so checked node 02 still displays B, in the third slot."},{"type":"text","text":"The stamp lives on the native HTML node, not in a record. The demo compares the checked node by JavaScript reference before and after each join. For state that should follow the item, use a stable ID. For state that should follow the slot, matching by index may be intentional."},{"type":"text","text":"Bostock, Ogievetsky and Heer (2011), section 3.2, Figure 6 (PDF page 4), explain data joins using enter, update and exit. The `.join()` helper shown in Show evidence is modern d3-selection v3.0.1, not the paper's syntax."}]

#### Visualization

slide-type: diagram
techniques: custom:dom-tiles
composition: juxtaposed
animation: staged-transition
devices: predict-reveal, direct-labels, evidence-drill

#### Bibliography

- ref: d3-paper
  role: supporting
  claim: D3 binds data to elements by index or with a key function; enter, update, and exit distinguish the resulting matches.
  locator: Section 3.2, Figure 6, page 4
  note: Page number in the PDF. The letter lists and check stamp are synthetic.
- ref: d3-selection
  role: supporting
  claim: The modern join helper orders the merged enter and update selections and removes exits by default.
  locator: lines 9–14
  note: src/selection/join.js in v3.0.1. Code excerpt attributed to D3 Selection contributors, ISC. This helper is not 2011 syntax.

#### Rank

total: 84.8
scores: thesis 2, arc 3, focus 3, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 894bb62cd864
rubric: 3
ranked: 2026-12-28
why: The live comparison and pinned excerpt prove the distinction; the visible lane code still emphasizes binding more than reordering, and the heading gives away the difference.
fix: Direct labels: separate .data() matching from .join() ordering and expose the conclusion at reveal. Title: The key keeps B on node 02.
