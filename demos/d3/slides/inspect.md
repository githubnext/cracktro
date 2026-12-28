### Inspect the checked node. {#inspect}

#### Notes

illustrative

#### Summary

Before the sort, native element n2 owns the local check and has record B bound to it. Row 2 is only its current position; browser DevTools can inspect n2 and the CSS that paints it.

#### Keywords

native element, DOM, bound data, row index, local state, browser DevTools, CSS, D3

#### Captions

- Before we sort, look at the checked row. We can name it three ways: node n2, record B, or row two. Which one owns the check?
- The native list element does. It has a local check and carries record B. Row two just tells you where that element sits right now.
- If that row looks wrong, would you look for a hidden D3 drawing object?
- No. Inspect the actual list element and its CSS in your browser. Then ask separately which record is bound to it.

#### Steps

- Separate the three identities: n2 is the native list element that owns the check, B is its bound record, and row 2 is only its position.
- Inspect the CSS rule on the same n2 element: its class paints the background; neither the bound record nor the slot paints it.

#### Reading

[
  {"type":"text","text":"Before sorting this synthetic list, the checked mark is the actual HTML list element stamped n2 (node 02). Its locally stored check is not a field of B. B is the JavaScript record bound to the element. Row 2 is a one-based label for the current position, not an ID. This slide does not sort the list; it gives you three things to track separately when the next list changes."},
  {"type":"text","text":"In browser DevTools, inspect the n2 list element and its matching .inspect-checked CSS rule. The rule paints the background; it does not bind B, set the check or choose a slot. In JavaScript, D3 Selection can read the bound record with select(node).datum(). Figures 4–5 show how the authors used native document elements and standard browser tools. This pane and the list are original, not images or transcriptions of those figures."}
]

#### Visualization

slide-type: diagram
techniques: illustration, code-listing
composition: juxtaposed
animation: staged-transition
devices: direct-labels, highlight

#### Bibliography

- ref: d3-paper
  role: supporting
  locator: figures 4–5, pages 3–4
  note: PDF pages 3–4. Figure 4 shows native document and style inspection; Figure 5 gives the chart's specification.
  display: footer

#### Rank

total: 77.3
scores: thesis 2, arc 3, focus 3, encoding 2, evidence 2, voice 3, memorability 1
fingerprint: 3b59220c4dfe
rubric: 3
ranked: 2026-12-28
why: The mint n2 tile is focal and the steps build on it, but a familiar readout explains identity in text rather than visualizing the relationship.
fix: Cutaway: separate B and the slot guide from the node, keeping the check and its CSS physically attached. Title: The node owns the check.
