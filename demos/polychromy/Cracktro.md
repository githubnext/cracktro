---
title: "The Lost Colors of Ancient Greece"
description: An archaeological investigation of painted Greek sculpture and architecture, with AI visualisations graded region by region against published evidence.
category: History
tags: polychromy, archaeology, ancient Greece, reconstruction, uncertainty
deck: public
slides: slides.md
url: https://githubnext.github.io/cracktro/demos/polychromy/
social-title: "The Lost Colors of Ancient Greece"
social-description: Reveal the colour of Greek sculpture, then check which parts the evidence supports.
social-image: https://githubnext.github.io/cracktro/demos/polychromy/og.png
social-image-alt: An AI-made marble head, half bare and half painted, beside the title The Lost Colors of Ancient Greece.
audience: Curious museum visitors, students and educators with no background in archaeometry.
imageGeneration: auto
visualization: editorial
---

# The Lost Colors of Ancient Greece

## Creative direction

- Brief: self-paced museum-style investigation. Viewers learn to separate a detected pigment from an interpretation, an inference and an invention.
- Story: the familiar white statue → surviving traces → instruments → palette → object-by-object cases, including one we refuse to colour → the Parthenon → an imagined walk through Athens → how much is actually known.
- Skin: dark gallery walls, marble, Egyptian blue, red earth and gilt accents; serif headlines; image-first compositions; the reveal divider as recurring motif.
- Cracktro-ness: drag reveals, synchronized close-ups, side-by-side view, per-region evidence overlay, instrument switches and catalog-driven charts; keyboard steps cover every region.

Bands / storyboard:

- white: familiar image → surviving traces and reception history; question what bare marble means; introduce evidence classes.
- detective: hidden colour → six methods, each with what it can and cannot show.
- palette: pigments and binders → which objects each is reported on.
- sculpture: eight objects, each with comparison and evidence brief; end on a refusal.
- parthenon: ruin → staged reconstruction with gaps kept visible.
- athens: an imagined walk; separate attested materials from invented scenes.
- finale: coverage chart → one question to ask of any painted statue.

- References: `public/evidence.json` (catalog), `research/image-log.json` (prompts and decisions), `references/`.
- Confirmed: AI images are the main visual medium; generated images are never presented as photographs or authenticated reconstructions; no hand-authored SVG art; no numeric confidence scores.
- Inferred: museum photographs and published reconstruction images were unreachable from the authoring environment, so the deck links their records and labels each bare-marble AI study as a stand-in.
- Acceptance: a viewer can point to one coloured region and say which source and class support it, and name one unknown.
- Production: catalog → images → components → generated slides and notes (`node demos/polychromy/research/build.mjs`) → lint, browser check, social card.

## Audience

Curious museum visitors, students and educators. They know the image of white marble sculpture but not archaeometry; methods and pigment names are introduced on first use.

## Limits

- No authentic photograph or published reconstruction image is embedded.
- Generated studies are not registered to the real objects' geometry. A rights-cleared photograph used as the edit reference would replace each bare study.
- Sources were gathered through web search summaries; verify each claim against its source before scholarly use. No independent archaeological review has been run.
