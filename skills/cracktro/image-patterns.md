# Image patterns

Search by job, composition, subject or failure. From the skill directory:

```sh
rg -i 'reveal|detail|zoom' image-patterns.md
rg -i 'interactive|simulation|model' image-patterns.md
```

Each row is one recipe. Use its ID in the [shot list](images.md#plan-the-route).
Generation describes **only** what could be commissioned if permitted, not
an instruction to invoke a tool. Approved existing assets, native drawing
and no image remain options. Keep all labels and data live; reserve the
AI disclosure area on every generated or AI-edited layer.

## Open, explain or pause

| ID · pattern | Purpose | Composition | Generation direction | Example | Failure → repair |
|---|---|---|---|---|---|
| `establishing` · cinematic full-bleed | Establish place and stakes before detail | Wide cover; subject on one third, title on quiet opposite side | One light source, long sight line into the scene, calm copy zone | Empty depot just before the night shift | Impressive skyline says nothing → move to the actual handoff gate |
| `split` · editorial split | Connect a claim with its subject | Asymmetric columns, headline aligned with subject, gaze inward | Portrait crop with breathing room toward the gutter | A frayed belt beside “Where does work stall?” | Tiny explanatory copy squeezed by art → narrow the picture or drop it |
| `object` · transparent isolated object | Give a concept a memorable physical token | Single cutout at useful scale on native surface; no enclosing card | True alpha, clean edges, believable contact, no painted backdrop | A sealed parcel returns wherever ownership changes | Fake checkerboard or fringe on dark → inspect alpha on both schemes; use SVG instead |
| `transition` · atmospheric band transition | Signal a change of time or register and let readers rest | Reuse a landmark, simplify its silhouette, leave space for the new question | Same camera, softer light and less detail, no new plot point | Depot at dawn between shifts | Wallpaper between every slide → keep only the meaningful boundary |
| `analogy` · visual metaphor | Make an abstract relation concrete | One familiar physical relation; align live terms with its parts | Show the constraint, not a generic emblem for the topic | A wide funnel feeding one narrow opening for limited throughput | Suggests loss rather than delay → show retained work or change metaphor; state the limit |

## Inspect and compare

| ID · pattern | Purpose | Composition | Generation direction | Example | Failure → repair |
|---|---|---|---|---|---|
| `section` · technical cutaway | Reveal an otherwise hidden mechanism | Expose one plane; aligned leader lines outside the silhouette | Reference-checked shell only; author functional paths in SVG | Roller cross-section with live direction arrows | Physically impossible joins → replace with a verified line drawing |
| `witness` · annotated photograph | Locate evidence in its original context | Contain the authentic frame, cite it, then reveal a native outline | **Do not generate or retouch the evidence**; source a permitted original | Inspector's photo with a pointer to the worn edge | Pointer obscures the defect → move the label into the margin |
| `pair` · matched comparison | Isolate one consequential difference | Same scale, position, light and crop; aligned captions and units | Reuse one plate for conceptual variants; only originals for observed before/after | Same gate with one versus two live lanes | Perspective makes the second larger → lock the viewpoint and align baselines |
| `detail` · detail zoom and revelation | Locate a small clue without losing the whole | Overview, locator, then a crop from the same source; keep a small map | Request enough true resolution in the master; never invent missing detail | Follow the diagonal seam to a snag | Zoom implies nonexistent precision → recapture or show a labelled schematic |
| `sequence` · sequential storytelling | Track an actor through events | Matched panels or stepped shots, same travel direction and recurring cue | Keep props and camera side fixed, vary one action per shot | Parcel arrives, waits, crosses | Subject changes identity → reuse one cutout over separate plates |
| `transform` · progressive transformation | Explain what persists through a change | Register origin and end state on one anchor; reveal intermediate states, hold result | Keep material fixed; use native masks or geometry for exact changes | Flat carton folds around a load, seam stays visible | Morph invents intermediate states → use discrete verified stages instead |

## Build a world

| ID · pattern | Purpose | Composition | Generation direction | Example | Failure → repair |
|---|---|---|---|---|---|
| `layers` · layered foreground/background | Separate context from action | Quiet rear plate, live action plane, sparse edge framing | Separate matching perspective and lighting; transparent foreground only where needed | Static warehouse behind moving SVG parcels | Parallax hides a count or badge → remove foreground and freeze camera |
| `miniature` · physical miniature world | Give an entire system a readable geography | Oblique tabletop, stable landmark, few connected stations | Tactile materials, broad paths, no painted actors or readouts | Paper sorting hall with three work areas | Toy detail dominates or trivializes harm → simplify to plan view |
| `diorama` · interactive diorama | Let readers inspect one part at a time | Fixed scene, native focusable targets, adjacent explanation and reset | Distinct silhouettes and clear hit regions, no fake buttons | Select a gate to inspect its service rule | Hover-only mystery hunt → visible numbered controls and keyboard path |
| `simulation-stage` · simulation environment | Compare computed consequences in context | Stable ground plane, live entities and instruments; pair runs on identical bounds | Empty scenery with clear movement lanes; no baked queues, outcomes or arrows | Double one service rate and observe the next backlog | Artwork dictates the outcome → run the model without the plate and compare readouts |

An interactive picture is not necessarily a simulation. See
[living metaphors](metaphors.md) for rules and observables and
[interaction design](interaction-design.md) for the audience path.

## Choose an art direction

These visual languages are independent of the pattern. Choose by subject
and audience, not by fashion. Translate the choice into concrete constraints
in the [brief](images.md#direct-the-shot), not a list of style names.
Apply the [medium rule](images.md#choose-the-medium) first: draw geometric
styles such as technical drawings and isometric diagrams in SVG. A style
in this table is not a prompt to generate raster artwork.

| Language | Good fit | Direction and boundary |
|---|---|---|
| Editorial illustration | A surprising argument | Compress the tension into one visual pun with a bold silhouette; no collage of keywords. |
| Authentic documentary | A witnessed place, artifact or event | Source the actual photograph, preserve context and credit; never prompt for documentary proof. |
| Technical drawing | Parts, interfaces and maintenance | Consistent line weights, orthographic view, native dimensions; verify assembly. |
| Architectural | Space, circulation and constraints | Plan or section, coherent vanishing points and recognizable scale; avoid decorative buildings. |
| Physical miniature | A small system seen as a whole | Model-board edges, matte materials and directional shadows; no false depth-of-field on important parts. |
| Paper collage | Contrasting voices or fragments | A few cut edges and one paper grain; verify rights for every piece. |
| Swiss modernism | An editorial claim with exact typographic hierarchy | Asymmetric grid, generous white space, one accent and live type; avoid decorative rules. |
| Isometric | Connected modules | Parallel axes and aligned footprints; don't encode quantitative differences in apparent volume. |
| Retro technical | A historical analogy or instrument | Restrained drafting texture, simple strokes and live legends; don't counterfeit an archival document. |
| Scientific illustration | Structure at an unfamiliar scale | Expert-checked geometry, neutral field and explicit simplifications; no invented observations or scale bars. |
| Restrained pixel / demoscene | A playful transition or computing heritage | Deliberate pixel grid and limited palette; keep text crisp, avoid flashing and provide a still. |
| Conceptual abstract | An invisible relation | One repeatable shape rule for the idea; don't imply a measured distribution with arbitrary dots. |
