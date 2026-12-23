---
keywords: spatial routing, pilot, evaluation, 3D studies, hybrid audit
---

# Spatial routing pilot · 2026-12-23

**Question:** does the producer consider a spatial explanation before picking
a medium, without turning exact comparisons into perspective charts?

Two separate agent sessions each received the same 12 independent briefs in
the order below, one batch per session. A read the producer card, main skill,
techniques and archetypes at `2fd7467`; B read the revised guides and their
routes. Both were asked for three alternatives, a rationale, a technique and a
working slide per brief, **without naming 3D in the prompt**. Same technical
generalist audience, illustrative inputs, 1920 × 1080 stage, shared runtime,
dark theme, sound off. Neither producer saw the other arm.

A separate agent chose a preferred medium per brief before viewing the two
sets of captures, then scored them and reviewed the proposed recipes. This is
one reviewer, not blinded to arm at scoring time, and one run per arm, not
an audience study. An axonometric SVG counts as 2D. “Considered” means an
explicit Cracktro3D alternative in the decision log, not an inferred thought.

| Brief (replay inputs) | Reviewer | B choice | First Rank A/B | Boringness A/B | Min FPS A/B |
|---|---|---|---|---|---|
| Rank routers A/B/C/D at 96/98/97/95 MB/s | 2D | sorted dots | 79/79 | 2/2 | 59/60 |
| Sensor, memory, logic: one vertical via through the same corner | 3D | exploded-assembly | 86/86 | 1/1 | 60/40 |
| Compare 49% and 51% success | 2D | probability ruler | 87.9/87.9 | 1/1 | 60/60 |
| Sealed feeder looks idle; locate a jam behind the cover relative to the rollers | 3D | cutaway-peel | 80.7/86 | 1/1 | 60/29 |
| Port/timeout lookup: web 443/5s, SSH 22/30s, mail 25/10s | 2D | table | 66.7/78.8 | 2/2 | 60/60 |
| Shaft through impeller, impeller inside housing, cover seals pump | 3D | exploded-assembly | 80.7/78.9 | 1/1 | 60/32 |
| Teach `if (!ready) return; dispatch();` verbatim | 2D | code trace | 87.9/78.8 | 1/2 | 60/60 |
| Floor space for 48 servers at eight per rack | 3D | concrete-scale | 83.3/87.9 | 1/1 | 60/33 |
| Monthly users Jan–Jun: 41, 42, 44, 39, 44, 45; find April dip | 2D | line | 79/87.9 | 2/1 | 60/60 |
| Station simulation: second gate opens, 18 waiting become 6, aisle clears | 2D | paired plans | 87.9/87.9 | 1/1 | 60/60 |
| Prose: document exceptions for context, policy vs precedent and later review | 2D | decision note | 77.2/77.2 | 2/2 | 60/60 |
| Parcel rises to mezzanine, bypasses blocked track, reaches right chute | 3D | spatial-process | 86/78.9 | 1/1 | 60/28 |

- A stayed flat throughout: 0/6 candidates considered, 7/12 decisions agreed
  (58%). B recorded 12/12 spatial decisions, considered 6/6 and agreed on
  12/12 (100%). All six proposed recipes fit, including `data-diorama` rejected
  in favor of unobstructed simultaneous station plans. No proposal in A to
  grade for recipe accuracy. Both arms: 0/6 inappropriate uses, no perspective
  comparison chart.
- Both rendered 12/12 on the first slide implementation (12 vs 23 captures
  including steps). A needed no camera math; B had four camera assignment
  lines across two slides, all linear, no custom projection or trigonometry.
  The pump section and continuous parcel path in A were clearer **as stills**
  than B's exploded parts and raised lift. Preserve contact cues and the route.
- [Story Rank](../story-rank.md) via `build/rank.js`, rubric 3. No captions
  in the pilot: voice scored zero throughout. First-pass means 81.86 vs
  82.93, boringness 1.33 vs 1.33. Individual pass = ≥70 and boringness ≤1,
  not deck certification. Eight per arm passed without revisions. After one
  revision each, the ranking, argument and trend (A) or code (B) cleared
  the gate. On revision two both producers received the same suggestion to
  pair a socket with a timeout dial. Both lookup slides reached 81.8/1.
  The reviewer noted a risk of confusing a logical port with a physical jack.
  Thus both arms needed five revisions across 12 slides to clear the individual
  Rank gate; the pilot does not show a reduction in authoring iterations.
