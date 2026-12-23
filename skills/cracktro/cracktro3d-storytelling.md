# When space carries the finding

## Spatial check

Ask **before** choosing a layout, on every slide:

1. Would another viewpoint reveal hidden information?
2. Does the story concern internal structure or assembly?
3. Must the audience experience scale rather than merely read a number?
4. Does an actor traverse a meaningful spatial path?
5. Does the evidence naturally form a spatial population, surface or environment?
6. Is a camera change itself a narrative beat?

Any yes: include one [Cracktro3D recipe](cracktro3d-recipes.md) among the alternatives.
Try explaining the same finding with a flat section or diagram. What becomes *visible*
in the spatial version that is hard to infer in that drawing? If nothing, keep it flat.
Use 2D for precise rankings, lookup, dense comparison, conventional charts, code,
tables and prose-heavy arguments. No quota. A camera can direct attention; neither
immersion nor motion guarantees comprehension.

Choose between two kinds of spatial alternative. **Scene:** the audience needs
to see a relationship in space. **[Hybrid](cracktro3d-recipes.md#hybrid-transitions):**
the audience needs to recognize the same mark in two flat views and depth
explains the correspondence. State what a direct flat animation would lose.

Use [voxels](voxels.md) for a bounded structure whose *interior* matters,
ordered construction or a population whose neighbors determine its state.
Direct one focal region per beat. Keep the structure fixed while slicing,
name the materials by what they mean and pair the view with an exact HTML
conclusion. A palette of unrelated colors is not an explanation.

## Record the decision

Every authored dossier needs `spatial`. A candidate is an alternative, not a vote.
Record the reason for the choice. For example (shown as YAML; store as JSON):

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

If a candidate loses, keep `candidate: true`, name the tried `recipe` and
`camera-purpose`, explain the 2D win in `reason`, and select the 2D concept.
For a winning scene include the three-to-five `beats`, `description` (the actual
HTML equivalent) and `still` (step and visible state). Match the selected visual
and `#### Visualization` with `techniques: 3d:cutaway-peel` and
`animation: staged-transition`, substituting the recipe id. Keep normal slide-type,
composition and data fields. Check with [story/check.mjs](story-dossier.md).
For hybrids append the same `hybrid:<transition>` to both technique lists.
Name the identity keys in the rationale and the precise 2D return in `still`.

## Camera grammar

The optional [art director](art-direction.md) compiles bounded rigs, not a
camera planner. State the edge each move reveals; stop on a readable still.

Use only the beats needed. **Establish** the complete scene and orientation.
**Anchor** it with a meaningful landmark or familiar unit. **Reveal** one relation
by tilting, orbiting, separating, peeling, tracking or extruding. **Inspect**: stop
so the audience can find it. **Resolve** to the overview, an orthographic view or
an exact HTML/SVG summary. For **each** move write:

> Move from &lt;view A&gt; to &lt;view B&gt; so the audience notices &lt;relationship&gt;.

A fixed view is valid: state what holds still and why. Drive absolute poses from
[presenter steps](mechanics-steps.md) and the [animation graph](animation-graph.md).
Keep the camera still through holds. No idle orbit, decorative turntable or unexplained
fly-through. Move the camera **or** the assembly, not everything at once. Reserve
[ambient](ambient.md) motion for scenery, characters or machinery, not measured marks.

## Compose the endpoint first

- Perspective for depth and experience; orthographic for structure and comparison.
  Keep a floor, axis, silhouette, landmark or inset visible throughout a move.
- One vivid accent for the subject; mute context. Separate silhouettes. Slide one
  opaque wall aside rather than stacking translucent faces. Transform the same
  named objects across steps; don't swap identities behind a cut.
- Use only related anchors (servers per rack, not elephants). Pair approximate
  scale with exact visible values. Never invite quantitative judgments from
  foreshortened lengths or apparent volumes.
- Put essential prose, labels, values and controls in HTML/SVG over or beside
  the canvas. State the complete conclusion without relying on color or movement.
  WebGL2 is baseline. No SVG/Canvas replica or absence test; [scene3D](cracktro3d.md)
  owns lifecycle, cleanup and context recovery.

## Verify

Check entry, every step and final hold; reverse, interrupt, leave and revisit.
Repeat with Q off, reduced motion and both schemes. Compare a screenshot and PDF
with the final held pose. Check occlusion, orientation, silhouette, label drift,
unmotivated moves and distorted scale; read the still without narration. Measure
[1080p performance](perf.md) during motion (60 FPS target, 30 minimum). See
[sources and limits](cracktro3d/references.md).
