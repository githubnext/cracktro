---
keywords: light mode, color vision, colour blindness, theme schemes, compensation, lightTokens, SVG paint, annotation ink
---

# Cracktro light decks and color-vision themes

Follow [skin rules](theme.md) for all schemes and color-vision compensation.

### Light decks and colour schemes

Pick the scheme with `create({ scheme })` (or `scaffold.mjs --scheme`):

| Scheme | Behaviour |
|---|---|
| `"dark"` | Dark for every viewer; `prefers-color-scheme` ignored. |
| `"light"` | Forced light. Write colours, slide CSS and captures for a pale canvas. Bands start from the light default theme: `light: true`, base `#f6f8fa`, faint dark pattern ink, `glow: 0.5`, `blend: "multiply"` (additive glows cannot darken the canvas), Primer light blue accents. |
| `"auto"` (default) | Author dark; switches live to derived light while the viewer prefers light. The slide map's Light/Dark mode switch (or `controller.scheme("light" \| "dark" \| null)`) overrides it; the pick is saved in `aw-scheme` until the viewer's preference changes, and the first-paint loader honours it. |

- Skin `scheme: "light"` forces light while active, in any deck. Skin `scheme: "dark"` forces dark in an `auto` deck
  without changing the saved preference; it does not darken a forced-light deck or a band authored light.
- `<html data-scheme>`, `controller.scheme()` and window event `cracktro:scheme` (`detail.scheme`) report the mode
  in effect.

In light mode, authored light bands (`light: true` from theme or light scheme)
keep their theme plus the skin's `light` layer. Dark bands derive light colours:

- Theme: the dark theme (with the skin's `band`, `dark`, `bands` layers) mirrored by `autoLight` in `runtime.js`:
  same hues, each colour's contrast against black carried over to white, canvas at least as pale as `#f6f8fa`,
  multiplying pastel glows, faint dark pattern ink, `accent[0..2]` dark enough for 4.5:1 on white. Then
  `config.lightThemes[group]` and the skin's `light` layer override it, so a dual skin sets both `dark` and `light`.
- Tokens: `config.tokens` and skin `tokens` are mirrored the same way (unless the deck scheme is light or the skin
  forces light), then `config.lightTokens` and skin `lightTokens` override them. A deck can use `--ink` for text;
  changing the annotation pen affects only the drawing controls and new strokes.
- CSS: colour literals in deck CSS (`config.css`, slide modules' `css`), inline styles and SVG attributes are mirrored
  while the band shows (`body.cr-auto-light`). Rules scoped to `.light` (e.g. `body.light .card { ... }`),
  `light-dark(light, dark)` values and `prefers-color-scheme` blocks are left alone and win; the stage's
  `color-scheme` follows the band, so `light-dark()` resolves per band.
- SVG: use `stroke="var(--route)"` or `fill="var(--ink)"` with matching `tokens` and `lightTokens`.
  The browser resolves attributes containing `var()` or `light-dark()` directly. Check paths, markers and
  labels against the actual background in both schemes; text contrast checks alone miss faint lines.
- Not adjusted: canvas drawing, images, keyframes, nested CSS rules, styles slide code sets after start. In slide
  code read `document.body.classList.contains("light")` or use `light-dark()`.

Rules:

- After changing these colours run the [slide contrast lint](a11y.md#lint-slide-contrast) in light and dark mode;
  inspect canvas or image backgrounds it cannot measure.
- `light: false` on a band theme means dark in dark mode, derived in light mode. Skins never change the authored
  `light` flag.
- `accent[2]`: on light bands, ≥ 4.5:1 against white (used as text); on dark bands, light with ≥ 4.5:1 against the
  dark base (key-chip background).
- Dots and crosses draw 2.5x the major grid alpha, too dark on a light canvas unless `grid[3]` and `grid[4]` drop
  to match.

### Dark color-vision themes

- UI: **Slide map → Accessibility settings → Dark color-vision theme** → **Protan (red deficiency)**, **Deutan
  (green deficiency)** or **Tritan (blue deficiency)**; **Off** restores original colours and scheme preference.
- Persists per repository path in `aw-color-vision` (embeds do not save). Script API:
  `controller.colorVision("off" | "protan" | "deutan" | "tritan")`. `<html data-color-vision>` reports it.
- No hand-authored palettes: the runtime compensates dark band colours, chrome tokens, deck CSS, initial inline
  styles and SVG colour attributes. It estimates lost colour information with the full-severity linear-sRGB
  matrices from
  [Machado, Oliveira and Fernandes (2009)](https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html),
  redistributes it into the other channels and preserves each colour's relative luminance (within 8-bit rounding).
  Protan weights are tuned so sibling hues such as violet and pink, and green, red and amber status colours, keep a
  CIELAB ΔE of at least 20 under simulated protanopia (the pink/violet pair was 6 before).
  It is an enhancement, not a simulation or a guarantee of distinguishability.
- Family selected in `auto` → dark mode; preserve saved scheme and authored light bands.
  Forced-light deck/skin → stay light, disable selector. Dark skin → resume saved family.
- Unchanged: images, slide-drawn canvases, keyframes, nested CSS rules, `light-dark()`,
  post-startup style changes. Pair colours with labels, shapes or patterns.
  Review renders with people with color-vision deficiencies.
