---
keywords: spatial check, 3D storytelling, camera grammar, depth, flat alternatives
---

# When space carries the finding

## Spatial check

Before layout, check each slide:

1. Does another viewpoint reveal hidden information?
2. Does internal structure or assembly matter?
3. Must the audience experience scale?
4. Does an actor's spatial path matter?
5. Is the evidence a spatial population, surface or environment?
6. Is a camera move a narrative beat?

Any yes: compare one [Cracktro3D recipe](cracktro3d-recipes.md) with a flat
section or diagram. Keep it flat unless depth reveals a hard-to-infer relationship.
Use 2D for precise rankings, lookup, dense comparison, conventional charts, code,
tables and prose-heavy arguments. No 3D quota.

Choose a **scene** for a spatial relationship or a
**[hybrid](cracktro3d-recipes.md#hybrid-transitions)** when depth connects
the same mark across flat views. State what a flat animation would lose.

Use [voxels](voxels.md) for a bounded structure whose *interior* matters,
ordered construction or a population whose neighbors determine its state.
Direct one focal region per beat. Keep the structure fixed while slicing,
name the materials by what they mean and pair the view with an exact HTML
conclusion.

## Record the decision

Record `spatial` and your rationale in every authored dossier (YAML shown; store JSON):

```yaml
spatial:
  candidate: true
  reason: "The blocked stage is hidden inside the pipeline."
  recipe: cutaway-peel
  camera-purpose: "Move the shell aside so the stalled queue becomes visible."
  beats: ["Establish the closed case", "Lift the cover; keep the bed fixed", "Inspect the stopped queue"]
  description: "Three jobs are stuck behind the closed gate inside the feeder."
  still: "Step 2: cover raised, three jobs exposed to the left of the gate."
```

```yaml
spatial:
  candidate: false
  reason: "The audience must compare exact rates; aligned 2D positions are clearer."
```

- 2D wins → select 2D. Keep `candidate: true`, tried `recipe`, `camera-purpose`;
  explain choice in `reason`.
- 3D wins → include 3–5 `beats`, `description` (actual HTML equivalent), `still`
  (step + visible state). Match selected visual and `#### Visualization`:
  `techniques: 3d:cutaway-peel` (replace recipe id), `animation: staged-transition`.
  Retain slide-type, composition and data. Run [story/check.mjs](story-dossier.md).
For hybrids append the same `hybrid:<transition>` to both technique lists.
Name the identity keys in the rationale and the precise 2D return in `still`.

## Camera grammar

The optional [art director](art-direction.md) compiles bounded rigs, not a
camera planner. State the edge each move reveals; stop on a readable still.

Use only necessary beats: **Establish** orientation, **Anchor** with a landmark
or familiar unit, **Reveal** one relation, **Inspect** on a hold, **Resolve**
to an overview, orthographic view or exact HTML/SVG summary. For **each** move write:

> Move from &lt;view A&gt; to &lt;view B&gt; so the audience notices &lt;relationship&gt;.

Fixed view → state what stays still and why. Drive absolute poses from
[presenter steps](mechanics-steps.md) and [animation graph](animation-graph.md).
Move camera **or** assembly. Lock camera on holds. No idle orbit, turntable or unexplained
fly-through. [Ambient](ambient.md) motion: scenery, characters or machinery only, never measured marks.

## Compose the endpoint first

- Perspective for depth and experience; orthographic for structure and comparison.
  Keep a floor, axis, silhouette, landmark or inset visible throughout a move.
- Accent subject; mute context. Separate silhouettes. Slide opaque wall aside;
  don't stack translucent faces. Preserve named objects across steps.
- Use relevant anchors (servers per rack, not elephants). Show exact values;
  never quantify foreshortened lengths or apparent volumes.
- Overlay or flank canvas with HTML/SVG prose, labels, values and controls.
  State conclusion without color or motion. WebGL2 baseline; no replica or
  absence test. [scene3D](cracktro3d.md) owns lifecycle, cleanup and recovery.

## Verify

Check entry, every step and final hold; reverse, interrupt, leave and revisit.
Repeat with Q off, reduced motion and both schemes. Compare a screenshot and PDF
with the final held pose. Check occlusion, orientation, silhouette, label drift,
unmotivated moves and distorted scale; read the still without narration. Measure
[1080p performance](perf.md) during motion (60 FPS target, 30 minimum). See
[sources and limits](cracktro3d/references.md).
