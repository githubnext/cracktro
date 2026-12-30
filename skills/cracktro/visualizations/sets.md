---
keywords: CracktroSets, set intersections, UpSet plot, membership matrix, intersection lattice, Euler diagram, Venn diagram, area proportional, exact and inclusive counts, set deviation
---

# Compare overlapping sets with CracktroSets

Use UpSet for **how many**, a membership matrix for **which members**, and a
lattice for **which requirements imply others**. For a few groups, circles
can show containment and overlap. For a table of numeric values rather than
membership, use [CracktroMatrix](matrix.md).

Use `await CracktroViz.compute("sets", config)` in an async hook. The
[typed API](../engine/viz-sets.d.ts) returns a JSON `CracktroViz.Scene` and
data, not DOM nodes. Use `"sets"` with the [shared worker and slide
controls](../visualization-engines.md).

## Count each member once

These synthetic file IDs describe five files touched by three teams.

```js
const sets = [
  { id: "A", label: "Code", members: ["a", "b", "c", "d"] },
  { id: "B", label: "Docs", members: ["c", "d", "e"] },
  { id: "C", label: "Tests", members: ["d"] }
];
const config = { sets };
const bars = await CracktroViz.compute("sets", config);
const shared = await CracktroViz.transform("sets", "intersection", [sets.slice(0, 2)]); // ["c", "d"]
const groups = await CracktroViz.transform("sets", "intersections", [sets]);
```

