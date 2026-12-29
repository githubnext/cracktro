# Cracktro slide list

Reorder links here; edit each `slides/<id>.md` by stable Id, never by position. Format: one `###` section
`<Heading> {#<id>}` per slide, then `####` fields Notes (optional: `illustrative`), Summary, Keywords, Captions,
Visualization (optional, agent-only: `key: value` lines classifying the drawn visualization; see the skill's
`visual-language.md`), and Bibliography (optional: slide annotations for the CSL records in `references/`,
automatically collected in a final bibliography).
Band headers are generated from `BANDS` in deck.js (they have no deck/ file); list them too, with a Summary starting `Band header (<band>):`.
Replace each Markdown file together with its `deck/<id>.js` module and script tag in index.html.
For a new talk without the tutorial, run `scaffold.mjs --minimal` before editing. The scaffold never overwrites
existing talk files; it seeds captions.json once. Run `scaffold.mjs --reading` after edits;
the docs build generates captions.js for publication.

<!-- cracktro:slides -->
- [title](slides/title.md)
- [features](slides/features.md)
- [feature-stage](slides/feature-stage.md)
- [feature-sound-and-skins](slides/feature-sound-and-skins.md)
- [feature-interaction](slides/feature-interaction.md)
- [feature-uas-explorer](slides/feature-uas-explorer.md)
- [feature-data-story](slides/feature-data-story.md)
- [feature-visual-concepts](slides/feature-visual-concepts.md)
- [feature-animation-graph](slides/feature-animation-graph.md)
- [feature-orbital-loom](slides/feature-orbital-loom.md)
- [feature-cracktro3d](slides/feature-cracktro3d.md)
- [feature-crew](slides/feature-crew.md)
- [feature-community](slides/feature-community.md)
- [feature-tooltips](slides/feature-tooltips.md)
- [feature-city](slides/feature-city.md)
- [feature-simulators](slides/feature-simulators.md)
- [feature-simulation](slides/feature-simulation.md)
- [workflow](slides/workflow.md)
- [agents](slides/agents.md)
- [dynamics](slides/dynamics.md)
- [experiments](slides/experiments.md)
- [pde1d](slides/pde1d.md)
- [feature-statistics](slides/feature-statistics.md)
- [feature-graph](slides/feature-graph.md)
- [feature-graph-flow](slides/feature-graph-flow.md)
- [feature-diagram](slides/feature-diagram.md)
- [feature-split-slide](slides/feature-split-slide.md)
- [feature-kinetic](slides/feature-kinetic.md)
- [feature-images](slides/feature-images.md)
- [feature-shaders](slides/feature-shaders.md)
- [flow](slides/flow.md)
- [field](slides/field.md)
- [relief](slides/relief.md)
- [build-with-the-skill](slides/build-with-the-skill.md)
- [prompt-the-skill](slides/prompt-the-skill.md)
- [prompt-a-data-story](slides/prompt-a-data-story.md)
- [anatomy-of-a-slide](slides/anatomy-of-a-slide.md)
- [runtime-slide-parts](slides/runtime-slide-parts.md)
- [data-driven-augmentation](slides/data-driven-augmentation.md)
- [show-evidence](slides/show-evidence.md)
- [how-the-voice-works](slides/how-the-voice-works.md)
- [design-a-theme](slides/design-a-theme.md)
- [sound-is-data](slides/sound-is-data.md)
- [preview-and-publish](slides/preview-and-publish.md)
- [release-workflow](slides/release-workflow.md)
- [cite-sources](slides/cite-sources.md)
- [citation-research](slides/citation-research.md)
- [citation-software](slides/citation-software.md)
- [navigate](slides/navigate.md)
- [bands-lines-and-columns](slides/bands-lines-and-columns.md)
- [steps-before-slides](slides/steps-before-slides.md)
- [columns-hold-examples](slides/columns-hold-examples.md)
- [column-example](slides/column-example.md)
- [search-map-and-links](slides/search-map-and-links.md)
- [present](slides/present.md)
- [kiosk-captions-and-voice](slides/kiosk-captions-and-voice.md)
- [draw-and-zoom](slides/draw-and-zoom.md)
- [slide-map-and-timer](slides/slide-map-and-timer.md)
- [accessibility-reading-and-voice](slides/accessibility-reading-and-voice.md)
- [make-it-yours](slides/make-it-yours.md)
