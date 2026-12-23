# Hybrid 2D/3D storytelling

Use depth as **one part of an explanation**, not a destination. Start with a
readable plan, chart or diagram. Let the audience follow a particular mark
through space, then answer the original question on a precise flat view.
If the point is the spatial hold itself, use a [scene recipe](../../skills/cracktro/cracktro3d-recipes.md)
instead. If highlighting, sorting or moving marks on the plane explains the
relationship equally well, stay flat. There is no target share.

## Choose a verb, then one transition

| What the audience needs to do | Verbs | Card |
|---|---|---|
| Trace a joint from a drawing into operation | fold, assemble, flatten | [Pop-up mechanism](../../recipes/hybrid/pop-up-mechanism.md) |
| Connect two sections through an interior | stack, slice | [Slice → volume → slice](../../recipes/hybrid/slice-volume-slice.md) |
| Find where a component sits before comparing it | partition, expand, align | [Explode to small multiples](../../recipes/hybrid/explode-to-small-multiples.md) |
| Inspect one concealed crossing without losing the route | portal, project | [Portal lens](../../recipes/hybrid/portal-lens.md) |
| Resolve what the first projection lost | extrude, project | [Projection ambiguity](../../recipes/hybrid/projection-ambiguity.md) |
| Follow the same component through two interventions | partition, align | [Counterfactual twins](../../recipes/hybrid/counterfactual-twins.md) |
| Recover a count from a spatial population | partition, compress | [Crowd to distribution](../../recipes/hybrid/crowd-to-distribution.md) |
| Locate recurrence across registered floor plans | stack, expand, compress | [Space–time accordion](../../recipes/hybrid/space-time-accordion.md) |

**Before building**, fill the ten prompts on the chosen card. Name the source
key and its endpoint. If one key branches, qualify it with the scenario. If
many keys aggregate, retain membership. Keep order, orientation, landmarks and
one accent stable; never match by screen proximity. Show essential descriptions,
labels, denominators and values in HTML/SVG. A 2D conclusion is a different
reading task, **not** a WebGL fallback.

## One presenter graph

The [semantic bridge](../../skills/cracktro/art-direction.md) binds SVG IDs to
spatial cast IDs and compiles phases to StepRise. Try [Risk front](../../skills/cracktro/art-direction/studies.md)
for an actual SVG → WebGL2 → SVG handoff rather than a simulated flat camera.

Record the usual [spatial decision, camera sentence and still](../../skills/cracktro/cracktro3d-storytelling.md).
In the selected visual and slide, pair the scene technique with one transition:

```text
techniques: 3d:planar-spatial-morph, hybrid:projection-ambiguity
composition: sequential
animation: staged-transition
```

The first ID describes the spatial view; the second describes the correspondence.
Write the keys and the direct-2D objection in the concept rationale. Make each
numbered phase a presenter step in the existing [animation graph](../../skills/cracktro/animation-graph.md#let-the-presenter-set-the-pace).
The [runnable profile](../../skills/cracktro/cracktro3d/recipes/planar-spatial-morph.md)
uses `stepper(3)` and one `StepRise` with `count: 3`. `--reveal-1` changes
view, `--reveal-2` changes the encoding, `--reveal-3` changes view again.
Cards abbreviate `--reveal-2` as `-2` and so on. CSS and the `scene3D`
update hook read the **same** sample. Derive the whole pose from
the immutable source and current channels. No second clock, idle orbit, CSS
transition, independent tween or accumulated deltas.

Rapid presses can overlap channel ramps. For a move → encode → move sequence,
sum the three normalized samples and clamp successive unit intervals, as in
the profile. This keeps the camera fixed during encoding even if Next is
pressed twice. Back removes the corresponding reveal; compute the prior pose
rather than undoing mutations. Use the same phase boundaries for HTML visibility
and accessible descriptions. Keep each presenter hold still. With Q motion off
or reduced motion, snap to the same endpoints. `still()` resolves the last
step, with exact values and a standalone conclusion. Re-enter from either
direction and compare the rendered result with a cold static capture and PDF.

## Measure hybrids separately

Before reviewing implementations, list eligible **band IDs**: a named flat
source, a relationship hidden by that projection and a distinct, useful flat
resolution. Reject ordinary comparisons, decorative motion and scenes with
no correspondence task. Keep eligible bands even if the agent chooses 2D.
Use `story/check.mjs --visuals --json` → `frequency.techniques` to find
`hybrid:` slides; join their IDs to bands. Never infer eligibility from a tag.

| Measure | Record |
|---|---|
| Adoption | Distinct eligible bands with a hybrid / eligible bands. Count each band once. Report uses outside the set separately. |
| Resolution | Hybrids ending in a readable 2D answer with exact values or relationships / all shipped hybrids. Inspect export, not just metadata. |
| Identity | Count transitions with a missing, duplicated or reassigned key or wrong bin membership. Check forward, Back, interrupted and reduced paths. |
| Camera | Count transitions with any change to position, target, zoom or projection while an encoding changes. Sample between holds, including rapid Next. |
| Audience recall | After a distractor, hide the sequence. Ask “Which original mark became this one, and what did depth explain?” Score both answers against a key fixed beforehand. Report correct / attempted separately for hybrid and matched flat controls, with sample sizes. |
| Agent reasoning | Preserve the explanation verbatim. Count those naming both the hidden relationship and what direct 2D would lose / hybrid proposals. “More engaging” is not a reason. |

Report raw counts, denominators and percentages; use **not measured** for
missing observations or empty denominators. Do not substitute reviewer
preference, agent recall or ordinary 3D adoption for audience recall. See the
[initial audit](../../skills/cracktro/cracktro3d/evaluation.md#hybrid-audit)
and [research limits](../../skills/cracktro/cracktro3d/references.md#storytelling-evidence).