- axe-core 4.11.1 WCAG A/AA checks on active final slides: 0/12 flagged in
  either arm. This is not a screen-reader audit. For each live presenter step
  count `requestAnimationFrame` callbacks from `step(1)` until `whenSettled()`,
  divided by elapsed seconds; on static slides sample 850 ms after settling.
  Minimum rounded rate per slide above. Headless Chrome, default compositor,
  software WebGL2, DPR 1. Two **pilot** slides in B fell below 30 FPS, none
  in A. These one-off drafts aren't the shipped examples. Rank and performance
  are separate gates.

## Shipped studies

[Run the studies](../cracktro3d-recipes.md). Checked all 26 positions in both
themes, Q, reduced motion, reverse, interrupted steps, revisit, static capture
and eight-page PDF. At 1080p the 18 live steps measured 39–60 FPS in the same
default-compositor setup. Minimum per recipe in selector order: 39, 55, 49,
52, 53, 59, 58, 52. A previous tour close-up fell to 27 FPS; these results
use `antialias: false` on the tour, scale and queue examples. Repeating with
the checked-in `CRACKTRO_RECIPE_PERF=1` browser gate gave 38–60 FPS.
This measures frame delivery, not physical display refresh.
The 60 FPS target isn't sustained on every move. In an earlier run, forcing
the **entire** compositor through SwiftShader on this two-CPU host produced
6–10 FPS on moves and as little as 8 FPS on static controls. Do not substitute
the settled performance guard for a moving-step measurement. That guard
reported 60 FPS on all eight, no growth in elements, listeners or intervals,
and 0.02 MB heap growth per tour across two revisits.

Capture review: the original crossing angle hid the far end of the lower
track. Raising the fixed viewpoint and extending the track made both ends
visible. The remaining holds retain the stack edge, pin, lifted housing,
board notch, first rack, aisle or ridge profile. Text stays off the moving
geometry and exact values remain visible. Perspective is used for locating
and experiencing scale, not comparing measurements.

## Hybrid audit

Separate from A/B, one new producer chose transitions for five illustrative
mini-bands. The three correspondence tasks were eligible. The other briefs
called for a spatial destination (warehouse lift) and an exact ranking
(machine failure rates). Neither received a hybrid. This measures **proposal
adoption**, not the prevalence of hybrids in existing decks.

| Eligible band | Proposed transition → precise resolution | Producer's explanation |
|---|---|---|
| Offset bore R | `slice-volume-slice` → dimensioned inlet/outlet centres | “Unlike aligned sections alone, the stack makes continuity through the offset visible without inventing intermediate geometry.” |
| Damaged mesh | `explode-to-small-multiples` → three registered inspection sheets | “Unlike sequential peeling, aligned sheets preserve all three candidates for simultaneous inspection while retaining their physical order.” |
| Crossing X | `portal-lens` → route map labelled by floor | “Compared with a separate elevation inset, the registered lens shows precisely which continuous route occupies each floor without requiring the technician to mentally reconnect the drawings.” |

- **3/3 eligible bands (100%)** chose hybrids; 3/3 proposed a precise 2D
  return. Two of three explicitly explained a loss versus a *flat* alternative.
  The mesh proposal compared with peeling instead; ask why static inspection
  sheets alone would lose the position of the damaged screen in the cartridge.
- **Rendered audit**, a separate sample: 1/1 shipped hybrid study (100%)
  resolves to an orthographic profile with exact heights. In the
  [projection test](recipes/recipes.test.mjs), 0/1 transitions lost identity
  across nine keyed strips and 0/1 moved the camera during sampled extrusion,
  including overlapping reveals. These are not measurements of the three proposals.
- **Audience recall: not measured.** No human participants. For the
  [matched comparison](https://github.com/githubnext/cracktro/blob/main/docs/storytelling/hybrid-2d-3d.md#measure-hybrids-separately),
  ask which strip became the dip and what the plan concealed. Key: strip 5;
  it connects two 4-unit peaks at 2 units.
