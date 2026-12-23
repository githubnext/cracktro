---
keywords: storyboard, pilot, counterbalanced, art direction, study results
---

# Counterbalanced storyboard pilot — partial, not accepted

Two independent agent authors received the [same briefs](briefs.json). One
used the [baseline](control.json) `5cb4f36` instructions in ascending order;
one used the [role-first router and catalog](directed.json) in descending order. Both returned designs and
drawable 720×320 endpoint marks, not full decks. A third agent saw only the
rendered pairs on the same background, six directed on each side. The order
counterbalances brief position and side, **not** author effects. No human
audience participated. This is not a comprehension or recall experiment.

For replication render `marks` in array order on `#102034` in a 720×320
viewBox. The tuples use `line x1 y1 x2 y2 stroke width`, `rect x y w h fill`,
`circle cx cy r fill`, `path d fill stroke width` and middle-anchored
`text x y value fill size` (sans-serif). Match by numeric ID, not file position.

| Design outcome | Baseline | Directed |
| --- | ---: | ---: |
| Flat / spatial / hybrid | 6 / 3 / 3 | 7 / 2 / 3 |
| Unnecessary depth on flat-only briefs 1,4,5,7,9,10 | 0 | 0 |
| Named roles / resolved edges | 48 / 40 of 40 | 63 / 57 of 57 |
| First-pass drawable storyboards; median repairs | 12/12; 0 | 12/12; 0 |
| Direct primitive choices / native pass requests | 12/12 / 0 | 0/12 / 0 |
| Unique reported eight-field fingerprints | 12 | 12 |

The only medium difference was the bridge detour (6), drawn as a section
instead of navigating depth. Primitive choices are author declarations; both
arms still used SVG primitives for the endpoint artifact. All proposals avoided
native passes, **not** proof of executable coverage. The arms were not told to
share one deck motif, so the fingerprint result cannot show motif retention.

Blind scores are five digits: clarity, intentionality, coherence (5 best),
clutter and primitive soup (1 best). Preference is joint intentionality and
coherence. The reviewer preferred directed **6/12**, baseline 5/12, one tie;
the required 9/12 was not met.

| Brief | Directed side | Left | Right | Pick | Reviewer cue |
|---:|:---:|:---:|:---:|:---:|---|
| 1 | L | 55511 | 54511 | L | Aligned totals and contrasting increment |
| 2 | R | 44423 | 44334 | L | Consistent queue perspective |
| 3 | R | 55522 | 44333 | L | Continuous bolt and aligned labels |
| 4 | L | 55511 | 54412 | L | Bend echoes rounded stations |
| 5 | L | 55522 | 54422 | L | Matched headers and grids |
| 6 | R | 55433 | 44423 | L | Recognizable car and tunnel |
| 7 | L | 55522 | 44422 | L | Gate sits in the boundary |
| 8 | R | 44422 | 55522 | R | Shading connects contour and exceedance |
| 9 | L | 44433 | 55511 | R | Explicit unit for doubling |
| 10 | L | 55511 | 55511 | Tie | Common baseline |
| 11 | R | 55522 | 44433 | L | Point markers bridge views |
| 12 | R | 44423 | 55522 | R | Chamfer identifies B twice |

**Unmeasured:** executable first-pass validity, moving FPS, reduced motion and
export across the 24 proposals; audience identification of subject, cause and
conclusion against flat controls; hybrid correspondence recall. Collect recall
separately from preference, before disclosing the key. Do not transfer
[study measurements](../studies.md) to these proposals or claim non-regression.
