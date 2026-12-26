# Diagnose fixture deck

This is a self-contained deck that loads `../../../engine/runtime.js`. Its slides
contain deliberately planted rendering and accessibility defects. It is used by
`verify/diagnose.test.mjs` and serves as an example target for
`verify/diagnose.mjs`. Several defects exist only at an intermediate step or
animation sub-step; a settled screenshot shows nothing wrong.

| Slide | Planted defect | Expected `scan` / `describe` result |
|---|---|---|
| `clean` | None (control). It has an off-stage entrance, text on its own card, future items dimmed by `reveal()`, and text that fits exactly in a tight `overflow: hidden` box. | No findings. |
| `transient-overlap` | Step 1's `to-sweep` animation moves a badge across a static label. Both ends of the animation are clear. | A transient `overlap` error, `firstSeen` mid-step 1, `cause` `to-sweep`. |
| `clip-parent` | A fixed-width `overflow:hidden` window cuts one line short and hides another line entirely. | `clipped` by `div.cp-window` and `text-overflow`. `explain` names the window for the hidden line. |
| `flicker` | A delayed fade without `fill-mode: backwards` shows the text, drops it at the delay, then fades it in. | A `flicker` error with `visibleAt` and `firstSeen`; the cause is opacity from `fl-fade` with fill `none`. `describe` reports the hide/show. |
| `assets` | A missing image, an image without `alt`, and a caption that runs off the stage. | `missing-asset`, `a11y` `image-alt`, `offstage`. |
| `code` | A two-line listing rendered in one colour. Controls: the same listing coloured with ANSI escapes, inline `code`, and a monochrome `pre` marked `data-cracktro-highlight="ignore"`. | One `unhighlighted-code` warning on `pre.cd-plain`. |
| `transient-text` | A "Saving draft" toast exists only during step 1's animation. | An `undescribed-change` error marked `transient`. |
| `described` | The same toast, described by the slide's `describe()` hook (control). | No findings. The announcement source is `slide`. |
| `authored-steps` | `reveal()` steps described by `captions.steps`, as generated from `slides.md` Steps (control). | No findings. The announcement source is `authored`. |
| `see-through-text` | A tinted card, a transparent outlined card, an opacity-dimmed card over chart marks, and an SVG label over a stroke without a halo. Controls: a header over a rule, a quote with an accent bar, and gradient-filled title text. | Four `see-through-text` errors with source locations; none on the controls. |

The deck intentionally logs one 404 for the missing image.

`band-pattern.html` isolates two slides for `verify/slide.mjs --diagnose`
without that 404. `band-dots` has two `see-through-text` errors, a control
on `--surface`, and three `contrast` warnings: muted text fails against the
dots in light mode and the canvas in dark mode, and two labels are dimmed
directly or by a parent over a gradient. `band-plain` repeats the plain
and panel paragraphs with `pattern: "none"` and has no findings.

Game fixtures and game diagnostics tests now belong to
[Repotown](https://github.com/githubnext/repotown). Cracktro's integration
tests cover the pinned release and its shared room connection.

`band-header.html` is a separate control page loading the unmodified minimal
starter and its bundled fonts. Its generated `your-story` header must not
report a kicker/title overlap during entrance; the test also moves the kicker
into the title to check that genuine collisions remain detectable.
