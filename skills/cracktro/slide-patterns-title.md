# Slide patterns: title slide

Load when designing a deck's title slide. Shared slide rules: [slide-patterns.md](slide-patterns.md).

## Title slide: a demo opening

The title slide opens the talk like a demoscene intro: the name lands with a bang and the stage moves before a word is explained. Design it per talk from the repository's own material; never reuse a stock effect or copy another deck's title.

- **Concept:** sketch three effects that come from the subject (`story-delight.md`) and keep the one that says the most about this repository. For example, its commits as a starfield streaming toward the viewer, workflow runs as particles that converge into the title, a perspective floor rolling its files past, or a terminal typing the install command.
- **Title:** the repository name or thesis, large (about 160–240 px, scaled down for long titles), in sentence case, Mona Sans `wdth 100`, built with `letters(TITLE, "l-grad")` and `--lg` set to the accent (`brand.md` Title gradient hook). The letters land once (runtime `settle` or `rise`) and then hold still.
- **Text safe zone:** reserve decoration-free space for the kicker, title, wrapped subtitle/tagline and cue/legend; keep all text clear of the toolbar. Long names need an explicit width/line-height and smaller type or deliberate line breaks. Move or mask foreground ornaments (including rings) outside the text zones; check the actual longest lines, not a short placeholder.
- **Demo vocabulary, on brand:** one accent ramp (`brand.md` Brand hero ramp), a kicker such as "<org> presents", a short tagline with one accent phrase, a mono "Press → to start" cue and, optionally, one straight ticker of greetings or first keys.
- **Never:** wavy or sine text, horizontal bands or rules (copper or raster bars, horizon lines, scanlines), chrome, extruded or uppercase display type, extra tracking on Mona Sans, or more than one hue.
- **Motion and legibility:** animate `transform` and `opacity` only and draw canvases from `tick` (`perf.md`). Under reduced motion, render one finished still frame (`still()`). Dim or mask the effect behind text so the title and tagline keep their contrast.
- **Check:** preview `#title` a few seconds in and again with Q (reduced motion), and run the performance guard on `title`.
