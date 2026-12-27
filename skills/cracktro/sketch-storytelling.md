---
keywords: computational sketches, drawing to explain, sketch storytelling, hand-drawn, thumbnail exploration, storyboard, visual prediction, ink recipes, tonal art maps, suggestive contours
---

# Draw the explanation

Use a sketch when the audience should see **how a thought takes shape**.
“Which valve would you close?” earns a drawing. “What was Tuesday's rate?”
usually earns a labelled point. For lookup, close comparisons, distributions
or quantified uncertainty, prefer a [conventional visualization](visualization-engines.md)
or table. Annotate beside it; never perturb positions, areas or intervals.
See the [Sketch API](sketch.md) and [running examples](sketch/examples/index.html).

## Thumbnail exploration

Before polishing a [style frame](creative-direction.md#preview-and-refine),
draw competing small compositions of the **same question**. These are planning
sketches, not social cards or permission to generate images. Use native marks;
keep private work off the served path. Explore in parallel, before committing
to one framing. Try this synthetic workshop prompt:
“Will matching the inflow empty the tank?”

| Thumbnail | What the audience sees first | What to test |
| --- | --- | --- |
| Literal diagram | Inlet → tank → outlet in profile. | Can you spot a small change against a fixed tick? |
| Visual metaphor | Parcels piling up behind a gate. | Does it clarify accumulation or imply an irrelevant service order? |
| Progressive blackboard | Three arrows in, two out; pair them off. | Can you see the surplus before the equation? |
| Interactive experiment | A valve beside a live level and trace. | Can you change only the outlet and compare at the same tick? |
| Spatial illustration | Cutaway showing the outlet behind the tank. | Does depth expose a real constraint? Reject an invented blockage. |
| Graphic novel panels | Three aligned frames: rising, holding, falling. | Do the labels and direction survive at spread size? |
| Camera movement | Wide plant → outlet detail → same wide view. | Does the close-up explain the lever better than an inset? |

At thumbnail size, check **focal hierarchy** (where do eyes land?),
**silhouette** (recognizable without texture?) and **legibility** (read the
decisive mark). Across frames check **visual continuity** (same valve?),
**narrative progression** (what changed?) and **explanatory value** (what can
you now predict?). Compare with a clean still. Keep the profile for *why*,
resolve to aligned traces for *how much*. Three brushes aren't three concepts.

**Storyboard the winning idea.** P1: hold a half-full tank; three units enter
and two leave per tick. P2: pause for a prediction; raise the outlet to three.
P3: keep camera and tick locked; bracket the unchanged level. P4: try four,
then align the two traces and ask which policy clears a backlog. State the
assumptions: fixed rates, sufficient stock, no overflow during comparison.
The analogy stops at conservation; a tank says nothing about queue order.

**Checkpoints.** Before production, have a fresh Editor compare the strips.
Offer the recommendation and a real alternative when interactive. On autopilot
run the same review, record the choice and trade-off under `Inferred`, not
`Confirmed`, and proceed without a wait. Carry panel IDs, focus, action, cut
and conclusion into the [creative contract](creative-direction.md#hand-off-to-production).
At integrated review compare the actual opening, reveal and callback with
those panels. Rehearse the presenter path even if nobody draws.

## Art direction and skin recipes

Choose one [skin](theme-skins.md) for the talk. These are treatments, not
additional skin IDs. Use [scheme tokens](theme-schemes.md) for paper, ink and
accent; don't place another paper texture over a patterned background.

| Existing skin | Treatment | Leave precise |
| --- | --- | --- |
| `fieldbook` | Pencil construction, pen silhouette, one margin correction. | Source, units and observations. |
| `chalkboard` | Broad chalk strokes, one fresh underline per deduction. | Typeset equations and operators. |
| `workshop` | Marker for the proposed route, highlighter behind the disputed step. | Controls, focus rings and live labels. |
| `blueprint` | Fine ink, light section hatching, one heavy cut edge. | Dimensions, joins and registration marks. |
| `labpaper` | Quiet pen around an exact plot; dashed guess, solid result, direct labels. | Axes, points, intervals and legend. |
| `comics` | Ink a strong silhouette in each panel; let one balloon bridge the gutter. | Balloon text and panel order. |
| `editorial` | Sketchnotes: one outlined noun per beat, marker arrows for verbs. | Live captions and reading order. |
| `technical` treatment on `labpaper` | Engineering notebook: graphite centerlines, pen profile, engraved section and exploded detail. | Dimensions and part IDs. |

Follow [art direction](art-direction.md#drawn-scenes): block in the silhouette
first, subordinate construction to the subject, reserve one accent for the
current question. If a second hatch direction looks like a new category,
remove it. Keep type live; don't simulate handwriting by distorting glyphs.

## Nine narrative recipes

| Move | Example sequence | Avoid |
| --- | --- | --- |
| Build one stroke at a time | Pin two supports → span the gap → add the load where it acts. | Drawing a finished picture in arbitrary path order. |
| Test and correct an assumption | Label a falling line “equal rates drain” → demonstrate a flat trace → cross out “drain” and write “hold”. | Erasing the misconception before showing why it fails. |
| Generate a population from one example | Draw one parcel → repeat once per waiting job → label “9 waiting” and preserve IDs as jobs leave. | Decorative copies that look like extra observations. |
| Predict, reveal, compare and explain | Invite a curve → overlay the labelled result → mark the largest gap → ask why → revise. | Revealing the answer in the title or forcing a drag. |
| Turn the sketch into a running simulation | [Draw a queue](sketch/examples/index.html#architect) → start the worker → add servers → compare jobs finished at the same time. | A canned rise labelled a simulation. |
| Move from intuition to mathematical precision | [Sketch an arch](sketch/examples/index.html#math) → pin feet and crown → replace the outline with `h(x) = x(8 − x)/4` → read 3 m at 2 m. | Measuring the rough drawing or passing a model off as a survey. |
| Bring an engineering notebook into 3D | Outline a pump → [separate the casing](cracktro3d.md) → point to the impeller → reassemble in the original view. | A spinning camera that hides the part. |
| Revisit with new knowledge | Return to the opening tank → ask how to clear a queue → mark the extra outlet capacity now needed. | Replaying the whole build as a recap. |
| Navigate overview and detail | Establish a plant map → [frame one valve](mechanics-spatial.md#design-a-spread) with a locator → return to its marked route. | Irreversible zooms, lost orientation or motion-only navigation. |

For a [living metaphor](metaphors.md#metaphor-pass), verify the rule, seed,
intervention and observable before drawing. Read an accepted snapshot; the
stroke reveals state, never supplies it. Distinguish a reader's guess, a model
run and a sourced observation in words as well as line style. A prediction
against a known series needs no simulation. Don't count it as one.

## Authoring checks

- Can a reader identify what changed and why with the texture removed?
  Ask for a prediction on a new example, not a preference for the artwork.
- Keep stable subject IDs and a seed. Drive the build from one
  [animation graph](animation-graph.md). Check Back, rapid advance, reset,
  direct entry and replay. The same state should not redraw differently.
- Check anchors after resizing, font load, text wrapping and camera changes.
  Never cover evidence or controls. Inspect the projected view, both schemes,
  forced colors and the smallest preview. Thin hatching can turn into a blob.
- Test keyboard, pointer, no input, silent and reduced-motion paths. State
  the result in accessible text. Label a fallback prediction “example”, not
  “your guess”. Inspect Reading and PDF for a complete labelled endpoint,
  not a half-drawn line or an empty prediction field.

## Bibliography and limits

Based on indexed project pages, abstracts and paper excerpts. The applications
are design choices, not results of a Cracktro learning trial. These references
add no runtime dependencies. Use native marks, the slide graph and existing
simulation and 3D engines, not another editor, timeline or gesture interpreter.

| Evidence | Application and boundary |
| --- | --- |
| Dow et al. (2010), [Parallel Prototyping Leads to Better Design Results, More Divergence, and Increased Self-Efficacy](https://hci.stanford.edu/publications/2010/parallel-prototyping/ParallelPrototyping2010-final.pdf) | Parallel web-ad prototypes were more diverse and performed better on study measures. Compare alternatives before polishing; no slide count follows. |
| Lee et al. (2013), [SketchStory: Telling More Engaging Stories with Data through Freeform Sketching](https://www.microsoft.com/en-us/research/publication/sketchstory-telling-engaging-stories-data-freeform-sketching/) | Example icons became data-bound charts. Reported engagement and preference don't establish comprehension or require live gesture recognition. |
| Fiorella & Mayer (2016), [Effects of observing the instructor draw diagrams on learning from multimedia messages](https://eric.ed.gov/?id=EJ1099178) | Transfer varied with presentation and prior knowledge. Coordinate construction with the explanation; video of an instructor is not a stroke animation. |
| Kim, Reinecke & Hullman (2017), [Explaining the Gap: Visualizing One's Predictions Improves Recall and Comprehension of Data](https://www.hullmanlab.northwestern.edu/assets/papers/2017-explaining-the-gap.pdf) | Experiments support eliciting prior beliefs and reflecting on discrepancies in the tasks studied. Prediction alone didn't consistently improve recall. |
| Wood et al. (2012), [Sketchy Rendering for Information Visualization](https://pubmed.ncbi.nlm.nih.gov/26357184/) | Sketchiness impaired relative area judgments. Keep the measured mark clean; annotate beside it. |
| Boukhelifa et al. (2012), [Evaluating Sketchiness as a Visual Variable for the Depiction of Qualitative Uncertainty](https://pubmed.ncbi.nlm.nih.gov/26357186/) | [Line studies](https://ieeexplore.ieee.org/document/6327283) found roughness could convey qualitative uncertainty. Don't imply error by accident or replace a calibrated interval with wobble. |

### Drawing and interaction precedents

- [Rough.js](https://roughjs.com/) separates primitives from stroke and fill.
  Shihn's [How to emulate hand-drawn shapes / Algorithms behind RoughJS](https://shihn.ca/posts/2020/roughjs-algorithms/)
  describes perturbed curves and rotated scanline fills. Vary the finish,
  not the geometry used for measurement or picking.
- [Rough Notation](https://roughnotation.com/) orders annotations and handles
  wrapped lines. Tie emphasis to the target and presenter beat, not a timer.
- [perfect-freehand](https://github.com/steveruizok/perfect-freehand) derives
  pressure-sensitive outlines from points. Preserve input values separately
  from smoothing. [Excalidraw](https://github.com/excalidraw/excalidraw)
  illustrates editable objects and exports; keep scene identity across views.
- Kazi et al. (2014), [Draco: Bringing Life to Illustrations with Kinetic Textures](https://www.research.autodesk.com/publications/draco-bringing-life-to-illustrations-with-kinetic-textures/)
  ([paper](https://doi.org/10.1145/2556288.2556987)): coordinate collections
  with local variation. Moving rain is texture, not a precipitation model.
- Kazi et al. (2014), [Kitty: Sketching Dynamic and Interactive Illustrations](https://www.research.autodesk.com/publications/kitty-sketching-dynamic-and-interactive-illustrations/):
  connect visual parameters through dependencies. Binding marks together
  doesn't validate the causal rule.
- Thorne, Burke & van de Panne (2004), [Motion Doodles: An Interface for Sketching Character Motion](https://www.cs.ubc.ca/~van/papers/doodle.html):
  path and timing can specify an action. Author the motion explicitly;
  never interpret a reader's drawing as executable instructions.

### Technical illustration precedents

- Praun et al. (2001), [Real-Time Hatching](https://gfx.cs.princeton.edu/proj/hatching/):
  **tonal art maps** blend precomputed hatch images with strokes shared
  across tone and mip levels. Inspect zoom and lighting for crawling strokes.
  A procedural hatch pattern is not a tonal art map.
- DeCarlo et al. (2003), [Suggestive Contours for Conveying Shape](https://pixl.cs.princeton.edu/proj/sugcon/):
  interior lines anticipate contours in nearby views; one method tests radial
  curvature zero crossings with a directional condition. This needs reliable
  surface derivatives. A silhouette, crease or depth edge alone doesn't qualify.
- Kalnins et al. (2003), [Coherent Stylized Silhouettes](https://doi.org/10.1145/1201775.882355):
  propagate stroke parameterization between frames. Inspect silhouettes as
  they split and merge; a stable random seed alone can't track correspondence.
