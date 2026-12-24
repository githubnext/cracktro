---
keywords: title slide, opening, demo, intro, slide pattern
---

# Slide patterns: title slide

Follow [shared slide rules](slide-patterns.md).

## Title slide: a demo opening

Open like a demoscene intro: land the name and animate the stage before narration. Use the repository's own material, never stock effects or another deck's title.

- **Concept:** sketch three subject-specific effects (`story-delight.md`). Keep strongest repository signal: streaming commit starfield, workflow particles converging into title, perspective floor scrolling files, terminal typing install command.
- **Title:** the repository name or thesis, large (about 160–240 px, scaled down for long titles), in sentence case, Mona Sans `wdth 100`, built with `letters(TITLE, "l-grad")` and `--lg` set to the accent (`brand.md` Title gradient hook). The letters land once (runtime `settle` or `rise`) and then hold still.
- **Text safe zone:** clear kicker, title, wrapped subtitle/tagline and cue/legend of toolbar and decoration. Move or mask foreground ornaments including rings. Long names → explicit width/line-height, smaller type or deliberate breaks. Test longest real lines.
- **Demo vocabulary, on brand:** one accent ramp (`brand.md` Brand hero ramp), a kicker such as "<org> presents", a short tagline with one accent phrase, a mono "Press → to start" cue and, optionally, one straight ticker of greetings or first keys.
- **Never:** wavy or sine text, horizontal bands or rules (copper or raster bars, horizon lines, scanlines), chrome, extruded or uppercase display type, extra tracking on Mona Sans, or more than one hue.
- **Motion and legibility:** animate `transform` and `opacity` only and draw canvases from `tick` (`perf.md`). Under reduced motion, render one finished still frame (`still()`). Dim or mask the effect behind text so the title and tagline keep their contrast.
- **Check:** preview `#title` a few seconds in and again with Q (reduced motion), and run the performance guard on `title`.
