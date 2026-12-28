### Turn a value into an SVG mark. {#compose}

#### Notes

illustrative

#### Summary

An authored scale calculates a width from a synthetic value. The example applies the width to a native SVG rectangle, then styles the same node with CSS. D3 supplies tools, not a chart type or automatic visual choices.

#### Keywords

scale, geometry, native SVG, rectangle, DOM attribute, CSS class, D3 toolkit, representation transparency

#### Captions

- A join can decide which node gets a record. Does it also decide what shape to draw and how to draw it?
- No. We choose a rectangle and a scale. The scale turns our toy value into a width, but that calculation alone changes no element.
- Now we write the width to the rectangle. Do we need a new mark to style it?
- No. We add a class to the same rectangle. The browser fills it using our CSS; the width stays put.

#### Steps

- Apply the authored scale: 4 times 100 gives 400 SVG units. This calculation has not changed the native rectangle.
- Write the computed width to the native SVG rectangle. It now spans 400 SVG units and is still unfilled.
- Add the CSS class to that same rectangle. The browser fills it; the width stays 400 SVG units.

#### Reading

[
  {"type":"text","text":"Synthetic geometry example, not a paper chart or measurement: multiply the invented record value 4 by 100 to get 400 SVG units. The outlined rectangle starts as a placeholder. Computing 400 leaves it alone; setting the width attribute changes its geometry. Adding a class later changes the fill of that same node without changing its width attribute."},
  {"type":"code","language":"javascript","text":"const mark = select(rect).datum(record);\nconst width = record.units * 100;\nmark.attr(\"width\", width);\nmark.classed(\"compose-painted\", true);"},
  {"type":"text","text":"The example uses plain JavaScript for the scale and D3 Selection to apply the attribute and class. The browser applies the authored CSS rule. Modern D3 offers reusable tools, not a chart type; it does not decide the mapping or styling. Figures 4–5 pair an inspectable SVG chart with its specification; section 3.4 explains the paper's reusable modules. This diagram uses new data and geometry."}
]

#### Visualization

slide-type: diagram
techniques: flow-diagram, code-listing
composition: sequential
animation: staged-transition
devices: direct-labels

#### Bibliography

- ref: d3-paper
  role: supporting
  locator: figures 4–5, pages 3–4; section 3.4, page 5
  note: PDF pages 3–5. The figures connect scale, SVG and CSS; section 3.4 discusses reusable modules.
  display: footer
- ref: d3-project
  role: supporting
  locator: README.md, line 5
  note: The current project describes a low-level library built on web standards.
  display: footer

#### Rank

total: 79
scores: thesis 3, arc 2, focus 2, encoding 3, evidence 3, voice 3, memorability 1
fingerprint: 9851834a72bc
rubric: 3
ranked: 2026-12-28
why: Actual width and fill steps use the right geometry. The three boxes visually dilute the same-node result.
fix: Direct labels: center one stamped SVG rectangle, grow it against a ruler, then fill it without moving its edge. Title: Set the width, then style the same node.
