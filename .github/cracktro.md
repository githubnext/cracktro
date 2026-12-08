---
deck: demo
slides: demo/slides.md
serve: .
url: https://githubnext.github.io/cracktro/
social-title: "Cracktro: Interactive talk decks"
social-description: Create and maintain interactive, browser-based talk decks with the Cracktro agent skill.
social-image: https://github.com/user-attachments/assets/f153a6e3-4fe4-4a96-9271-60cb87a17a74
social-image-alt: Title slide of the Cracktro demo deck
voice: starter-voice
people: mascots
engines: workflow
visualization: editorial
---

# Cracktro demo

The demo is generated from the starter deck in `skills/cracktro/starter` by
`skills/cracktro/scaffold.mjs`. It is used by the unit tests and is deployed to
GitHub Pages by `.github/workflows/pages.yml`. Its recorded voice track lives in
`starter-voice/`, outside the skill, and the scaffold copies it into the deck.

The share-card title, description, and cover come from the README heading,
intro, and title-slide gallery image. `url` is the repository's Pages homepage;
the publishing workflow deploys the demo at that URL rather than under `/demo/`.
