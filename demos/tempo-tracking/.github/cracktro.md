---
deck: .
category: Signal processing
description: Single-step a beat tracker and see why more tempo choices can require fewer transitions.
tags: audio, music, algorithms
slides: slides.md
serve: ../..
publish: assets, images.js, images.json, references, slides
url: https://githubnext.github.io/cracktro/demos/tempo-tracking/
social-title: An Efficient State-Space Model for Joint Tempo and Meter Tracking
social-description: Single-step a beat tracker and see why more tempo choices can require fewer transitions.
social-image: https://githubnext.github.io/cracktro/demos/tempo-tracking/og.png
social-image-alt: A single amber pulse splits into three paths at the next beat.
audience: Developers who can tap a beat but have never built a music tracker.
imageGeneration: off
thumbnailGeneration: off
visualization: analytical
scheme: light
skin: academic
---

# An Efficient State-Space Model for Joint Tempo and Meter Tracking

## Audience

Assume program tracing, not signal processing. Teach frame, bar and hidden state
before asking which moves are legal. Distinguish a structural constraint from
a preference and a reported score. Keep derivations available on demand.

## Creative direction

- Brief: Debug a tracker one audio frame at a time, then judge the evidence.
- Story: A loud click tests a clock that cannot change speed yet.
- Skin: Academic light paper, dark ink, teal paths and amber decision points.
- Cracktro-ness: Step a moving pulse, change the penalty and hear an original synthesized motif.
Bands / storyboard:
- trace: P1 interrupted pulse → P2 unequal rows → P3 fork → P4 old grid; predict the exits, then step across the beat.
- score: P5 narrow peak → P6 measured curves; tune a preference and test its limits.
- audit: P7 shrinking edge counts → P8 score reversal → P9 new fork; challenge a claim, then resolve the opening pulse.
- References: Krebs, Böck and Widmer (2015), P1–P4 Figure 1, P5–P6 Figures 2–4, P7–P8 Table 1, P9 synthetic trace.
- Confirmed: The ISMIR proceedings PDF is the source.
- Inferred: Use a debugger watch and one-based positions; every cue must work muted.
- Acceptance: Predict an unseen successor, explain the penalty and qualify a matched comparison.
- Production: Original vectors and synthesized sound, shared workspace runtime over HTTPS, independent review before handoff.
