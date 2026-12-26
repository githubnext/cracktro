---
keywords: CracktroFlow, Sankey diagram, alluvial diagram, parallel sets, chord diagram, weighted ribbons, crossing minimization, flow redistribution, conservation
---

# Follow quantities with CracktroFlow

Use **Sankey** for splits and joins, **alluvial** for the same cohorts over
time, **parallel sets** for joint categorical frequencies and **chord** for
exchanges around a ring. For numeric profiles rather than counts, use
[parallel coordinates](multivariate.md). For a single sequence of totals,
aligned bars make small differences easier to compare.

Use `await CracktroViz.compute("flow", config)` in an async hook. The
[worker](../engine/viz-flow.d.ts) returns a JSON `CracktroViz.Scene`
without a DOM, clock or input mutation. Examples below are **synthetic**.

## Split a total and redistribute it

```js
const intake = {
  links: [
    { source: "Inbox", target: "Fixed", value: 65 },
    { source: "Inbox", target: "Open", value: 35 },
  ],
};
const split = await CracktroViz.compute("flow", intake);
```

`kind: "sankey"` is the default. Links go left to right. Nodes are inferred
in encounter order; supply `nodes: [{ id, label? }, ...]` to set the initial
order, rename nodes or include isolated ones. A supplied list must name
**every** endpoint. Longest paths set the columns, sinks align at the right
and bypasses reserve lanes through intervening columns. Cycles, including
self-links, require `chord`.

Here 30 items bypass review. Of the other 70, the number fixed goes from
35 to 55. Both states account for all 100 items.

```js
/** @satisfies {CracktroViz.Config<"flow">} */
const before = {
  conservation: "strict", iterations: 0,
  links: [
    { source: "Inbox", target: "Review", value: 70 },
    { source: "Inbox", target: "Fixed", value: 30 },
    { source: "Review", target: "Fixed", value: 35 },
    { source: "Review", target: "Open", value: 35 },
  ],
};
const after = {
  ...before,
  links: before.links.map((link, i) => ({ ...link, value: [70, 30, 55, 15][i] })),
};
const a = await CracktroViz.compute("flow", before);
const b = await CracktroViz.compute("flow", after);
const midway = CracktroViz.interpolate(a, b, 0.5);
```

For a slide, pass `engine: "flow", states: [before, after]` to the
[shared visualization adapter](../visualization-engines.md). Each ribbon
has 64 points and a stable ID, even at zero. Keep IDs, dimensions, totals
and order fixed for redistribution. `iterations: 0` prevents reordering.
Bypasses use the same sampled bends as adjacent ribbons. Chords move
around the ring; switching diagram kinds fades incompatible ribbons
instead of folding them through one another.
Each layout fits its own scale; the middle frame is a visual transition,
not a new measurement. Do not tween unknown observations.

## Preserve cohorts across stages

```js
/** @type {CracktroViz.Config<"flow">} */
const work = {
  kind: "alluvial",
  stages: ["Queue", "Team", "Result"],
  paths: [
    { categories: ["New", "Code", "Fixed"], value: 34 },
    { categories: ["New", "Docs", "Open"],  value: 19 },
    { categories: ["Old", "Code", "Open"],  value: 17 },
    { categories: ["Old", "Docs", "Fixed"], value: 30 },
  ],
};
const history = await CracktroViz.compute("flow", work);
const joint = await CracktroViz.compute("flow", { ...work, kind: "parallel-sets" });
```

Supply distinct stage names and one category per stage per path. A category
belongs to its stage. The bands retain the first category's color and the
same slot through a shared category; the two Code cohorts do not mix.
Alluvial bands curve between columns. Parallel sets use straight bands
between horizontal axes, read top to bottom. Axis order need not mean time
or causation. Separate pairwise totals cannot establish complete paths.
Never sum the same cohort again at every stage.

## Show reciprocal transfers

```js
const exchanges = await CracktroViz.compute("flow", {
  kind: "chord",
  links: [
    { source: "Code", target: "Docs", value: 8 },
    { source: "Docs", target: "Code", value: 3 },
    { source: "Docs", target: "Test", value: 5 },
    { source: "Test", target: "Code", value: 5 },
  ],
});
```

Read the pointed end as the target. The two directions are not netted.
Sector size is incoming **plus** outgoing: each transfer uses two equal
angular slots, even a loop. Do not read the ring as a pie of unique items.
Compare widths at ports, not area or apparent thickness on bends.

## Accounting and results

- Use finite nonnegative `value` in one unit. Zero stays in the data with
  zero width. Identical unkeyed endpoint pairs or complete category tuples
  sum; supply distinct `id` strings to keep parallel records separate.
- `null` weights or `null` path categories throw. `missing: "omit"` drops the
  **entire** affected row, increments `omitted` and qualifies `summary`.
  Remaining balances cover only observed data. Use an explicit `"Unknown"`
  category for a known amount with unknown classification. Malformed rows,
  absent values, duplicate IDs (even on omitted rows), unknown endpoints
  and overflow throw.
- `nodes` gives `incoming`, `outgoing`, `net` (incoming minus outgoing),
  `status` and zero-based `stage`. Sources, sinks and isolated nodes are
  structural boundaries. `conservation: "report"` (default) lists internal
  node IDs in `imbalances` when totals differ by more than one billionth
  of the larger total. `"strict"` rejects these differences and missing
  rows. A linear node spans the larger total; no link is invented to
  explain slack. Add a named loss or external source if measured.
- `ribbons` gives each polygon `id`, endpoints, `value`, `sourceStart`,
  `targetStart` and `span`. Like node `start` and `span`, these are vertical
  viewBox units for columns, horizontal units for parallel sets or clockwise
  radians from positive x for chords. `CracktroViz.select(scene, { group })`
  follows a source for links or one complete cohort for paths.

## Limits and access

`width` and `height` default to 640 by 400. Use 2-16 stages for paths,
at most 16 columns for Sankey, 256 real nodes, 1,024 input rows and 1,024
ribbons after aggregation and splitting paths by stage. Names and IDs are
nonempty strings up to 128 UTF-16 code units.

`iterations` (0-16, default 6) tries weighted neighbor ordering, alternating
directions on layers. It keeps the best count of interleaved positive
ribbon ends in `crossings.before` and `crossings.after`, not necessarily a
global minimum. With the stage cap, each pass costs `O(n log n)` time
and `O(n)` space for `n` nodes and route legs including bypass lanes.

Use far fewer categories on a slide. Short labels fit best; crowded labels
may be omitted and colors repeat. Every mark has a semantic label. State
the units, period, coverage and takeaway in text, and provide a reading
table with source, destination or full path, value and missing counts.
Show settled states for reduced motion and print. See [data stories](../data-stories.md).

## Primary references

- Institution of Civil Engineers (1898), *The Thermal Efficiency of Steam-Engines*, vol. 134, plate 5 (Sankey's energy balances).
- Sugiyama, Tagawa and Toda (1981), [Methods for Visual Understanding of Hierarchical System Structures](https://doi.org/10.1109/TSMC.1981.4308636).
- Bendix, Kosara and Hauser (2005), [Parallel Sets: Visual Analysis of Categorical Data](https://doi.org/10.1109/INFVIS.2005.1532139).
- Krzywinski et al. (2009), [Circos: An information aesthetic for comparative genomics](https://doi.org/10.1101/gr.092759.109).
- Rosvall and Bergstrom (2010), [Mapping Change in Large Networks](https://arxiv.org/abs/0812.1242).
