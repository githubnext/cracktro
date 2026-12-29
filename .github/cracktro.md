---
deck: demo
starter: tutorial
page: demo
category: Start here
description: Turn a repository into an interactive talk with the Cracktro agent skill.
tags: tutorial, starter, Cracktro
slides: demo/slides.md
serve: .
url: https://githubnext.github.io/cracktro/demo/
social-title: "Cracktro: Interactive talk decks"
social-description: Turn a repository into an interactive talk with the Cracktro agent skill.
social-image: https://githubnext.github.io/cracktro/demo/og.png
social-image-alt: Cracktro interactive talk decks, with a stack of terminal slides and a green play button.
voice: starter-voice
people: mascots
engines: workflow
ontology: on
checkpoints: on
visualization: editorial
---

# Cracktro demo

The demo is generated from the starter deck in `skills/cracktro/starter` by
`skills/cracktro/scaffold.mjs`. It is used by the unit tests and is deployed to
GitHub Pages by `.github/workflows/pages.yml`. Its recorded voice track lives in
`starter-voice/`, outside the skill, and the scaffold copies it into the deck.

`ontology: on` adds the Ontology explorer from `.github/cracktro-ontology.json`, and
`checkpoints: on` adds a deck-wide
[checkpoint](../skills/cracktro/checkpoints.md) slide (`#checkpoint`) after the authored slides.

The share card is rendered from `skills/cracktro/starter/og.html` and this layout.
The publishing workflow deploys the demo under `/demo/` and the gallery at the
repository's Pages homepage.
