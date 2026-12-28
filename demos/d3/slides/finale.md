### Keep B, not its slot {#finale}

#### Notes

illustrative

#### Summary

When A, B, C becomes B, D, a keyed join moves the exact checked B node from the second slot to the first. Key by the item when its state should follow it.

#### Keywords

D3, stable key, keyed join, DOM identity, native state, node reference

#### Captions

- Reset to A, B, C for one last move. Only B and D are next. Which native element ends up first?
- B's checked node 02 moves into the first slot. Before and after, it is the same object. Key by the item when state should follow the item.

#### Steps

- Join B and D by ID. The exact checked node 02 moves from slot 2 to slot 1; the next list is B, D.

#### Reading

[{"type":"text","text":"Start with A, B, C and a check on native node 02, which displays B. The next list is B, D. The keyed join keeps B's node 02 and moves it from the second slot to the first. The live reference check `firstNode === checkedNode` returns true. D gets new unchecked node 04; A and C have no matches."},{"type":"text","text":"An index join on the same example would instead show B on old node 01 and D on old checked node 02, removing node 03. Use a stable key when the state belongs to the item, not the slot."}]

#### Visualization

slide-type: diagram
techniques: custom:dom-tiles
composition: single
animation: staged-transition
devices: predict-reveal, direct-labels

#### Bibliography

- ref: d3-paper
  role: supporting
  claim: A data join can match existing elements to records by key rather than by index.
  locator: Section 3.2, Figure 6, page 4
  note: Page number in the PDF. The checked-tile prediction uses synthetic data.
- ref: d3-selection
  role: supporting
  claim: The modern keyed join preserves matching native nodes and orders the merged selection to match the new array.
  note: See src/selection/data.js and src/selection/join.js in v3.0.1. The runtime example uses modern `.join()`, not the form shown in the 2011 paper.

#### Rank

total: 79
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 2, memorability 1
fingerprint: 61e058be48ae
rubric: 3
ranked: 2026-12-28
why: Live reference equality and movement answer the opener, but the held frame shows origin only as a label.
fix: Ghost trail: echo the opener with an oversized check stamp and a faint slot-2 outline behind the same tile's slot-1 landing. Title: Move the checked node with B.
