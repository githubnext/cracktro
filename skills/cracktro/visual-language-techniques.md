---
keywords: visualization techniques, encoding, chart types, spatial techniques, custom marks, phase portrait, bifurcation diagram, recurrence plot
---

# Visualization techniques

See [visualization pattern language](visual-language.md) for layers and evidence tags.

## 3. Techniques

List encoding families in `techniques`, primary first. Ignore colour, skin
and ornament changes. For bespoke marks use `custom:<kebab-name>`
(e.g. `custom:sequencer-grid`) and name a §1 intent.

### Dynamical systems

Choose the question before the marks [A]. Compare the simplest time plot
with a [phase recipe](dynamics/recipes.md). Use `line-chart` for change
over time; use `connected-scatter` for two ordered observations. A state
projection may hide variables: crossing paths need not share a state.

| Technique | Show | Limit |
|---|---|---|
| `phase-line`, `phase-portrait` | Direction on a state axis or trajectories in state space | Label axes, units, start and direction. A trace shows only visited states. |
| `vector-field`, `nullclines` | Model rates across states; where each component vanishes | Name the time slice or fixed parameters. One zero component is not an equilibrium. |
| `basin-map` | Outcome by initial condition | Show grid, stopping rule, horizon and unresolved cells. |
| `potential-landscape` | A supplied scalar potential and its wells | Establish the relation to the law; don't turn an arbitrary orbit into downhill motion. |
| `bifurcation-diagram`, `hysteresis-loop` | Parameter scan; matched forward and reverse sweeps | Show sampling, transient and sweep rate. A sampled change isn't a certified bifurcation. |
| `cobweb-plot`, `return-map` | Steps of a scalar map; successive returns | Distinguish a known update rule from sampled pairs. |
| `poincare-section` | Crossings of a chosen section | State orientation and how crossings were located. |
| `recurrence-plot`, `delay-embedding` | Nearby sampled states; a signal against delayed copies | Report metric, threshold or lag and missing samples. Neither proves chaos. |
| `power-spectrum`, `autocorrelation` | Power by frequency or similarity by lag | State sampling interval, window and normalization; check aliasing. |

