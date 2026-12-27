---
keywords: CracktroHierarchy, squarified treemap, icicle, sunburst, circle packing, radial tree, hierarchical partitioning, incremental layout, drill-down, roll-up
---

# Show parts of a tree with CracktroHierarchy

Use `await CracktroViz.compute("hierarchy", config)` for a weighted breakdown or a tree of
relationships. It returns [typed](../engine/viz-hierarchy.d.ts), portable
`CracktroViz.Scene` data without mutating the tree. For the independent
canvas viewer with search, pan and zoom, use [CracktroTreemap](../treemap.md).

The [worker](../visualization-engines.md) needs no DOM, clock or third-party library.

## Start with a treemap

These **synthetic** times are seconds in sequential build stages. Tests take
60 of the 100 seconds; the two test leaves already account for all 60.

```js
const root = { id: "build", label: "Build", children: [
  { id: "tests", label: "Tests", children: [
    { id: "unit", label: "Unit", value: 36 },
    { id: "ui", label: "UI", value: 24 },
  ] },
  { id: "compile", label: "Compile", value: 28 },
  { id: "package", label: "Package", value: 12 },
] };
const overview = await CracktroViz.compute("hierarchy", { root });
```

Give each node a stable, globally unique nonempty string `id`. `label`
defaults to the ID. A node with omitted or empty `children` is a leaf.
`value` must be finite and nonnegative; leaves default to 1. A branch reports
the sum of its leaves, **not** its own `value` plus that sum. Model an
unallocated remainder as a separate leaf. Do not sum overlapping times,
percentages with different bases or shared children.

## Choose the encoding

| `view` | What to compare |
|---|---|
| `treemap` (default) | Rectangle area. Squarification grows rows on the shorter side while the worst aspect ratio improves or stays equal. Outlines show branches. |
| `icicle` | Width. Each depth has its own horizontal band. Children divide their parent's span; a shallow leaf leaves later bands empty. |
| `sunburst` | Angle clockwise from the top. Depth sets the ring, not weight. The same angle covers more area farther out. Sectors are polygon approximations. |
| `pack` | **Leaf** area, not radius. Circles nest inside enclosing disks. Branch areas include packing space and are not quantitative. |
| `radial` | Parent-child links and depth from the center. Each leaf gets equal angular space, including zero weights. Dot sizes, edge lengths and angular gaps are not measurements. |

```js
const bars = await CracktroViz.compute("hierarchy", { root, view: "icicle" });
const circles = await CracktroViz.compute("hierarchy", { root, view: "pack" });
const links = await CracktroViz.compute("hierarchy", { root, view: "radial" });
const { nodes } = await CracktroViz.transform("hierarchy", "partition", [{ root }]);
const tests = nodes.find(n => n.id === "tests"); // start: 0, end: 0.6, value: 60
```

`partition({ root, focus?, previous? })` returns the focus ID, the `path` of
IDs from the root to that focus, and its subtree's `nodes` in preorder.
Each node retains its original `parent` ID (or `null`), label and total
`value`. `depth` starts at zero at the focus. `start` and `end` bound its
share of the focused total on a 0–1 scale. Every layout includes this data;
only `radial` uses leaf counts for the spans. Match `node.markId` to
`mark.id` for geometry. The node shape's `group` is its parent ID, or its
own ID at the original root.

Zero weights remain in `nodes` but occupy no space in weighted views.
An all-zero weighted view has no marks. Zero is not a missing observation.
Shares below floating-point resolution can disappear; focus the branch
or show a table. Use bars rather than areas for fine comparisons.

## Update, drill down and roll up

```js
/** @type {CracktroViz.Config<"hierarchy">} */
const all = { root, view: "sunburst", summary: "Tests use 60 of 100 build seconds." };
const whole = await CracktroViz.compute("hierarchy", all);
const detail = { ...all, focus: "tests", previous: whole.nodes,
  summary: "Unit tests use 36 of the 60 test seconds." };
const branch = await CracktroViz.compute("hierarchy", detail);
const descending = CracktroViz.interpolate(whole, branch, 0.4);
const ascending = CracktroViz.interpolate(branch, whole, 0.4);
```

For a stepped slide, pass `states: [all, detail, all]` to
`CracktroViz.story("hierarchy", { el, host, states })` using the
[shared controls](../visualization-engines.md). For manual navigation, use
`branch.path.at(-2)` as the parent focus. Keep the original `root`; change
only `focus`. Reuse the saved overview for an exact return. The shared
interpolator matches IDs and fades entering or leaving marks. Sunbursts
and radial trees interpolate unwrapped angles and radii. A treemap focus
without `previous` reuses the full tree's strips so siblings stay tiled.
Sample the two
settled scenes, not a new layout per frame. In-between shapes show motion,
not new observations; use the destination immediately for reduced motion.

Fresh siblings sort by decreasing total and then by ID. For changing data,
pass `previous: overview.nodes` with the revised `root`. Surviving siblings
keep their order; new or reparented nodes follow. Treemaps reuse rows and
orientations, and packs reuse placement angles while recomputing clearance.
This trades compactness for continuity. Omit `previous` for a fresh fit
after a large resize or a major weight change. There is no hidden cache.

## Limits and access

- The full tree, including hidden branches, is validated: at most 2,048
  nodes and depth 64, root at zero. Duplicate IDs, cycles, malformed
  children, unknown focus IDs and nonfinite totals or coordinates throw.
  `width` and `height` are positive finite viewBox units (default 640 by 400).
- For `n` nodes, preparation takes `O(n log n)` time including sorting.
  Projection and storage are linear. Packing tries up to 12 directions
  against earlier siblings, then recenters and encloses each group. It
  takes `O(n²)` time in the worst case and does not minimize the enclosure.
  Sunburst sectors use 98 vertices each. Keep slide examples small.
- Set `summary` to the takeaway with units and denominator at each focus.
  Marks have semantic labels. Text is fitted conservatively in tiles,
  bands, sectors and leaf disks; radial trees use dots and links. Supply a
  visible key and a reading list with paths and values, including zeroes.
  Colors repeat and can change with focus. Provide keyboard-operable branch
  and Up controls, not just pointer targets. See [data stories](../data-stories.md).

## Primary references

- Bruls, Huizing and van Wijk, [Squarified Treemaps](https://doi.org/10.1007/978-3-7091-6783-0_4) (2000).
- Kruskal and Landwehr, [Icicle Plots](https://doi.org/10.1080/00031305.1983.10482733) (1983).
- Stasko and Zhang, [Focus+Context Display and Navigation Techniques for Enhancing Radial, Space-Filling Hierarchy Visualizations](https://faculty.cc.gatech.edu/~john.stasko/papers/infovis00.pdf) (2000).
- Wang et al., [Visualization of Large Hierarchical Data by Circle Packing](https://doi.org/10.1145/1124772.1124851) (2006), for the encoding, not the placement heuristic.
- Yee et al., [Animated Exploration of Dynamic Graphs with Radial Layout](https://doi.org/10.1109/INFVIS.2001.963279) (2001).
