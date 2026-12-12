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

The deck intentionally logs one 404 for the missing image.

`city.html` is a separate two-slide deck whose `town` slide lazily loads
`engine/city.js` and the fixture game in `city/game.js`. Step 1 merges `#2`,
which closes `#1`, and the NPC `ducky` runs a `clumsy` script that throws
"dropped the build". The test reads them through `diagnose().city()` and the
`cracktro_city_*` WebMCP tools.

`band-header.html` is a separate control page loading the unmodified minimal
starter and its bundled fonts. Its generated `your-story` header must not
report a kicker/title overlap during entrance; the test also moves the kicker
into the title to check that genuine collisions remain detectable.
