---
title: "D3: Data-Driven Documents"
description: Two lists look identical after a sort. Put real D3 to work and find out which element kept its state.
category: Visualization
tags: D3, SVG, JavaScript, data join, DOM
deck: public
slides: slides.md
stories: stories
publish: d3-selection
paper: on
url: https://githubnext.github.io/cracktro/demos/d3/
social-title: "D3: Data-Driven Documents"
social-description: Sort a list and see what happens to its checkmark.
social-image: https://githubnext.github.io/cracktro/demos/d3/og.png
social-image-alt: Three numbered DOM tiles with one checked tile following its record through a reorder.
audience: Web developers familiar with JavaScript arrays and HTML who are new to D3.
imageGeneration: off
---

# D3: Data-Driven Documents

## Audience

Web developers who know how to inspect HTML and manipulate JavaScript arrays.
No D3 experience required. Given a fresh list update, predict which native
element keeps its state under an index join and a stable-key join.

## Creative direction

- Brief: A short, hands-on explanation of the 2011 paper and a real modern D3 selection.
- Story: Sort a checked list, inspect the element that owns the check, then decide what should survive when membership changes.
- Skin: A bright document workbench with oversized serial stamps, checked shapes, ink blue, russet and pine; use redundant labels rather than hue alone.
- Cracktro-ness: Predict, step, reverse and compare real joins; keep the answer legible without motion or audio, including in Reading.

Bands / storyboard:
- paper: P0 the paper title, authors, affiliation, venue, DOI and code link over three records joining to native rects.
- title: P1 a checkmark on a numbered native tile; bet where it goes.
- identity: P2 peel apart a record, a row and a native node → P3 run the same sort by index and by key; find what owns the check.
- mechanism: P4 replace a row without increasing the list length → P5 pass computed geometry to visible native marks; see what the join does and does not do.
- evidence: P6 separate startup from smoothness in the original benchmark; show limits without implying a modern ranking.
- spatial-reveal: P7 turn a Cracktro3D camera to reveal the checked B behind C; neither card moves.
- finale: P8 match the checked object in a different, shorter list; one action, one answer.

- References: P0 paper front matter (page 1) and ref. [6]; P1–P4 and P8 paper §3.2 / Fig. 6 and modern `d3-selection`; P2 and P5 Figs. 4–5; P6 §6 / Figs. 10–11. P7 is a synthetic engine showcase, not a paper claim.
- Confirmed: A Cracktro deck on D3 using the linked paper and repository, and consideration of a deeper D3 integration.
- Inferred: Introductory workshop, invented list data, a flat workbench over an immersive conveyor, scoped D3 rather than a core dependency.
- Acceptance: Readers predict which actual DOM node keeps a check; choose an entity key or slot as appropriate; distinguish the 2011 result from current behavior.
- Production: Use the source workspace runtime and the GitHub Pages target, with an unpublished HTTP preview; no AI images or paper figure reproductions.