`intersection(sets)` returns members common to **every supplied set**.
`intersections(sets)` partitions the union by **exact** membership. Its
`["A", "B"]` group contains only `"c"`; `"d"` is in `["A", "B", "C"]`.
Every layout returns an `intersections` array of nonempty groups (`id`,
sorted set IDs `sets`, `degree`, `count`, `members`, plus `expected` and
`deviation` below), the deduplicated `sets` sizes and `total` distinct
members. Set sizes can sum to more than `total`. Only UpSet filters this
array (see [Disclose](#query-group-and-disclose)); other views list all of it.

Give each set a unique string `id`, an optional `label` (default ID) and
an array of member IDs. A member is a string or safe integer: `1` and `"1"`
are different. Repeating a member in one set has no effect. Absence means
**not a member**, not unknown. Members outside every set are not counted.

## Change the question

```js
const files = await CracktroViz.compute("sets", { sets, view: "matrix" });
const implications = await CracktroViz.compute("sets", { sets, view: "lattice" });
const allRegions = await CracktroViz.compute("sets", { sets, view: "venn" });
const scaled = await CracktroViz.compute("sets", {
  sets, view: "euler", areaProportional: true,
  summary: "Of five files, Code and Docs share two. Only one of those also has Tests."
});
```

- **`upset`** (default): each column is one exact group. Large dots show
  membership; the line joins the first and last active rows, not every
  row in between. Vertical bars start at zero, largest first, then fewer
  sets and stable ID. Horizontal bars compare whole set sizes on a separate
  scale. `CracktroViz.select(bars, groups[0].id)` selects a whole column.
- **`matrix`**: each column is a distinct member. `columns` lists numbers
  first, then strings in code-unit order. Both grids return a boolean
  `membership[row][column]` table in input set order. Index columns by
  `columns` for a matrix or `intersections` for UpSet.
- **`lattice`**: each node counts an **inclusive** intersection. The top
  represents the union; the bottom requires every set. Equal intersections
  collapse to one node labeled with all sets containing it. Here Tests and
  the three-way intersection are the same node. `edges` link node IDs
  from broader to narrower, omitting transitive shortcuts. Rows show
  longest cover depth; links skipping rows use empty lanes. Crossings
  are not nodes; do not sum these counts.
- **`venn`** shows all combinations inside the circles, including zeros.
  **`euler`** shows only occupied regions; identical sets share a disk and
  empty sets have none. Read the letter key above the circles: `AB` means
  A and B only. `circles` gives centers and radii; `zones` gives an interior
  point and exact count per combination, combining any disconnected parts.
  Captions use the clearest sampled location along the arcs or at the
  average of the containing centers. Small regions can still need a table.

## Choose semantics, order and deviation

```js
const inclusive = await CracktroViz.transform("sets", "intersections",
  [sets, { mode: "inclusive", universe: 50, sort: "deviation" }]);
```

- **`mode: "exact"`** (default) counts members in exactly the marked sets: a
  partition of the union with ID `V.id("exact", ...sets)`. **`"inclusive"`**
  counts members in at least those sets, so rows overlap. It lists the
  lattice nodes (distinct closures), with the same ID `V.id("inclusive", ...sets)`
  as the lattice node and the same counts. Inclusive mode allows 4,096 closures
  and 250,000 listed memberships; larger inputs throw.
- **`expected`, `deviation`** follow Lex et al. (2014, Fig. 7) under independent
  set memberships over `N = universe ?? total` (`universe` is an integer, at
  least `total`: use it to include members that are in no set). Exact:
  `p = ∏ᵢ∈S |Sᵢ|/N · ∏ⱼ∉S (1 − |Sⱼ|/N)`; inclusive drops the second product.
  `expected = N·p` and `deviation = count/N − p`; positive means more members
  than independence predicts. With `N = 0` both are 0. These measure
  association, not significance.
- **`sort`**: `"count"` (default; count, then fewer sets, then ID), `"degree"`
  (fewer sets first), `"deviation"` (most over-represented first), `"sets"`
  (lexicographic by set IDs) or `"attribute"`. Ties always end on the ID, so
  the order never depends on input order.
- **`attributes`** maps `String(member)` to a finite number (so members `1` and
  `"1"` share a value). Each intersection with at least one attributed member
  gets `attributeSummary` (`count`, `mean`, `median`, `q1`, `q3`, `min`, `max`;
  quartiles interpolate linearly). `"attribute"` sorts by mean, highest first,
  then count; regions without attributed members come last. A mean of 0 is a
  value, not missing. Use it to draw [linked distributions](plot.md) beside
  the columns.

## Query, group and disclose

```js
const focus = { must: ["A"], not: ["C"] };           // in Code, not in Tests
const hits = await CracktroViz.transform("sets", "query", [sets, focus]);
const view = await CracktroViz.compute("sets", {
  sets, query: focus, groupBy: "degree", sort: "degree", minCount: 1, limit: 20
});
const byDegree = await CracktroViz.transform("sets", "aggregate", [sets, { by: "degree" }]);
```

- **`query`** is `{ must, may, not }` (every `must`, no `not`; `may` is
  unconstrained, as in Lex et al., Fig. 9), an array of such clauses
  combined by OR, or `{ members: [...] }`. Unknown set IDs throw; members in
  no set are ignored. `query(sets, spec)` returns `members`, `count` and the
  exact `intersections` containing a match (`matched`, `members`).
  `layout` adds `queried`, each intersection's `queryCount`, and in UpSet an
  amber `V.id("query", id)` bar from the baseline up to `queryCount/count`
  of its column. In a matrix the queried member columns turn amber.
- **`aggregate(sets, { by, mode, universe })`** groups by `"degree"`
  (`disjoint: true`: each intersection is in one group, and in exact mode the
  group counts partition the union) or `"set"` (`disjoint: false`: an
  intersection appears under each of its sets, so group counts overlap).
  Group `count` is distinct members. UpSet `groupBy` orders columns by group and
  shades a labeled band per group; a column under several set groups is drawn
  once, in the first group by ID, and the summary says groups overlap.
- **Disclose** a wide UpSet with `minCount`, `minDegree`, `maxDegree` and
  `limit` (applied in that order after sorting). `total` and set sizes
  still describe all input; `omitted: { intersections, members }` counts
  hidden columns and members in none of the shown ones. A "+n hidden" note
  and a "Showing x of y" summary sentence mean the chart is **not the
  whole union**. Without filters, more than 128 columns still throws.

**Coordinated views.** Keep one config and change `view`, `sort` or filters:
`V.id("set", id)` labels, `V.id("exact", ...sets)` counts and `V.id("inclusive",
...sets)` lattice nodes persist, so a selection or transition follows a
region while columns reorder. Select a matrix member, then highlight its
region: `const [hit] = (await CracktroViz.transform("sets", "query", [sets,
{ members: ["d"] }])).intersections; CracktroViz.select(upset, hit.id)`.
`CracktroViz.select(upset, id)` takes a column's bar, count, overlay and dots. Filters and groups apply to UpSet only;
matrix, lattice and circle views show every intersection.

## When circles cannot tell the truth

By default circles are **not to scale**. `areaProportional: true` requires
areas proportional to counts. Radii scale with square roots of set sizes.
Partial overlaps fix center distances by bisection on the lens area.
Containment and separation allow ranges. Even if three distances make a
triangle, the resulting triple overlap may be wrong. The engine splits
circle boundaries at crossings and integrates arcs to check every region
(absolute tolerance `0.000001` member for scaled areas).

**Check the returned `view`.** If circles cannot be drawn, the engine
returns `view: "upset"` with a visible explanation, a summary prefix and
`fallback: { requested, code, message }`. It never quietly substitutes an
approximate area or an invented overlap.

| `fallback.code` | Example |
|---|---|
| `limit` | More than three sets. Four circles cannot divide the plane into all 16 Venn regions. Some larger Euler arrangements are possible but out of scope. |
| `topology` | A is exactly the union of two nonempty disjoint sets B and C. Two disjoint disks cannot tile a disk. |
| `area` | Two disjoint one-member sets inside a three-member set fit schematically but not at scale. A proportional Venn also cannot allocate positive space to a zero region. |

## Limits and access

- Use 1-24 sets, at most 50,000 input memberships before deduplication,
  nonblank strings of at most 128 characters for IDs and labels, and positive
  finite `width` and `height` (defaults 640 by 400). Invalid data and budget
  overruns throw. UpSet (including fallback) and matrix allow 128 columns.
- Membership indexing is linear in entries before sorting members and
  groups. Grids draw one dot per row and column pair. A lattice allows at
  most eight sets: for `s` sets it checks `2^s` subsets against the observed
  groups and tests single-set extensions for covers.
- These are not legibility targets. Use short labels and prefer UpSet for
  small lenses. Supply the finding in `summary` and a reading table from
  `intersections` or `nodes`. Keep IDs stable when reordering or changing
  views. Intermediate frames show correspondence, not measured overlaps.
  Euler and Venn zones are always exact regions, whatever `mode` says.
  Use settled states for reduced motion and print. See [data stories](../data-stories.md).

## Primary references

- Lex et al. (2014), [UpSet: Visualization of Intersecting Sets](https://doi.org/10.1109/TVCG.2014.2346248):
  exact and inclusive intersections, deviation (Fig. 7), set-algebraic queries (Fig. 9), grouping and aggregation.
- [visdesignlab/upset2](https://github.com/visdesignlab/upset2), the reference implementation. Differences
  here: a mean of 0 sorts as a value (not as missing), `by: "set"` groups are marked non-disjoint, and
  ordering is deterministic across input order.
- Wille (1982), [Restructuring Lattice Theory: An Approach Based on Hierarchies of Concepts](https://doi.org/10.1007/978-94-009-7798-3_15).
- Venn (1880), [On the Diagrammatic and Mechanical Representation of Propositions and Reasonings](https://doi.org/10.1080/14786448008626877).
- Rodgers et al. (2014), [Drawing Area-Proportional Euler Diagrams Representing Up to Three Sets](https://doi.org/10.1109/TVCG.2013.104).