These are [charts](story-rank.md#deck-liveness), not automatic simulation
credit. Pair a spatial reading with the appropriate `3d:` scene below only
if depth explains something that the flat comparison loses.

### Spatial techniques

For hidden facts, interiors, assemblies, experiential scale, meaningful paths,
spatial populations, surfaces, environments or viewpoint beats, compare a
[Cracktro3D recipe and example](cracktro3d-recipes.md) with the flat alternatives.
Try [a moving record](cracktro3d/examples/deck/replicas.js) for a route or
[a growing queue](cracktro3d/examples/deck/backlog.js) for occupancy. Choose by what
the audience can explain, not novelty. Record [spatial](cracktro3d-storytelling.md#record-the-decision)
even for a rejection. Keep exact ranks, lookup, dense comparisons, ordinary charts,
code, tables and long prose in 2D. Never encode a rate as a perspective volume.

[Voxel volume](voxels.md): classify relationship, not cube count.
Ordered layers → `3d:progressive-construction`; internal cut → `3d:section-reveal`;
bounded population changing by adjacency → `3d:semantic-propagation`.

### Hybrid transitions

Native endpoint → [identity bridge](art-direction.md). Bind source and target
to one spatial ID or list aggregate members explicitly.

If the audience must follow the **same mark** from a flat view through a
spatial explanation to a new flat reading, [pick a verb](cracktro3d-recipes.md#hybrid-transitions).
For example, extrude a footprint, then project its profile. Record the `hybrid:`
transition alongside the `3d:` scene. Preserve keys, not screen positions, and
separate camera moves from encoding changes on the existing animation graph.

### Core techniques

Each card: data · objective · strengths · limits · examples · evidence.

**Slope chart** (`slope-chart`). Few items at exactly two points (before/after, two groups) · who rose, who
fell, by how much · position on two aligned axes, slope shows direction, labels at both ends · ~12 lines before
crossings tangle; hides intermediate points; steepness depends on axis gap · "Before / after slope" recipe
(`data-stories.md` §8), model cost before/after routing · no direct study [H]; rests on position encoding [E,
Cleveland & McGill 1984].

**Beeswarm** (`beeswarm`; `strip-plot` is its unjittered sibling). One measure for tens to a few hundred items,
optionally grouped · every item, spread shape, outliers · position on one scale, pointable dots, median and
percentile reference lines · packing moves points off-axis (spread, not exact values); thousands need a
histogram · PR merge times per workflow (`#how-prs-land` uses binned bars for the same intent) · show the data,
not a bar of means (`data-stories.md` §2) [E].

**Unit chart** (`unit-chart`). Counts up to a few hundred where each unit means something (run, PR, finding) ·
make a count felt; countable part-to-whole; "one in N" · data-bearing pictographs had no user cost and some
benefit (Haroz et al. 2015) [E]; frequency formats help lower-numeracy audiences (Franconeri et al. 2021) [E] ·
imprecise for close totals; large N needs labelled aggregation (one icon = 10 runs) · `#continuous-red-teaming`,
"17 of 20 runs under budget". Combine with `pictograms` (§5) only when the icon is the unit.

**Small multiples** (`small-multiples`). One chart over several groups, periods or conditions on a shared scale ·
precise comparison of states · [E] more accurate than animation for analysis (Robertson et al. 2008);
juxtaposition keeps every state visible (Gleicher et al. 2011) [H] · about 3–12 panels on a 1920×1080 stage;
identical scales and order; the eye must travel · "Small multiples of runs" recipe, one panel per engine. Pair
with a `highlight` on the panel that differs.

**Heatmap** (`heatmap`, `calendar-heatmap`). A value on a 2-D grid (weekday × hour, workflow × day) · where
activity concentrates; periodic patterns · dense overview; calendar layout matches convention (van Wijk & van
Selow 1999) · colour is the least accurate channel [H, Cleveland & McGill 1984]; needs a sequential ramp and
legend, never a rainbow (`data-stories.md` §6); exact values need labels · `#week-of-daily-runs` (heat map with
playhead).

**Sankey** (`sankey`). Quantities moving between categories or stages with branches · where volume goes and
what is lost · link widths show volume and splits at once · curved widths are hard to compare; more than ~3
stages or ~8 nodes per stage tangles; cycles do not draw; prefer `funnel` (sorted bars) for one linear path
(`data-stories.md` §2) · issues → triage outcomes → PRs.

**Waterfall** (`waterfall`). Start value, signed contributions, end value · how a total is built or eroded;
which step matters most · floating bars on a common scale · order changes the reading; more than ~10 steps
blurs; negatives need a non-colour cue (sign, pattern) · token cost by stage, time saved per guardrail.

**Treemap** (`treemap`). Hierarchy of positive sizes (repo → folder → file) · what dominates, two levels at most ·
compact nesting · area is weak for precise comparison [H, Cleveland & McGill 1984]; thin rectangles vanish;
labels need space. Use a sorted bar chart when exact sizes matter (FT: for component sizes consider a magnitude
chart [H]).

**Network graph** (`network-graph`). Nodes and links (dependencies, calls, requests, ownership), a few dozen to
tens of thousands of nodes · who connects to whom, hubs, clusters, bridges · overall shape reads at a glance;
steps zoom into one neighborhood · positions are computed, so distance and area encode nothing; an overview
with no story steps is a hairball · starter `#feature-graph` (gh-aw's 1,937 Go files: overview → pageRank hubs →
most-called file → a call path from main to the compiler) · no direct study [H].
- [A] Draw it with `engine/graph.js` (worker layout, WebGL for thousands of nodes and edges, edge bundling,
  `focus` captions; `graph.md`), not hand-placed SVG.
- Below ~40 nodes, lay out a static diagram instead (`diagram-layout.md`). For composed artwork keep its
  positions and route only connectors at design time; bundle paths sharing a channel and compare with plain
  splines.
- Flow volume → `sankey`; strict nesting → `tree-diagram` or `treemap`.

**Timeline** (`timeline`). Dated events, durations, milestones · sequence, gaps, the moment things changed ·
familiar time axis; events can carry cards · dense periods overlap; uneven spacing reads as a rate; label the
time scale · `#first-commit-to-ga`, `#continuous-web-accessibility` (event timeline with drill-in).

**Data comic** (`data-comic`). A few numbers inside a process or argument that needs explanation · cause,
sequence, or Q&A around data · six content-relation families and nine panel layouts (Bach et al. 2018) [H];
workshop participants rated the patterns usable (7.8/10) [E, small informal study]; "a panel corresponds to a
single frame or short scene" in presentations · more panels than a slide holds; reading order needs flow marks.
[A] Panels are presenter steps or a `panels` composition: open with a question, introduce the encoding (legend
or build-up panel) before the chart, end with a summary statement.

**Bespoke animated visualization** (`custom:<name>`). Any data whose mechanism (schedule, queue, sandbox, review
loop) can be drawn as marks that behave like it · memorability and mechanism at once · [E] unusual chart types and
recognizable objects scored higher for at-a-glance memorability (Borkin et al. 2013); data-tied embellishment can
aid memory, unrelated ornament distracts (Franconeri et al. 2021, mixed) · memorable ≠ understood (Borkin
measured recognition); unfamiliar encodings must be taught; highest build and performance cost (`perf.md`) ·
`#fuzzy-schedules` (hypothetical → measured morph), `#turn-workflow-to-value` (lockstep dashboard). [A] Every
bespoke mark still maps one data value to one visual property, has a legend or build-up step, and lands on a
readable static end state.

### Other techniques

For these computed techniques use the [engine catalog](visualization-engines.md)
and linked recipes [A]. Record the visible encoding, not the implementation name.

| Ids | Question | Watch out |
|---|---|---|
| `violin`, `ridgeline`, `ecdf`, `uncertainty-band`, `cross-correlation`, `warping-alignment` | How much spread, tail risk or temporal shift/warping? | State smoothing, interval meaning and shift (`sbd`) vs local warping (`dtw`). |
| `dependency-matrix`, `dendrogram` | Which components are coupled? | Reordering reveals, not creates, structure. |
| `contours`, `vector-field`, `streamlines`, `height-field` | Where does a field change? | Interpolated crossings and steady paths are not observations. |
| `phase-portrait`, `basin-map`, `bifurcation-diagram` | Which states persist? | A finite run is not proof of convergence. See [dynamical systems](#dynamical-systems). |
| `alluvial`, `parallel-sets`, `chord` | Where do cohorts go? | Keep denominators and missing links explicit. |
| `icicle`, `sunburst`, `circle-packing`, `radial-tree` | Where does a branch sit? | Radius, area and count differ. |
| `parallel-coordinates`, `scatterplot-matrix`, `star-glyphs`, `conditional-table` | Which profiles differ, or how does a joint table factorize? | Order and normalization change perceived similarity; statistical dependency is not causality. |
| `upset`, `membership-matrix`, `intersection-lattice`, `euler`, `venn` | Who belongs to both? | Separate exclusive groups from inclusive totals and non-disjoint set covers. |
| `function-plot`, `parametric-curve`, `implicit-curve`, `geometric-construction` | How does a transformation act? | Disclose sampling and singularities. |
| `pareto-frontier`, `response-surface`, `feasible-region`, `tornado`, `spatial-search-tree`, `barycentric-simplex`, `belief-tree` | What survives a trade-off, spatial search, or belief update? | Keep hidden state, observation, belief, value bounds and policy distinct; strict bounds prune. |

| Id | Best for | Watch out |
|---|---|---|
| `bar-chart` | magnitude, ranking (sorted, from zero) | the default: choose it, do not fall into it |
| `dot-plot` | precise comparison and ranking with long labels | needs a visible axis or labels |
| `dumbbell` | two values per item, gap as the message | more than ~15 rows |
| `bump-chart` | rank changes over several periods | hides magnitudes |
| `histogram` | distribution of many values | bin choice shapes the story; label log bins |
| `strip-plot` | every value on one axis | overplotting past ~100 points |
| `box-plot` | comparing spreads across groups | hides shape and n; lay audiences misread it |
| `quantile-dotplot` | probability of outcomes, ~20 dots (Kay et al. 2016) | needs a sentence on what a dot is |
| `hops` | uncertainty as a loop of outcomes (Hullman et al. 2015) | requires animation; pair with a static summary |
| `interval-plot` | estimates with ranges | lay viewers misread error bars |
| `scatter-plot` | relationship between two measures | causal reading; overplotting |
| `connected-scatter` | two measures evolving over time | hard to read without annotation |
| `line-chart` | trend over continuous time | more than ~5 series; accent one, grey the rest |
| `area-chart` | cumulative volume over time | stacked areas hide individual series |
| `sparkline` | trend shape inline with text | minimum useful height (Heer et al. 2009) |
| `stacked-bar` | part-to-whole across a few groups | only the first segment shares a baseline |
| `pie-chart` | one share of a whole, at most 3 slices | angle is less accurate than position [E] |
| `funnel` | linear stage conversion | implies a single path |
| `flow-diagram` | process structure, with data on edges | becomes a box diagram without data |
| `swimlane` | hand-offs between actors over time | many lanes shrink |
| `tree-diagram` | explicit hierarchy | breadth runs out of stage |
| `map` | location matters to the message | size of regions biases attention |
| `big-number` | one value the audience must remember | needs a comparator (§5 perspective) |
| `table` | lookup of exact values, few rows | reading, not seeing |
| `code-listing` | config as evidence beside data | not a visualization of quantities |
| `illustration` | non-quantitative depiction | never encodes numbers |
