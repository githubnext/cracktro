---
keywords: image direction, shot composition, SVG, raster, photography, framing
---

# Image direction

For each shot, name what readers would miss in the best image-free version.
Recompose or leave space empty rather than adding filler.

| Decision | Guide |
|---|---|
| Which scene, which shot, why now? | [Plan the route](#plan-the-route), [searchable image patterns](image-patterns.md) |
| Can we use this file and how will readers know its origin? | [Content rules](content-rules.md), [image assets](image-assets.md) |
| Can we commission or edit an illustration? | [Optional generation](image-generation.md); `imageGeneration: off` disables slide generation, edits and branded tools. [Social thumbnails](setup-layout.md#favicon-and-social-card) use `thumbnailGeneration` instead. |
| How do we know the result works? | [Image quality](image-quality.md), [research and production references](https://github.com/githubnext/cracktro/blob/main/docs/references.md#image-direction) |

## Choose the medium

**Draw shapes, lines and paths in native SVG**, including diagrams, icons,
schematics, flat illustrations and isometric layouts. Never generate
vector-style bitmaps or wrap them in SVG. Reserve raster for photos and
realistic renderings needing light, texture or physical detail. In hybrids,
use realistic settings, SVG mechanisms and live labels.

Compare native, image-led and hybrid thumbnails with the real headline
at audience size. Check first focus and next action.

| The audience needs to… | Prefer | Reject |
|---|---|---|
| Recognize what really happened or inspect a specific artifact | Authorized original photograph, capture or facsimile with source, date, context and a faithful detail | Generated substitutes, reconstructed UI, cropped-away qualifiers or edits passed off as documentary |
| Read a number, compare populations, trace a dependency or inspect code | Live text, chart, diagram, code or table with inspectable evidence | Rasterized slide, invented axes, a photograph whose perspective implies magnitude |
| Picture a setting, feel a change of scale or recognize a recurring object | A realistic rendering, licensed photograph or SVG silhouette; reuse an approved asset when it fits | Generic stock mood, unrelated scenery, decorative faces competing with the claim |
| Understand an invisible mechanism | An explanatory cutaway checked against sources, with live labels and paths; often SVG alone | Plausible-looking machinery with invented connections |
| Predict, intervene and compare consequences | An executable [model](metaphors.md) with a quiet environment and native entities, controls and readouts | A sequence of painted outcomes pretending to compute |
| Pause, decide, hear a difficult line or recall the conclusion | Deliberate stillness, whitespace and live typography | A new visual puzzle at the moment of synthesis |

**Source and function are independent.** An authentic picture can be merely
decorative. Generated and AI-edited imagery is illustration, not evidence of
an event, result, person, location or product state. Keep the distinction
visible even when an adjacent figure is measured. Use accurate native geometry
for anything the audience could count, measure or interpret causally. A source
badge is not a citation; an AI disclosure is not a synthetic-data label.

## Design for the reader

Pair narration with a visual relationship, not a transcript. Remove distractions,
cue the relevant part and place its label beside it on the same step. Keep
accessible captions and reading text. Split complex processes into pausable
steps. Test preference and learning separately.
See [learning evidence](https://github.com/githubnext/cracktro/blob/main/docs/references.md#image-direction).
Treat these as heuristics, not measured effects:

- **Framing.** Show the consequence; name the question. Try juxtaposition,
  a part for the whole or a literal view against an analogy. Check crop,
  angle and emotion for false urgency (a crisis photo), implied causation
  by adjacency or hidden comparisons.
- **Hierarchy.** Check thumbnail focus and the path to the explanation.
  Group related items, separate competing groups with space and reserve
  similarity for like roles. Avoid alignments implying false links.
- **Color and type.** Borrow a restrained band hue without changing status
  or comparison colors. Reinforce meaning with shapes or words. Match type
  weight to image density and fit the longest line. Reduce competing art's
  contrast or size before enlarging type.

## Plan the route

Before commissioning, add shots and image-free beats to the private
[adventure plan](adventure.md), not slide metadata. No image quota.

1. **Deck.** Tie one visual premise to the thesis. Specify medium,
   skin-matched palette, light direction, material, viewpoint, recurring
   subject, realism and exclusions. Use one approved key image for continuity
   instead of changing style per slide.
2. **Band.** Sketch one strip: establishing view, detail, explanatory diagram,
   investigation, return and rest as needed. Vary scale and pace with the
   question. Keep landmark, camera side and travel direction stable.
   Revisit frames once readers know what to inspect. Cut prediction spoilers.
3. **Scene.** Brief the [producer](child-sessions-handoff.md#image-handoff)
   with slide ID, audience task, image role, pattern ID, asset ID or sourcing
   plan, placement, focus, protected detail, copy zone, native layers, step
   changes, alternative text, provenance/disclosure, fallback and acceptance
   test. Separate what stays invariant from what may change. Agree the crop
   before making expensive art.
4. **Review.** Inspect the integrated strip and then each image in context.
   Remove or swap the image: does orientation, explanation, emotional
   specificity or recall of the argument actually suffer? Ask a fresh
   reader to identify the subject and distinguish observation from analogy.
   A striking picture recalled instead of the point is a reason to revise.

### Worked direction: an alternative night shift

Compare the [Night Shift example](images/examples/index.html), which uses
a paper miniature and a red chute, with this different proposal for a
related question. Choose one direction; don't mix their continuity cues.

“Why does the queue move when we speed up sorting?” A parcel depot gives
the audience a familiar route. Use a realistic scale model, amber light from
upper left, a blue parcel with one diagonal seam, left-to-right travel and
the same two gates. Avoid branding, people, speed lines and painted queues.

| Beat | Shot and action | Test |
|---|---|---|
| Orient | `establishing` wide depot. Title left; gates right. No answer yet. | Can readers locate the route without guessing its capacity? |
| Anticipate | `detail` on the seam at the second gate. Name the gates in DOM. | Is this recognizably the same parcel? |
| Explain | Drop the image. Align two SVG service stages with the remembered route. | Can readers identify which rate changes? |
| Experiment | `simulation-stage` with quiet scenery. Run both conditions from the same baseline; draw queues from model state. | Does the queue move even with the art removed? |
| Close | Hold the two measured or simulated readouts in live type; no new object. | Can readers explain the constraint in another setting? |

If the depot is unavailable, use the two live gate shapes throughout. Preserve
the question, comparison, landmark and accessible route. Never replace a
missing original with a convincing imitation.

## Direct the shot

**Hero concept → brief → prompt.** Compare concepts, not colorways.
For “Where does work stall?”, rehearse the opening against an empty
depot at human scale, an extreme close-up of a caught seam and a diagram
of two unequal gates. Choose for the next question, truthfulness, legibility
and reuse. Record the winner and reasons for rejection. Pick a
[visual language](image-patterns.md#choose-an-art-direction) and block out
live layers before prompting, if appropriate. No variant quota.

Specify frame size and composition, not “cinematic, beautiful, 4K”:

> **Purpose:** locate the handoff, not its outcome. **Plate:** wide 16:9
> realistic rendering of an empty model parcel depot at night, eye level across the
> belt. Two matte gates, the second at 72% width, linked by a clear path.
> Brushed metal rollers, amber lamp high left. Leave the left 40% quiet for
> live copy and the upper right clear for disclosure. No labels, numbers,
> signs, logos, parcels, people or arrows. **Return shot:** retain gate
> silhouettes, lighting and camera side; move closer to the second gate.

Check the actual output against the brief. Reject extra doors, mirrored
travel, false text, accidental symbols and inconsistent perspective. Prefer
another crop of the same source over redrawing a subject that must match.
Do not send confidential material to a provider. Follow the
[generation workflow](image-generation.md) only when authorized.

### Corporate safety and AI disclosure

Check rights, brand rules, consent, audience and distribution before using
references or publishing. Inspect backgrounds, reflections, signs, screens,
metadata and uniforms for private details or implied endorsements. Don't
invent employees, customers, incidents, testimonials or product behavior.
Check portrayal for stereotypes, exclusion and inappropriate levity. Use
approved marks as supplied, never generated logos or mascot imitations.
If uncertain, choose a neutral object or native diagram.

For generated **and AI-edited** slide assets, keep the runtime's **Made by AI**
label visible on the image at every use, including slide thumbnails and exports.
Reserve the upper right for it; the minimum frame is 196 × 56 stage pixels.
Never paint it into the asset, cover it, move it to notes or let a crop
remove it. Verify the [source record](image-assets.md) separately. Standalone
[social cards](setup-layout.md#favicon-and-social-card) have no runtime: include
**Made with AI** in the card composition if using AI-generated or AI-edited art.

### Anti-slop edit

Reject default robots, circuit brains, holograms, neon cityscapes, bloom,
floating particles, glossy plastic and stock handshakes. Replace the
keyword cliché with a concrete object under the actual constraint. Check
for automatic symmetry, centered subjects fighting the title, clutter,
repeated motifs without progression, broken anatomy, nonsense technical
details, generated text, stray marks and watermarks. Inspect edges and
small parts at full resolution, then the silhouette at thumbnail size.
If the same picture could sell an unrelated talk, redirect or cut it.

## Frame and layer

Reserve live headline, explanation, controls and toolbar first. Isolate
silhouette; direct gaze/motion inward. Crop boundaries, never action contact
point. Keep key details clear of copy and disclosures. Conflict → split frame.

Inside a slide's `build`, with `depot` in the [local manifest](image-assets.md)
as in the [editorial split](images/examples/deck/bottleneck.js):

```js
const plate = window.CracktroDeck.image("depot", {
  width: 960, height: 720, fit: "cover",
  crop: [0.2, 0, 0.8, 1], focal: [0.72, 0.5],
  safe: [0.56, 0.36, 0.24, 0.34],
});
const scene = h("div", { class: "depot-scene" }, plate);
```

The result is an `HTMLElement`. Frame dimensions are stage pixels. Omit one
edge to infer it from the crop's aspect, or both for the native crop size. Points
and `[x, y, width, height]` rectangles are normalized to the original
source, from top left. `crop` selects a region; `cover` fills the frame
and may trim it around `focal`. `safe` protects subject detail from cropping,
**not** from overlays. Use `contain` to retain the whole selected region
without distortion; plan the exposed margins. Keep the frame and its
disclosure intact. Check every use if a source changes.

- **Back to front:** quiet plate, native geometry or moving entities, live
  annotations, controls. Keep the disclosure clear throughout. Don't flatten
  the scene into one image. Anchor callouts to the rendered crop, not the
  uncropped file. Check endpoints after any fit or size change.
- **Copy:** keep text editable and selectable. Prefer a separate column or
  opaque theme surface. A gradient or shadow is not a contrast guarantee.
  Inspect the brightest and darkest pixels behind every line in both schemes.
- **Motion:** use steps to shift attention, not perpetual drift. Hold the
  context still while state changes. Preserve orientation when moving to
  detail; support reverse, re-entry, reduced motion and a meaningful still.
  Never require motion to identify what changed.
- **Access:** manifest images require nonblank alt. Describe the relevant
  relationship, not the prompt; omit purely redundant art. Keep provenance
  accessible. Give complex material a live explanation and a reading-view
  equivalent. Inspect [all delivery paths](image-quality.md), including
  print and offline, before accepting the shot.
