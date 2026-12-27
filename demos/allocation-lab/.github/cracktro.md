---
title: Allocation Lab
description: Who gets the next good? Rotate bundles, predict a swap and see how much envy remains.
category: Computer science
tags: algorithms, fair division, game theory, envy cycles
deck: .
serve: ../..
slides: slides.md
stories: stories
publish: references
url: https://githubnext.github.io/cracktro/demos/allocation-lab/
paper: on
audience: Algorithms-literate undergraduate readers new to fair division; reason from a directed graph and basic arithmetic without prior economics.
social-title: Who gets the next good?
social-description: An interactive, evidence-linked tour of why envy cycles turn into a worst-envy bound.
social-image: https://githubnext.github.io/cracktro/demos/allocation-lab/og.png
social-image-alt: Three trays holding different goods are linked by clockwise arrows beside the question Who gets the next good?
imageGeneration: off
thumbnailGeneration: on
visualization: editorial
---

# Allocation Lab

## Audience

Students who know directed graphs, addition, and the idea of algorithmic complexity. Use standard vocabulary followed by exact definitions. Let readers inspect symbols and assumptions through Show the math.

## Creative direction

- Brief: Ten screens, including References; readers predict an eligible recipient and explain the worst-envy bound under monotone valuations.
- Story: One desirable object breaks symmetry, a cycle becomes a useful swap, a source protects the bound, and a new combination of goods tests the rule.
- Skin: Academic, with an ivory work surface, plum ink, coral goods, teal source halos, and numbered trays; explicit geometry and labels carry meaning without color.
- Cracktro-ness: Alternate presenter steps and keyboard-operable predictions; include Reading equivalents and linked math.

Bands / storyboard:
- title: P1 One prize changes hands; who envies whom? No fair split exists for this instance.
- diagnosis: P2 Choose a viewpoint → P3 rotate trays; arrow convention followed by a visible strict improvement.
- allocation: P4 route the next good → P5 run several rounds; demonstrate the invariant and the algorithm's cost.
- objectives: P6 compare a gap with a ratio; the smallest gap is not always the best ratio.
- incentives: P7 selective reporting → P8 report-blind draw; do not confuse a truthful rule with a deterministic guarantee.
- finale: P9 decide where to put a cable; discover a contextual marginal and the difference between permitted and optimal.
- bibliography: P10 source and export surface added by Cracktro.

- References: P1–P9 use original diagrams, not paper artwork; diagrams move actual tiles, arrows or rule markers as the case changes.
- Confirmed: Full interactive Cracktro deck, ten slides, based on the specified CMU paper.
- Inferred: Graph-literate audience, no reused PDF images or external media.
- Acceptance: Choose a zero-in-degree recipient, explain why only its incoming envy can grow, and distinguish the cap from exactness or truthfulness.
- Production: Original examples with keyed Viz scenes, native skin and sound, and browser checks against the workspace runtime.

## Deployment

The workspace Pages build stages this member at `demos/allocation-lab/` with the shared runtime.

## Integrations

Native browser captions, Reading and bibliography; original optional synthesized soundtrack. This is a theoretical paper, not a measured-data story.
