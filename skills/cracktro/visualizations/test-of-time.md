---
keywords: Test of Time, UpSet, k-Shape, RRT*, SARSOP, PrivBayes, algorithm storytelling, belief simplex, Bayesian network, temporal alignment
---

# Explain Test of Time algorithms

Use this guide to author slides about five award-winning algorithms, each with a
different structure: **UpSet** (set intersections), **k-Shape** (time-series
shape), **RRT\*** (sampling-based planning), **SARSOP** (POMDP beliefs) and
**PrivBayes** (probabilistic structure). It records what the research review
found, which Cracktro capabilities the techniques reuse, extend or defer, and a
card for each technique.

The review recorded each paper's PDF hash and read the reference repositories at
the commit shown; it did not run them. Every example here is
**synthetic** and illustrative: do not present a toy run as the paper's result, a
benchmark, a safe planner or a privacy guarantee.

## Research and provenance

| Technique | Paper and award | Reference code (read-only) |
|---|---|---|
| **UpSet** | Lex, Gehlenborg, Strobelt, Vuillemot and Pfister (2014), [UpSet: Visualization of Intersecting Sets](https://doi.org/10.1109/TVCG.2014.2346248), *IEEE TVCG* 20(12):1983–1992. 10 pp. SHA-256 `3826b7b5f6a12d270b67a1260755b5cd5e560f5d6a15c8c2a7b93db4ef88e551`. 2024 IEEE VIS InfoVis 10-Year Test of Time. | `visdesignlab/upset2` @ `abc432be740532b9b75e359b3948c5318640e98f`. Root BSD-3-Clause; `packages/core` and `packages/upset` MIT. |
| **k-Shape** | Paparrizos and Gravano (2015), [k-Shape: Efficient and Accurate Clustering of Time Series](https://doi.org/10.1145/2723372.2737793), *ACM SIGMOD*, pp. 1855–1870. 16 pp. SHA-256 `a10ae60a47746727effd4ca9d7fb1a54eebf7e0cf742ea1a83111f61aa7f8f56`. 2025 ACM SIGMOD Test of Time. | `thedatumorg/kshape-python` @ `bfe27fd3498afd837572807f4d2f9f078c592cd2`. MIT. |
| **RRT\*** | Karaman and Frazzoli (2010), [Incremental Sampling-based Algorithms for Optimal Motion Planning](https://doi.org/10.15607/RSS.2010.VI.034), *RSS VI*. 8 pp. SHA-256 `19333604f1066fe0ce6d548a84cd011e073694d4274defcdf58b3a31cc335e21`. 2022 RSS Test of Time. Journal expansion: [*IJRR* 2011](https://doi.org/10.1177/0278364911406761). | `rdesarz/rrtstar` @ `0e2737fbb7bb7e45789d606e6c6c2b7ce5824f65`. The README claims MIT but `LICENSE.md` is absent, so treat it as unlicensed. It cites a 2010 CDC kinodynamic paper and checks collisions by discrete sampling. `AtsushiSakai/PythonRobotics` @ `ef64608ceb0012f2a0b3d532fddc80243e807cfa`. MIT (`LICENSE`). |
| **SARSOP** | Kurniawati, Hsu and Lee (2008), [SARSOP: Efficient Point-Based POMDP Planning by Approximating Optimally Reachable Belief Spaces](https://doi.org/10.15607/RSS.2008.IV.009), *RSS IV*. 8 pp. SHA-256 `27cabe64430ea67c4b900723417be3dfe18a650e561158c0b5cb674c772421fe`. 2021 RSS Test of Time. | `AdaCompNUS/sarsop` @ `d9141104392fd0a7b35327fdf7d40ef4b71a13ca`. Mixed licenses: GPL v2 (APPL), Apache 2.0 (ZMDP-derived files), zlib (TinyXML). `Tiger.pomdpx` and `Tiger.log` record bound convergence. |
| **PrivBayes** | Zhang, Cormode, Procopiuc, Srivastava and Xiao (2014), [PrivBayes: Private Data Release via Bayesian Networks](https://doi.org/10.1145/2588555.2588573), *ACM SIGMOD*, pp. 1423–1434. 12 pp. SHA-256 `fbf67d7cafa8434c2d8b1846372afd5e1524c83ed5538a467de2749016dbb0f2`. 2024 ACM SIGMOD Test of Time. | `0hex7/Privbayes-Implementation` @ `af171364aedd74021dcadb40d89db51d234de090`. No LICENSE file: unlicensed. Inspection found `--epsilon` hardcoded to `1.0` at `privbayes.py:376` and an R-score substituted for the paper's `F` score. |

Treat the code as a source of questions, not code to copy. Where the license is
absent or copyleft, read it for behavior and cite it; do not paste its source.
Cite the **paper** for a claim and the **commit** for what a program does.

### What the papers show

| Technique | Central figures | Idea a slide should land |
|---|---|---|
| UpSet | Figs. 1, 4–11 | A matrix of exclusive intersections, sliced by cardinality or by deviation `d_I` from independence; degree, set and overlap aggregation; OR-clause queries; element overlays linked to attribute views. |
| k-Shape | Figs. 1–4 | Raw versus z-scored shapes; Euclidean distance versus shift-invariant SBD versus constrained DTW cost; `NCC_b`, `NCC_u` and `NCC_c` lag curves; the arithmetic mean versus the Rayleigh-quotient shape centroid. |
| RRT\* | Figs. 1, 2 | Tree snapshots at 1,000, 2,500, 5,000 and 15,000 iterations: rewiring improves the homotopy class's cost; 500-trial cost convergence and a runtime ratio against RRT. |
| SARSOP | Figs. 1–3, Table I | `B ⊇ R(b0) ⊇ R*(b0)`: plan over the beliefs the optimal policy can reach; forward action–observation tree; four robot domains. Table I benchmarks the solver, with an α-masking exception on RockSample. |
| PrivBayes | Fig. 1, Tables 1 and 3, Figs. 2–5 | A five-attribute network `N1` replaces one joint table by low-degree conditionals; the `F` surrogate versus `I`; θ-usefulness; α-way marginal total variation distance; SVM utility trade-offs. |

### Audit of the existing decks

- **`demos/sarsop/`** placed belief blobs and bound intervals by hand in SVG.
  Their reusable parts are a three-state belief simplex, bound intervals and the
  forward belief tree. Draw them with `d3.barycentric()` and `d3.linkDirected()`
  (see [CracktroD3](../d3.md)) and the [decision](decision.md) guide's intervals
  instead of hand placement.
- **`demos/privbayes/`** computed marginals, noise and sampling inline. That math
  now lives in the [multivariate](multivariate.md) transforms, so a slide can
  call `marginal`, `conditional`, `scoreParents`, `factorize`,
  `perturbMarginals`, `sampleNetwork` and `compareStages`, and keep attribute
  names across stages. The deck's repository-drift slide stays valid: the
  inspected implementation's epsilon was fixed at 1.0 and its score differed
  from the paper's.

## Reconciled engine inventory and capability matrix

Consult `CORE_ENGINE` and `OPTIONAL_ENGINE` in [scaffold.mjs](../scaffold.mjs)
for exact module IDs, `needs` dependencies and lazy-loading rules:

- **Core runtime (`CORE_ENGINE`, always copied):** `runtime.js` (navigation,
  grid/spatial spreads, `stepper`, `math`, `explain`, `evidence`, `aw`, `synth`),
  Animation Graph v2 (`animation.js`, `slide-worker.js`, `applier.js`,
  `operators/{StepRise,PointCloud,Ambient}.js`, `worker/*`), `soundtrack.js`,
  `spatial.js`, `syntax-worker.js`, `localization.js`, `pdf.js`, `debug.js`,
  `diagnose.js`, shared `.d.ts` declarations and bundled variable fonts.
- **Visualization computation (`viz` + `viz-*` + `d3`):** only `viz.js` (and
  `cracktro-d3.js` when `CracktroD3.` is called) loads on the page; `viz-*.js`
  run inside `viz-worker.js` and copy only when referenced or forced via `--with`.
- **Spatial, diagram and narrative surfaces:** `plot` (`CracktroPlot.linear`),
  `measurements`, `diagram`, `graph` + `ontology` (vendored MSAGL worker),
  `treemap`, `phase` (`CracktroDynamics`), `3d` (`Cracktro3D`), `cad` (`needs: ["3d"]`),
  `voxels` (`needs: ["3d"]`), `art-direction`, `sketch`, `kinetic`, `scenes`,
  `shaders`, plus deck-local `brand-grid`.
- **Simulation, statistical and trace workers (`sim` + models):** `pipeline`,
  `agents`, `dynamics`, `physics2d`, `pde1d`, `uas` (`CracktroUAS` trace replay),
  `variational`, and the `--with statistics` meta-bundle (`monte-carlo`,
  `population`, `inference`, `bayes`, `regression`, `causal`) plus lazy `knobs.js`.
- **Live room and optional demo/asset bundles:** `room`, `quiz`, `checkpoint`,
  `repotown`, `avatars`, `github-skin`, `graph-demo`, `uas-demo`, `shader-demo`,
  `relief-demo`, `sim-demo` (keep demo assets distinct from runtime engines).

| Capability | Status | Owner |
|---|---|---|
| Exact/inclusive intersections, independence deviation `d_I`, multi-criteria `sort`, progressive disclosure (`minCount`, `minDegree`, `maxDegree`, `limit`, `omitted`), OR-clause/member `query` overlays, `degree`/`set` `aggregate`, linked member `attributes` | **Extended** | [sets](sets.md) (`viz-sets.js`) |
| `zscore`, FFT `crossCorrelation` (`NCC_c`, `NCC_b`, `NCC_u`, `CC`), `alignSeries` (`sbd`, `euclidean`, `dtw`), Rayleigh-quotient `shapeCentroid`, seeded `kShape` clustering trace, `series` small-multiples view | **Extended** | [plot](plot.md) (`viz-plot.js`) |
| Pairwise temporal `sbd` and Sakoe–Chiba `dtw` distance matrices with hierarchical average-linkage `cluster` ordering | **Extended** | [matrix](matrix.md) (`viz-matrix.js`) |
| 2D/3D `spatialSearch` (`rrt*`, `rrt`, `rrg` with exact box/ball obstacle checks, explicit parent rewiring, exploration density, 3D geometry and milestones) plus `search` scene layout | **Newly implemented** | [decision](decision.md) (`viz-decision.js`) |
| 3-state `simplexProject`/`simplexInvert`, POMDP `beliefUpdate`, `beliefBounds` (α-vector lower bound, sawtooth upper bound, strict action pruning, weighted observation gaps, policy grids), `beliefSearch` (recorded logs + illustrative trees) and `simplex` layout | **Newly implemented** | [decision](decision.md) (`viz-decision.js`) |
| Discrete `marginal`, `conditional` CPTs, `scoreParents` (`I`, `F`, `rScore`, sensitivities, exponential mechanism), `factorize` (DAG + Lemma 3 `chosenK`), illustrative `perturbMarginals`, topological `sampleNetwork` (`CracktroSim.population` Dataset) and `variationDistance`/`compareStages` | **Newly implemented** | [multivariate](multivariate.md) (`viz-multivariate.js`) |
| `CracktroViz.milestones`, `emphasize`, `stageTransition` and in-place `update` on precompiled scene outputs | **Newly implemented** | [CracktroViz](../visualization-engines.md) (`viz.js`) |
| `d3.linkDirected`, `d3.barycentric`, `d3.polygon*`, `scaleSymlog`/`Diverging`/`Quantile`, `interpolateRdBu`, `schemeOkabeIto`, `facetGrid`, `callout`, `randomBernoulli`/`Exponential`, contour-separated tidy `tree()` and `data-topology`/`data-viz-group`/`data-via`/`data-point-ids` | **Extended** | [CracktroD3](../d3.md) (`cracktro-d3.js`) |
| Five interactive reference slides (`#upset`, `#kshape`, `#rrt-star` with 3D cost relief, `#sarsop` with audience prediction, `#privbayes`) | **Newly implemented** | [Test of Time laboratory](examples/test-of-time.html) |
| Dedicated `temporal` engine | **Deliberately rejected** | Covered by `plot` + `matrix` transforms and `CracktroD3` recipes |
| Full C++ MOMDP/SARSOP solver runtime, cryptographic differential-privacy accounting, unbounded 3D mesh collision | **Deliberately deferred** | Consume recorded solver logs; keep educational simulations explicitly labeled |

## Shared primitives and the Algorithm Storytelling recipe

Slides about an algorithm share a shape. Use it for all five techniques.

1. **Compute outside `draw()`.** Run the algorithm in a worker transform, in
   Node or as an offline fixture. Never run a solver while the slide animates.
2. **Record a trace.** Each state is plain JSON: `{ kind, objective?, … }` with a
   `kind` such as `discovery`, `feasible`, `rewire`, `prune`, `failure`,
   `structural` or `convergence`. Keep stable IDs for every node, set, curve or
   attribute.
3. **Reduce it.** `CracktroViz.milestones(trace, { maxStates: 8, goal: "min" })`
   keeps the first state, the first of each kind, objective improvements and
   the last. It returns `states`, the `indices` they came from and
   `totalSteps`; say "state 3 of 15,000 iterations" when you show one.
4. **Keep identity.** The same entity keeps its ID and `data-viz-group` across
   views so `CracktroViz.emphasize(scene, { group: "age" })` highlights it in the
   table, graph and distribution at once.
5. **Mark parent changes.** Set `data-topology` to the current parent or
   cluster so a rewired node fades instead of sweeping through obstacles.
   `CracktroViz.stageTransition(from, to)` bridges a change of representation
   (population to table, table to graph) instead of cutting.
6. **One Animation Graph per slide.** `CracktroD3.story` and `CracktroViz.story`
   each return a `graph`; give a slide one of them and fold the stages in as
   steps. Do not stack several animated hosts. See [animation graph](../animation-graph.md).
7. **Finish with the static reading.** The settled scene is the print, reading
   and reduced-motion view. It needs a summary sentence and a reading table.

```js
const trace = [{ kind: "initial", objective: Infinity }, /* … one state per iteration … */];
const { states, indices, totalSteps } = CracktroViz.milestones(trace, { maxStates: 8, goal: "min", minImprovement: 0.01 });
// states.length <= 8; indices[i] is the iteration of states[i]
```

When recording the choice, put the considered IDs in `visualization.engines.considered`
and the reason in `visualization.engines.reason` (see the [engine catalog](../visualization-engines.md)).
Each card ends with an example.

---

## UpSet: which combinations of sets exist?

**When to select it.** Many overlapping sets, and the audience must compare
the counts of *exact* combinations: which files have CI *and* tests but no
docs. Also when you want a sortable, queryable alternative to a Venn diagram.

**When to reject it.** Three or fewer sets where the shape of overlap matters
(use a Venn or Euler view); sets that are really a hierarchy ([hierarchy](hierarchy.md));
numeric overlap without discrete membership; or when you cannot say how many
elements the universe holds, since deviation needs it.

**Required data.** Sets with unique string IDs, each an array of string or safe-integer
member IDs (the `sets` input). For `d_I`, the number of elements in the universe,
including members of no set. Optional attributes per element for linked views.

**Scientific assumptions.** Membership is exact and complete: absence means
"not a member", not "unknown". Expected counts under independence assume each
element joins each set independently with its observed marginal probability.
Deviation flags structure; it is not a significance test and not a cause.

**Minimal executable example.**

```js
const sets = [
  { id: "ci", label: "Has CI", members: ["a", "b", "c", "d", "e"] },
  { id: "tests", label: "Has tests", members: ["b", "c", "d", "f"] },
  { id: "docs", label: "Has docs", members: ["c", "d", "g"] },
];
const universe = 8; // includes "h", which belongs to no set
const groups = await CracktroViz.transform("sets", "intersections", [sets]);
const share = Object.fromEntries(sets.map(s => [s.id, new Set(s.members).size / universe]));
const rows = groups.map(group => {
  const expected = universe * sets.reduce((p, s) => p * (group.sets.includes(s.id) ? share[s.id] : 1 - share[s.id]), 1);
  return { id: group.id, sets: group.sets, observed: group.count, expected, deviation: group.count - expected };
});
const bars = await CracktroViz.compute("sets", { sets, view: "upset" });
```

**Recommended reveal sequence.** One set's bar → two sets' overlap as a lit
column → the full combination matrix (sorted by cardinality) → re-sort by
deviation → aggregate by degree → query one OR-clause and overlay the selected
elements. Hold the sort constant while you change the question.

**Interaction opportunities.** Click a column to select its elements across the
matrix and an attribute view (`CracktroViz.select`); toggle sort by cardinality,
degree or deviation; type a set query; reset. Every pointer action needs a
keyboard action.

**Performance envelope.** Within the [sets](sets.md) limits. Matrix columns grow
with distinct combinations, up to `2^k − 1` for `k` sets; show the largest first
and aggregate the tail instead of drawing thousands of unreadable columns.

**Accessible and static representation.** A table of combinations with sets,
count, expected count and deviation, read in sorted order. Do not rely on dot
color. The static slide shows the top combinations and a note on how many were
aggregated.

**Primary bibliography.** Lex et al. (2014), UpSet.

```yaml
visualization:
  engines:
    considered: [sets, matrix, hierarchy]
    reason: "sets gives exact exclusive groups; matrix would hide cardinalities and hierarchy does not allow an element in two sets."
```

---

## k-Shape: which time series share a shape?

**When to select it.** Series of comparable length whose *shape*, not amplitude
or phase, defines the groups: ECG beats, request traces, seasonality. A phase
shift should not make two curves look different.

**When to reject it.** Series that differ in length or sampling; amplitude is
the signal; shifts are meaningful (a delay *is* the finding); or the series are
too short to estimate a correlation. Warping-based similarity (DTW) can be the
better question when local stretching matters.

**Required data.** Equal-length numeric arrays with stable IDs and no gaps.
Declare any resampling or interpolation separately.

**Scientific assumptions.** After z-scoring, shift-invariance is the right
invariance. The paper's shape centroid is the eigenvector of a Rayleigh
quotient maximizing correlation with aligned members; the arithmetic mean of
unaligned series is not one. Cluster membership depends on `k` and initialization.

**Minimal executable example.** Shape-based distance, with the lag chosen to
maximize the coefficient-normalized cross-correlation `NCC_c`.

```js
const znorm = x => {
  const mean = x.reduce((a, b) => a + b, 0) / x.length;
  const sd = Math.sqrt(x.reduce((a, b) => a + (b - mean) ** 2, 0) / x.length) || 1;
  return x.map(v => (v - mean) / sd);
};
function sbd(a, b) {
  const x = znorm(a), y = znorm(b), m = x.length, norm = Math.hypot(...x) * Math.hypot(...y) || 1;
  const curve = [];
  for (let shift = -(m - 1); shift <= m - 1; shift++) {
    let sum = 0;
    for (let i = 0; i < m; i++) if (i + shift >= 0 && i + shift < m) sum += x[i + shift] * y[i];
    curve.push({ shift, ncc: sum / norm });
  }
  const best = curve.reduce((p, c) => (c.ncc > p.ncc ? c : p));
  const aligned = y.map((_, i) => (i - best.shift >= 0 && i - best.shift < m ? y[i - best.shift] : 0));
  return { distance: 1 - best.ncc, shift: best.shift, curve, aligned };
}
const beat = [0, 0, 1, 3, 1, 0, 0, 0], late = [0, 0, 0, 0, 1, 3, 1, 0];
const { distance, shift } = sbd(beat, late); // shift -2, distance ≈ 0.10 (Euclidean on the z-scores: ≈ 4.5)
```

**Recommended reveal sequence.** Raw series with different offsets and scales →
z-scored overlay → Euclidean distance as vertical gaps (large despite a shared
shape) → slide one series along the lag axis while the `NCC_c` curve draws →
lock at the peak and show SBD → compare with a DTW cost matrix and its band →
show the arithmetic mean blur, then the shape centroid.

**Interaction opportunities.** Drag a lag marker (also a keyboard stepper) and
read `NCC_c`; toggle raw and normalized; choose `k` and show how members
reassign; select a cluster to highlight its members and centroid.

**Performance envelope.** The direct loop above is `O(m^2)` per pair; an FFT is
`O(m log m)`. Compute clusters offline or in a worker, never in `draw()`. Keep
slides to tens of series of a few hundred points; show a centroid and a sample
of members for larger sets.

**Accessible and static representation.** A table of cluster, member count,
centroid summary and one example; for each pair, shift and SBD. The static
slide shows the aligned overlay and the lag at the peak, not the slide-through.

**Primary bibliography.** Paparrizos and Gravano (2015), k-Shape.

**Why no temporal engine.** A dedicated `temporal` engine was rejected. Alignment
and centroids are offline numerics; the *drawing* is lines on a time axis, which
[plot](plot.md) already scales and bands, plus a cost or similarity matrix,
which [matrix](matrix.md) already draws and reorders, plus lag markers and
shifted curves, which [CracktroD3](../d3.md) keyed joins morph. A new engine
would duplicate scales and still need the same fixtures.

```yaml
visualization:
  engines:
    considered: [plot, matrix, field]
    reason: "plot draws z-scored lines and the lag curve, matrix draws DTW and distance matrices; a separate temporal engine only repeated their scales. Alignment is precomputed."
```

---

## RRT\*: how does a random tree become near-optimal?

**When to select it.** A planning problem where the audience should see *why*
rewiring improves paths: a tree of samples in a 2D workspace with obstacles, a
cost to go, and a start and goal.

**When to reject it.** Kinodynamic or high-dimensional planning you cannot draw
faithfully; when a grid search is simpler and exact; or when you would imply a
real robot is safe. A 2D picture does not demonstrate performance in
configuration spaces with many dimensions.

**Required data.** A workspace (bounds, obstacles), start, goal, step size,
neighbor radius rule, a seed, and a trace: per iteration, the new node, its
parent, rewired nodes and the best goal cost so far.

**Scientific assumptions.** Asymptotic optimality holds as samples go to
infinity and when the connection radius shrinks at the paper's rate. Finite
runs yield no guarantee; the best path at an iteration is one sample of a random
process. Collision checks must be exact for the geometry you draw; a discrete
sampler can miss thin obstacles.

**Minimal executable example.** A seeded 2D RRT\* trace with a circular obstacle,
reduced with `milestones`.

```js
function rrtStar({ seed = 1, iterations = 600, step = 0.15, gamma = 0.9, goal = [0.9, 0.9], radius = 0.08 } = {}) {
  let state = seed >>> 0;
  const rand = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  const obstacle = { x: 0.5, y: 0.5, r: 0.2 };
  const free = (a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], len2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((obstacle.x - a[0]) * dx + (obstacle.y - a[1]) * dy) / len2));
    return Math.hypot(a[0] + t * dx - obstacle.x, a[1] + t * dy - obstacle.y) > obstacle.r;
  };
  const nodes = [{ id: "n0", p: [0.1, 0.1], parent: null, cost: 0 }], trace = [];
  let best = Infinity;
  for (let i = 1; i <= iterations; i++) {
    const sample = [rand(), rand()];
    const near = nodes.reduce((p, n) => (Math.hypot(n.p[0] - sample[0], n.p[1] - sample[1]) < Math.hypot(p.p[0] - sample[0], p.p[1] - sample[1]) ? n : p));
    const d = Math.hypot(sample[0] - near.p[0], sample[1] - near.p[1]) || 1;
    const p = [near.p[0] + (sample[0] - near.p[0]) * Math.min(1, step / d), near.p[1] + (sample[1] - near.p[1]) * Math.min(1, step / d)];
    if (!free(near.p, p)) continue;
    const r = Math.min(step * 2, gamma * Math.sqrt(Math.log(nodes.length + 1) / (nodes.length + 1)));
    const around = nodes.filter(n => Math.hypot(n.p[0] - p[0], n.p[1] - p[1]) <= r && free(n.p, p));
    const link = (around.length ? around : [near]).reduce((a, n) => (n.cost + Math.hypot(n.p[0] - p[0], n.p[1] - p[1]) < a.cost + Math.hypot(a.p[0] - p[0], a.p[1] - p[1]) ? n : a));
    const node = { id: `n${nodes.length}`, p, parent: link.id, cost: link.cost + Math.hypot(link.p[0] - p[0], link.p[1] - p[1]) };
    nodes.push(node);
    let kind = "step";
    for (const n of around) {
      const alt = node.cost + Math.hypot(n.p[0] - p[0], n.p[1] - p[1]);
      if (n.id !== link.id && alt < n.cost) { n.parent = node.id; n.cost = alt; kind = "rewire"; }
    }
    const reach = nodes.filter(n => Math.hypot(n.p[0] - goal[0], n.p[1] - goal[1]) <= radius).map(n => n.cost + Math.hypot(n.p[0] - goal[0], n.p[1] - goal[1]));
    const cost = reach.length ? Math.min(...reach) : Infinity;
    if (cost < best) kind = best === Infinity ? "feasible" : kind;
    best = Math.min(best, cost);
    trace.push({ kind, iteration: i, objective: best, edges: nodes.filter(n => n.parent).map(n => [n.id, n.parent]) });
  }
  return trace;
}
const trace = rrtStar();
const { states, indices } = CracktroViz.milestones(trace, { maxStates: 6, goal: "min" });
```

**Recommended reveal sequence.** Workspace and obstacle → first samples extend
the tree → the first feasible path (mark it) → one rewire: the old parent edge
fades, the new one grows, the cost label drops → snapshots at fixed iteration
counts in small multiples → cost-versus-iteration curve with a band across seeds.
Keep the camera still; move only edges.

**Interaction opportunities.** Scrub iterations (with a keyboard stepper), pick a
node to highlight its ancestry and cost, change the seed, toggle RRT versus
RRT\* when both traces are precomputed. Do not let the slide recompute.

**Performance envelope.** Brute-force nearest and neighbor searches are
`O(n)` per sample, so a trace of a few thousand nodes is the offline ceiling
without a spatial index. Present at most about 6–12 snapshots of at most a few
thousand edges; fade or aggregate the rest.

**Accessible and static representation.** A table of iteration, node count, best
cost and event kind; a text description of the final path as waypoints. The
static slide shows the final tree with the best path emphasized and the
cost-convergence line. Do not distinguish the path by color alone.

**Primary bibliography.** Karaman and Frazzoli (2010; journal 2011), RRT\*.

```yaml
visualization:
  engines:
    considered: [decision, dynamics, field]
    reason: "decision draws supplied trajectories but not a tree with parent edges; a keyed CracktroD3 graph with data-topology keeps node identity across rewires. The trace is precomputed."
```

---

## SARSOP: which beliefs does a planner need?

**When to select it.** Explaining planning under partial observability: a belief
is a probability distribution over hidden states, and the planner only needs
the beliefs the optimal policy can reach, not the whole simplex.

**When to reject it.** Fully observed problems (use a decision or graph search
view); more than three hidden states unless you show a projection and say so;
or when you need a solver result you cannot precompute and cite.

**Required data.** Transition and observation probabilities, an initial belief,
α-vectors (lower bound), an upper bound at each plotted belief, and the forward
tree of belief nodes with action and observation edge labels.

**Scientific assumptions.** A belief update is Bayes' rule. Lower and upper
bounds bracket the optimal value only if they were computed as bounds by the
solver. Point-based planning over *reachable* beliefs is an approximation; the
reachability sets `R(b0)` and `R*(b0)` in the paper are conceptual, and a
picture shades samples of them.

**Minimal executable example.** Belief update and the bound gap for three hidden
states; projection onto the simplex.

```js
const normalize = v => { const s = v.reduce((a, b) => a + b, 0); return v.map(x => x / s); };
// T[a][s][s2] = Pr[s2 | s, a]; O[a][s2][o] = Pr[o | s2, a]
const update = (b, a, o, T, O) => normalize(b.map((_, s2) => O[a][s2][o] * b.reduce((sum, p, s) => sum + p * T[a][s][s2], 0)));
const lower = (b, alphas) => Math.max(...alphas.map(alpha => alpha.reduce((sum, v, s) => sum + v * b[s], 0)));
const gap = (b, alphas, upper) => upper(b) - lower(b, alphas);
// In a D3 draw():
const simplex = d3.barycentric().extent([[40, 20], [360, 300]]);
const point = simplex(update([1 / 3, 1 / 3, 1 / 3], 0, 1, T, O));
const back = simplex.invert(point); // recovers [b0, b1, b2]
```

**Recommended reveal sequence.** The belief simplex with a start point → the
whole simplex as the search space → the optimal policy's reachable region shading
inside it → one action and observation: the belief moves and a node joins the
forward tree → bounds as an interval at `b0` → the interval closing across
trials → a pruned branch fading.

**Interaction opportunities.** Pick an action and an observation and see the next
belief; drag the belief with a keyboard alternative; step through trials; toggle
the α-vector surface. Never compute a solver result live.

**Performance envelope.** Draw at most a few hundred belief nodes and a few
dozen α-vectors; precompute the tree with milestone states (`discovery`,
`prune`, `convergence`). The APPL solver itself is out of scope.

**Accessible and static representation.** A table of belief, best action, lower
and upper bound and gap at each shown node; the settled slide shows the final
interval and the tree's top levels. For more than three states say which
projection you used.

**Primary bibliography.** Kurniawati, Hsu and Lee (2008), SARSOP.

```yaml
visualization:
  engines:
    considered: [decision, hierarchy, flow]
    reason: "decision draws bound intervals, hierarchy would hide that beliefs recur; a CracktroD3 simplex and directed-link tree keep belief identity. The solver output is precomputed."
```

---

## PrivBayes: how does a joint table factorize?

**When to select it.** Explaining how a high-dimensional table of discrete
attributes can be approximated by a Bayesian network of low-degree conditional
tables, and how noise and sampling change what a synthetic population keeps.

**When to reject it.** Continuous or high-cardinality attributes you have not
discretized; missing values; any claim of a real privacy guarantee; or a causal
question. A network is a factorization of statistical dependence, not a causal
model.

**Required data.** Discrete rows (`{ id, values }`) or a `CracktroSim` Dataset
with explicit `domains` for values the rows never use; at most 10,000 rows, 32
attributes and 65,536 cells per materialized table. A DAG whose nodes cover
every attribute exactly once.

**Scientific assumptions.** Statistical dependency is not causality. The
transforms follow the paper's shapes (the `F` surrogate of Eq. 7, Lemma 1 and
Theorem 2 sensitivities, Algorithm 1 noise scale, Lemma 3 θ-usefulness) with a
seeded, **non-cryptographic** generator. They are an educational simulation:
no formal differential-privacy guarantee follows from them, and parent selection
plus table filling would together spend budget the demonstration does not
account for. Label synthetic data as synthetic.

**Minimal executable example.**

```js
const data = { rows: rows /* [{ id, values: { age, income, owns } }, …] */ };
const dag = [
  { attribute: "age", parents: [] },
  { attribute: "income", parents: ["age"] },
  { attribute: "owns", parents: ["age", "income"] },
];
const joint = await CracktroViz.transform("multivariate", "marginal", [data, ["age", "income"]]);
const cpt = await CracktroViz.transform("multivariate", "conditional", [data, "owns", ["age", "income"]]);
const candidates = await CracktroViz.transform("multivariate", "scoreParents", [data, "owns", [[], ["age"], ["age", "income"]], { epsilon: 1 }]);
const size = await CracktroViz.transform("multivariate", "factorize", [data, { dag, epsilon: 1 }]);
const stages = await CracktroViz.transform("multivariate", "compareStages", [data, dag, { epsilon: 1, count: 500, seed: 7 }]);
// stages.perturbationError falls as epsilon rises; stages.guarantee === "illustrative-educational-only"
```

**Recommended reveal sequence.** Individuals (`CracktroSim` population) → rows of
one table (same IDs) → joint cells and marginals → candidate parents ranked by
information score (label the score and say it is dependence) → the dependency
graph → conditional tables beside each node → noise added to the tables →
sampling in dependency order (parent-first) → original versus synthetic
distributions → total variation distance per stage. Keep each attribute's color
and position from the table through the graph, the conditional tables and the
comparison.

**Interaction opportunities.** Select an attribute and highlight it in every view
(`CracktroViz.emphasize`); change `epsilon` and seed (offer a stepper); toggle
`F` versus mutual information versus `rScore`; show an unobserved parent
configuration; re-draw the sample.

**Performance envelope.** Within the [multivariate](multivariate.md) limits.
Scoring one 12-parent set over 10,000 rows takes well under a second;
`compareStages` costs the joint plus all 1- and 2-way marginals, so pass
`queryAttributes` for wide tables. Run it offline or in a worker.

**Accessible and static representation.** For every table, a reading table of
counts and probabilities; for the graph, a list of `child ← parents`; for the
comparison, a table of stage errors. State that the data are synthetic and the
noise is illustrative. The static slide shows the factorization and the stage
errors; do not encode the stages by color alone.

**Primary bibliography.** Zhang, Cormode, Procopiuc, Srivastava and Xiao (2014), PrivBayes.

```yaml
visualization:
  engines:
    considered: [multivariate, matrix, flow]
    reason: "multivariate now computes exact marginals, conditionals and staged errors; matrix draws the tables; flow would imply movement of individuals, which the model does not describe."
```

---

## Primary references

- Lex, Gehlenborg, Strobelt, Vuillemot and Pfister (2014), [UpSet: Visualization of Intersecting Sets](https://doi.org/10.1109/TVCG.2014.2346248), *IEEE TVCG* 20(12):1983–1992.
- Paparrizos and Gravano (2015), [k-Shape: Efficient and Accurate Clustering of Time Series](https://doi.org/10.1145/2723372.2737793), *ACM SIGMOD*, pp. 1855–1870.
- Karaman and Frazzoli (2010), [Incremental Sampling-based Algorithms for Optimal Motion Planning](https://doi.org/10.15607/RSS.2010.VI.034), *Robotics: Science and Systems VI*.
- Karaman and Frazzoli (2011), [Sampling-based algorithms for optimal motion planning](https://doi.org/10.1177/0278364911406761), *The International Journal of Robotics Research*.
- Kurniawati, Hsu and Lee (2008), [SARSOP: Efficient Point-Based POMDP Planning by Approximating Optimally Reachable Belief Spaces](https://doi.org/10.15607/RSS.2008.IV.009), *Robotics: Science and Systems IV*.
- Zhang, Cormode, Procopiuc, Srivastava and Xiao (2014), [PrivBayes: Private Data Release via Bayesian Networks](https://doi.org/10.1145/2588555.2588573), *ACM SIGMOD*, pp. 1423–1434.
