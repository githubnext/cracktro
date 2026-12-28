### Same count. One node leaves. {#replace}

#### Notes

illustrative

#### Summary

Changing A, B, C to C, A, D keeps three tiles but not the same three nodes. D3 matches C and A by ID, creates a new tile for D, and removes the checked B tile.

#### Keywords

D3, keyed join, update, enter, exit, membership, unique IDs, DOM identity

#### Captions

- The next list still has three items. Is that enough to keep the checked tile?
- No. Match the IDs first: C and A have old tiles. D does not, and there is nothing incoming for B.
- So what changes when we apply the join?
- C and A keep their tiles. D gets a new one, and B takes the check with it when its tile is removed. The count stays three.

#### Steps

- Match by ID before changing the visible list: C and A update, D enters, and B exits.
- Apply the join. C and A keep their nodes, D gets node 04, and checked node 02 is removed. The list still contains three tiles.

#### Reading

[{"type":"text","text":"Start with A, B, C and a check on B's native node, number 02. Plan the next list, C, A, D. The first Right press shows D3's actual partition without adding, removing, or moving any visible tiles. Update pairs C with node 03 and A with node 01. Enter has D and no old node. Exit has node 02 because no incoming record is B."},{"type":"text","text":"The next Right press commits the match with modern `.join()`. The same C and A nodes are placed first and second, a new unchecked node 04 shows D, and B's checked node is removed. Three old tiles and three new-list tiles tell you nothing about which elements survived."},{"type":"text","text":"Use unique stable IDs for this example. Figure 6 of the 2011 paper describes the enter, update, and exit partition; this demo uses the modern d3-selection v3.0.1 API to make and apply it."}]

#### Visualization

slide-type: diagram
techniques: custom:match-routes, custom:dom-tiles
composition: juxtaposed
animation: staged-transition
devices: predict-reveal, direct-labels

#### Bibliography

- ref: d3-paper
  role: supporting
  claim: Enter, update, and exit partition unmatched incoming data, matched elements, and unmatched existing elements.
  locator: Section 3.2, Figure 6, page 4
  note: Page number in the PDF. The three-letter replacement is a synthetic illustration.
- ref: d3-selection
  role: supporting
  claim: Modern data binding exposes the three selections; calling join applies the enter, update, and exit callbacks.
  note: See src/selection/data.js and src/selection/join.js in v3.0.1. This demo requires unique IDs. Its `.join()` call is not the 2011 syntax.

#### Rank

total: 79
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 1
fingerprint: 6e806e18a1d1
rubric: 3
ranked: 2026-12-28
why: Match, then apply is legible. The checked row exits offstage and its fate is mostly a line of text.
fix: Route diagram: send checked 02 to an exit tray before 04 enters. Title: The count stays three; checked B exits.
