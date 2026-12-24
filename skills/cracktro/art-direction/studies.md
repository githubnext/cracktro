---
keywords: art direction, visual studies, art-debug, projected bounds, focal rank
---

# Where the line breaks

Run `node skills/cracktro/serve.mjs --dir skills/cracktro/art-direction --serve skills/cracktro --port 0`.
Append `?art-debug` to see projected bounds, focal rank and reserved areas.
See [descriptions](studies.js), [native marks and adapters](deck.js) and
[catalog](catalog.md). These are synthetic examples, not measured observations.

The shared motif is notched strata, with paired ticks as secondary rhythm.
Repeat it in column breaks, the gate, the striped obstruction and the two
folio rules. No gloss. Keep the diagrams separable from the HTML answer.

| Card | Flat alternative and reason | Stage → resolve |
| --- | --- | --- |
| `#loading-bay` / technical ink | A row gives the count; peeling shows the queue concealed by the building. | Establish the lane, lift the roof, count five against one opening. The jobs are a single family. |
| `#risk-front` / data topographic | A profile alone loses the plan correspondence. Follow D through a tilt, then change height without changing view. | Seven keyed SVG strips → seven spatial marks → seven native columns. D exceeds 4 m; E only meets it. Compare the [same-renderer control](../cracktro3d/recipes/deck/planar-spatial-morph.js). |
| `#crowd` / editorial toon | **Stay 2D.** Depth would hide the denominator. | Keep sixteen keyed dots, group by choice, then read 3 / 8 / 5 at one baseline. Membership survives sorting. |
| `#incident` / atmospheric depth | A plan shows clearance; the oblique opening establishes what lies across the road. | Keep the endpoints, turn overhead, clear the hazard. The striped barrier explains the obstruction without haze or color. |

## Evidence, not approval

Run `node --test --test-concurrency=1 skills/cracktro/engine/art-direction.*test.mjs`.
Set `ART_CAPTURES` to an output directory to save all thirteen holds. The
performance probe observes distinct non-endpoint StepRise updates at 1920×1080,
not idle rAF. Peak indexed submissions and instance uploads for these studies,
and moving samples/s by step, on headless Chromium with software WebGL and
GPU compositing disabled:

| Card | Calls | Triangles | Instances | Dynamic bytes | Moving FPS |
| --- | ---: | ---: | ---: | ---: | --- |
| Bay | 6 | 120 | 5 | 380 | 59.9 / 60.2 |
| Risk | 8 | 96 | 0 | 0 | 59.0 / 60.0 / 59.9 |
| Crowd | 0 | 0 | 0 | 0 | 60.1 / 60.0 |
| Incident | 6 | 536 | 0 | 0 | 60.1 / 60.1 |

Do not extrapolate these numbers to other compositors. With SwiftShader also
compositing the page, stalls dropped some first moves below 30 FPS on this
host. Repeat on presentation hardware. A fresh visual review of the initial
captures prompted a real gate opening, removal of the detached roof and stray
chevrons, and fixed strip lettering and threshold alignment during extrusion.
The reviewer rechecked all thirteen revised holds and reported no remaining
material visual issues.
The [pilot](pilot/results.md) measures a separate set of storyboards.
