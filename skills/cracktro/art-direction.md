---
keywords: art direction, scene composition, visual hierarchy, voxel marks, hybrid scenes
---

# Direct a scene, not a collection of meshes

**Claim → flat alternative → roles → relationships → composition → staging →
style → implementation capability → motion → reduced/export state → quality report.**
Write the question and put the conclusion in HTML. Keep exact comparisons,
tables, code, dense charts and prose flat. Try a section or highlight before
depth. Name what depth reveals; use hybrids only to track identity back to
an exact answer.

1. Give every visible mark a persistent ID and a [role](art-direction/catalog.md).
   Protect subject and evidence first. Keep a reference fixed; mute context.
   Write directed edges, e.g. `queue flows-to bay`, `bay blocks queue`. An edge
   justifies an action; it doesn't generate a world.
2. Choose one bounded pattern and one focal ID per beat (two for paired worlds without volumes).
   Place silhouettes in normalized `[left,top,width,height]` rectangles, reserve
   `copySafe` and `focusArea`, name two to four depth bands from back to front.
   Mark `foreground`, `critical` labels and any tighter `maxOcclusion`. Give
   dressing a motif or relationship; the claim must survive its removal.
3. Establish → anchor → reveal → inspect → resolve. Say which edge each move
   reveals (`reveals` names its type; default first edge). Hold the camera
   during a change of encoding. Remove unnecessary beats. Choose one primary
   shape motif and one secondary rhythm for the deck; list forbidden devices.
   Repeat the notch in an SVG threshold, a spatial gate and a profile tick,
   not just a shader. Use one accent role plus shape, pattern, count or label.
4. Pick a family, then a capability. Run scaffold with `--with art-direction`
   or reference `CracktroArt` and rerun scaffold. Spatial studies need the
   `3d` module. The page compiler runs synchronously; WebGL loads on
   entry. For 2D consume `tokens`, `report.dressing` and the same `bind`/paint
   without a renderer. [Four cards and running examples](art-direction/studies.md).

```js
const directed = CracktroArt.compile(description);
return { group: "studies", ...directed.bind(el, host, (state, frame) => {
  caption.textContent = state.stage;
}) };
```

`bind` combines the existing stepper and [StepRise graph](animation-graph.md#let-the-presenter-set-the-pace). Don't add another graph.
`frame` is the immutable graph sample; `sample(frame)` is an absolute projection,
not a clock. `position` and `size` override template coordinates in world units,
`composition.height` frames an orthographic view. Use `count` or ordered
`members` for one instanced population (capacity); `source` optionally indexes
an accepted snapshot's state. Pass `snapshot` through the ordinary adapter.
Use `label:true` and a positioned HTML `[data-anchor="id"]` inside the host.
Never move evidence, labels, axes or measurements with ambient motion.
Only reviewed deck code may supply `native` geometry, material, program Map or
pass; declare its complete cost, including pass work, and pair setup with disposal.

## Drawn scenes

For a [sketched reveal](sketch-storytelling.md), give the construction line,
subject and correction different jobs. Keep the reference exact. Anchor ink
to the same subject ID as the label, reserve space for the leader and check
the silhouette before adding texture. Reuse the existing graph for stroke
order; test the [finished drawing](sketch.md) with all motion off.

## State-space scenes

For a [dynamics recipe](dynamics/recipes.md), make the current state the
`subject`, its ordered trail the `path`, the comparison run `evidence`
and the fixed section or threshold a `reference`. Reveal the trace first;
add model context only when supported. Distinguish runs by line pattern
and label, not just hue. Hold the axes and preserve sample IDs across
time → phase → time. Link both views to one accepted sample, not two clocks.
Lift into depth only to disambiguate a projection or show a real third
coordinate. Never invent a potential well as scenery. Resolve in a labelled
flat comparison with the same conclusion in Reading and export.

## Voxel marks

Use `--with art-direction,voxels` and give the whole
[volume](voxels.md) one cast ID, role and silhouette. For example, in
`cast` with an authored `size` and `Uint8Array` named `data`:

```js
{
  id: "block", role: "evidence", visual: "voxels", position: [0, 0, 0],
  volume: {
    size, cellSize: .15, source: { type: "dense", size, format: "R8UI", data },
    palette: { channel: { color: "#ffbd63" }, shell: { color: "#7196ad" } },
    bind: { sliceY: { channel: "--reveal-1", from: 1, to: .5 } },
  },
}
```

Put position and identity on the mark, grid size, spacing, rotation and scale
inside `volume`. Do not add a parent, population, native mesh, dressing or
ambient motion to the mark. A stage action and a graph binding must not
write the same transform. Keep `directed.options` intact so preparation,
snapshot routing, depth-writing passes and the overlay all run.

Direct one focal region per beat. Use one to six named materials from a
restrained family; arbitrary per-cell color noise is not art direction.
Seed any surrounding dressing and keep it removable. Pair a section with
an exact HTML label or count. Count one proxy (12 triangles), plus bounded
patch uploads and edit draws, not one role or instance per cell. Check
the separate texture budget and the smallest visible gap on the target GPU.
See [the three studies](voxels.md) and the [directed section](cracktro3d/recipes/section-reveal.md).

## Hybrids and review

Stage via `hybrid.phases`. Bind unique native selectors. Match `data-key`,
`data-orientation` and aggregate space-separated `data-members` at both ends.
Justify order/orientation changes. `[data-endpoint=source|spatial|target]`
switches native marks/canvas. Missing `[data-rendered]` → native answer.
Last phase → exact answer, neutral ambient. Verify Back, rapid Next, Q,
OS motion preference, forced colors, capture and PDF.

`CracktroArt.check(description, observations)` → JSON-ready findings;
format via `readable(report)`. Supply per-beat normalized projected `rects`,
viewport dimensions, renderer counters, moving `fps`, measured lifecycle,
determinism, readability and camera-lock outcomes. Missing ≠ pass.
Bounds: conservative proxies, not pixel masks. `debug(host, report)` →
ranked silhouettes and exclusion zones. Run `sameness(descriptions)` across
substantive slides. Deliberate reprise → name `continuity` callback.
Warnings ≠ grades. Capture **every** stage. Require fresh review: clarity,
intentionality, clutter, coherence, recognizable primitives, flat answer.
See [sources and limits](art-direction/sources.md).
