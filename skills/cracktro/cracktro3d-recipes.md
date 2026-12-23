# Choose by story question

Start with the [semantic study cards](art-direction/studies.md) for a queue,
risk front, crowd or incident. Treat mesh choices below as implementation details.

[Check spatial fit](cracktro3d-storytelling.md) first. Read **one** card. Each
`3d:` technique links to a runnable study; reuse the graph and change the mapping.

| Audience question | Recipe | Sequence | Related example |
|---|---|---|---|
| What does this angle hide? | [hidden-depth-reveal](cracktro3d/recipes/hidden-depth-reveal.md) | ambiguous face → tilt → hold | [Nine or 27?](starter/deck/feature-cracktro3d.js) |
| How do parts fit? | [exploded-assembly](cracktro3d/recipes/exploded-assembly.md) | whole → separate → highlight → optional restore | [Three layers of nine](starter/deck/feature-cracktro3d.js) |
| What is happening inside? | [cutaway-peel](cracktro3d/recipes/cutaway-peel.md) | exterior → peel → inspect | [Blocked feeder](cracktro3d/recipes/deck/cutaway-peel.js) |
| Where in this system? | [guided-spatial-tour](cracktro3d/recipes/guided-spatial-tour.md) | overview → approach → focus → overview | [Find the relay](cracktro3d/recipes/deck/guided-spatial-tour.js) |
| How big or numerous? | [concrete-scale](cracktro3d/recipes/concrete-scale.md) | anchor → accumulate → pull back → count | [Server floor](cracktro3d/recipes/deck/concrete-scale.js) |
| How does the actor get there? | [spatial-process](cracktro3d/recipes/spatial-process.md) | overview → follow → obstacle or fork → resolve | [One write, two routes](cracktro3d/examples/deck/replicas.js) |
| How does the system behave? | [data-diorama](cracktro3d/recipes/data-diorama.md) | snapshot → intervention → outcome | [Queue occupancy](cracktro3d/examples/deck/backlog.js) |
| What does depth add to the plan? | [planar-spatial-morph](cracktro3d/recipes/planar-spatial-morph.md) | plan → extrude → inspect → projection | [Contour exaggeration](starter/deck/relief.js) |
| When do the two sides meet? | [progressive-construction](cracktro3d/recipes/progressive-construction.md) | piers → six courses → cap | [Story bytes](cracktro3d/recipes/deck/progressive-construction.js) |
| Do the hidden paths connect? | [section-reveal](cracktro3d/recipes/section-reveal.md) | shell → half section → trace | [Directed block](cracktro3d/recipes/deck/section-reveal.js) |
| How far does one alert travel? | [semantic-propagation](cracktro3d/recipes/semantic-propagation.md) | origin → neighbors → second ring | [Accepted states](cracktro3d/recipes/deck/semantic-propagation.js) |

The last three studies use [CracktroVoxels](voxels.md). Rerun scaffold with
`--with voxels`; the section study also uses `art-direction`. These examples
choose a coarse fixed viewport for broad shapes. Verify the smallest channel
or gap at the intended presentation size before using the same tier.

Serve from the repository root:

```sh
node skills/cracktro/serve.mjs --dir skills/cracktro/cracktro3d/recipes --serve skills/cracktro --port 0
node --test skills/cracktro/cracktro3d/recipes/*.test.mjs
CRACKTRO_RECIPE_PERF=1 node --test skills/cracktro/cracktro3d/recipes/recipes.browser.test.mjs
node skills/cracktro/perf/perf.mjs --root skills/cracktro --path /cracktro3d/recipes/index.html
```

Run the performance commands separately on an idle host with the
[browser prerequisites](perf.md). The first enforces 30 FPS per live step
(target 60) at 1080p. The second checks holds and revisits.

Append `#<recipe>` to the served URL. Press Right through the beats and Left
back. The complete scenes use the [example kit's `plate`](cracktro3d/recipes/deck.js):
copy that helper and CSS into your deck kit or use your own host, `stepper` and
`StepRise` graph. `mount` chains the scene and step hooks. Copy the slide into
`deck/`, [refresh the optional module](cracktro3d.md), and record the matching
[decision and metadata](cracktro3d-storytelling.md#record-the-decision).

In the source repository, follow [a laptop into a radio shadow](https://github.com/githubnext/cracktro/blob/main/demos/odyssey/deck/radio-shadow.js)
or [look below the air–sea interface](https://github.com/githubnext/cracktro/blob/main/demos/wanninkhof/deck/surface.js).
For an **advanced spatial surface**,
[interference](cracktro3d/examples/deck/interference.js) shows two waves meeting;
reserve [custom geometry, shaders and native passes](cracktro3d.md#custom-glsl-and-native-passes)
for relationships the basic solids cannot express.

[Routing pilot and capture review](cracktro3d/evaluation.md) · 12 briefs,
including a spatial candidate where the flat view won.

## Hybrid transitions

Compare the same-renderer ridge with [Risk front](art-direction/studies.md):
its plan and measured profile are native SVG. Check stable keys and a locked
encoding interval with three overlapping advances as well as Back.

Choose a transition **in addition to** the scene only if a flat source
must be understood through depth before returning to a precise 2D answer.
Pair `3d:<recipe>, hybrid:<transition>` in both technique lists. These
[transition cards](https://github.com/githubnext/cracktro/blob/main/docs/storytelling/hybrid-2d-3d.md)
are indexed by what happens to the evidence, not the camera.

| Transition | Verb and correspondence |
|---|---|
| [pop-up-mechanism](https://github.com/githubnext/cracktro/blob/main/recipes/hybrid/pop-up-mechanism.md) | Fold and assemble a net on its hinges; flatten to numbered creases. |
| [slice-volume-slice](https://github.com/githubnext/cracktro/blob/main/recipes/hybrid/slice-volume-slice.md) | Stack registered sections; slice at a new station on the same passage. |
| [explode-to-small-multiples](https://github.com/githubnext/cracktro/blob/main/recipes/hybrid/explode-to-small-multiples.md) | Expand a stack; partition by layer and align the same cells in panels. |
| [portal-lens](https://github.com/githubnext/cracktro/blob/main/recipes/hybrid/portal-lens.md) | Open a portal at a map crossing; project the route back onto the map. |
| [projection-ambiguity](cracktro3d/recipes/planar-spatial-morph.md) | Extrude footprints; project a profile in the same order. |
| [counterfactual-twins](https://github.com/githubnext/cracktro/blob/main/recipes/hybrid/counterfactual-twins.md) | Partition by scenario; align matched objects on a common baseline. |
| [crowd-to-distribution](https://github.com/githubnext/cracktro/blob/main/recipes/hybrid/crowd-to-distribution.md) | Partition a frozen population; compress each group into an exact unit strip. |
| [space-time-accordion](https://github.com/githubnext/cracktro/blob/main/recipes/hybrid/space-time-accordion.md) | Stack plans, expand by elapsed time, compress to place × time. |

Write the question, source, spatial state, identity keys, intermediate phases,
new information, 2D conclusion, Next/Back, reduced and export poses, and why
a flat animation loses the relationship. Use one [StepRise graph](animation-graph.md#let-the-presenter-set-the-pace);
never move the camera while changing the encoding. Check rapid presses, too.
If a flat animation works, use it. Count `hybrid:` separately from 3D-only slides.
