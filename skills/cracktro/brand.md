# Brand: colour, titles and type

Load before changing any colour, gradient, glow, title or font. Sources: [GitHub color](https://brand.github.com/foundations/color), [typography](https://brand.github.com/foundations/typography), [Primer Brand primitives](https://primer.style/brand/primitives/color), [Primer product tokens](https://primer.style/foundations/color).

## Principle: vivid stage, quiet chrome

Let expressive illustration dominate the neutral base. Use the Wider Spectrum
(purple, pink, coral, lime, ...) in large saturated shapes, with strong contrast
and a clear focal point. Keep neutral backing behind text where needed.

- One accent hue for headings and chrome (normally the band accent). Keep data colours meaningful (Semantic hues).
- Never more than three hues on one slide, neutrals excluded.
- No rainbow: no multi-hue gradient (purple→blue→green, pink→purple→blue, ...) on text, borders, progress bars or backgrounds.
- Glows (`box-shadow`, `drop-shadow`, `text-shadow`) are subtle, in the element's own hue, alpha ≤ `55`; never stack glows of different hues.

## Titles

- Default heading: solid `#f0f6fc`, Mona Sans, `"wght" 700, "wdth" 100`.
- Emphasis: colour at most one word or short phrase in the slide's accent; the rest stays `#f0f6fc`.
- Gradient text (`.l-grad`) is single-hue only: shades of one ramp, optionally fading to `#f0f6fc` (for example `#0fbf3e → #5fed83 → #bfffd1`, the title slide). Band headers already do this (`--bh`, `--bh2`, white); per-slide `.l-grad` overrides must follow the same rule.
- Kickers: Monaspace, uppercase, single line, muted `#9198a1` (dark) / `#424a53` (light).

## Palette

Dark product tokens (Primer dark; the deck's UI vocabulary):

| Role | Hex |
|---|---|
| Canvas | `#0d1117` |
| Inset / card | `#151b23`, `#161b22` |
| Border | `#3d444d`, `#30363d` |
| Text | `#f0f6fc` (headings), `#e6edf3` (body), `#c9d1d9` (secondary) |
| Muted | `#9198a1`, `#8b949e` |
| Accent (blue) | `#4493f8`, light `#79c0ff` |
| Success (green) | `#3fb950`, light `#7ee787` |
| Attention (yellow) | `#d29922`, light `#e3b341` |
| Severe (orange) | `#db6d28`, light `#ffa657` |
| Danger (red) | `#f85149`, light `#ff7b72` |
| Done / AI (purple) | `#ab7df8`, light `#d2a8ff` |

Light product tokens (Primer light), for `scheme: "light"` decks and the `lightThemes`, `lightTokens` and
skin `light` layers of `scheme: "auto"` decks:

| Role | Hex |
|---|---|
| Canvas | `#ffffff`, `#f6f8fa` |
| Border | `#d1d9e0` |
| Text | `#1f2328` (headings and body), `#424a53` (secondary) |
| Muted | `#59636e` |
| Accent (blue) | `#0969da` |
| Success (green) | `#1a7f37` |
| Attention (yellow) | `#9a6700` |
| Severe (orange) | `#bc4c00` |
| Danger (red) | `#d1242f` |
| Done / AI (purple) | `#8250df` |

Brand hero ramp (marketing moments: title, band headers, finale): Green 1–6 `#bfffd1 #8cf2a6 #5fed83 #0fbf3e #08872b #0a241b`; brand grays `#f2f5f3 #e4ebe6 #b6bfb8 #909692 #232925 #101411`. For other ramps use the Primer Brand scales (`blue.0–9`, `purple.0–9`, ...), staying within one scale.

This green ramp is GitHub's own hero and the starter's look. A deck about any other product replaces it
with that product's hero ramp, researched by the Theme designer (`default-deck-theme.md`); the rules on this
page (neutral canvas, one accent, no rainbow) still apply to it.

### Sample a product palette

Run either command from the consuming repository, substituting the installed skill path:

```sh
node .github/skills/cracktro/refresh/brand.mjs https://example.com > brand.json
node .github/skills/cracktro/refresh/brand.mjs --image logo.png avatar.svg > brand.json
```

`--image` takes one or two local PNG, JPEG or SVG files (16 MiB each at most). It needs Chrome or
Chromium (`CHROME_PATH` if not auto-detected). A headless canvas samples each image at up to 512 px
on its longest side, skips fully transparent pixels and groups nearby colours. SVGs are loaded as
images, not pages. The JSON has the same fields as URL mode: `colors` lists up to 12 dominant
colours (`hex`, sampled pixel count `n`, `hue`), including neutrals; `primary` prefers a chromatic
colour, and `skin` suggests readable accents. Page metadata, `ramps` and `fonts` are empty.

## Semantic hues

Keep meanings stable across the deck:

- Green: GitHub / brand / success / merged.
- Blue: neutral accent, links, information, "allowed" in allowed/blocked pairs.
- Orange: warning, blocked, cost of failure (pair with blue; never red/green alone, see `SKILL.md` §People, content and colour).
- Red: danger and the security band only.
- Purple: AI / agent / Copilot moments; not a general decoration colour.
- Yellow/gold: attention and the cost band; the research-prototype badge.

## Typography

- Mona Sans for headings and body; Monaspace Neon for code, kickers, labels and data. Reference them through `var(--sans)`, `var(--display)` and `var(--mono)` (deck `TYPE`, overridable per skin), never as literal families.
- Width stays `"wdth" 100`; other widths are reserved for events such as Universe.
- No ligatures in headlines and body copy; no extra `letter-spacing` on Mona Sans (its optical sizing handles tracking). Tracking is allowed only on single-line mono uppercase labels.
- No multiline uppercase mono.
- No wavy text: no sine scrollers, per-letter bobbing or wobbling with staggered phases, or text on a rippling curve. Text moves as one rigid line (straight scroll, slide or fade). A per-letter entrance (`letters()`) is fine if each letter lands and stays still.

### Subset a local font

Use Python 3 with FontTools and Brotli (`python3 -m pip install 'fonttools[woff]'` in a virtual
environment). The CLI installs nothing.

```sh
node .github/skills/cracktro/refresh/fonts.mjs Brand.ttf --text path/to/deck --out Brand.subset.woff2
```

`--text` accepts a UTF-8 file or a deck directory. It reads literal characters, never executes slides,
and scans `.js`, `.mjs`, `.md`, `.html`, `.json` and `.txt` recursively, skipping hidden directories,
`engine` and `node_modules`. For the tightest subset, supply a text file of the rendered copy, including
dynamic labels, escaped characters and translations. Check stderr for characters missing from the font.
The output defaults to `<font-stem>.subset.woff2` beside the source and never overwrites an existing file.

Check the licence **before** modifying or shipping a font. The tool warns about unknown or non-OFL
licences and Reserved Font Names in font metadata or adjacent `OFL.txt`, `LICENSE` or
`<family>-LICENSE.txt` notices. This is a heuristic, not permission. The subset retains font names;
if a name is reserved, rename the modified font internally or obtain permission before distribution.
Ship the required copyright and licence notices alongside it.

## Regularization pass

When asked to calm or re-brand the deck:

1. Grep the deck sources for `linear-gradient\|l-grad` and replace each multi-hue gradient with a single-hue ramp of the slide's accent (or solid `#f0f6fc`).
2. Grep for heavy glows (`drop-shadow`, `box-shadow: 0 0`, `text-shadow`) and drop or tone them to the element's hue.
3. Keep the illustration vivid. Remap competing chrome accents to neutrals or the band accent, keeping semantic pairs.
4. Leave runtime chrome (`runtime.js`: progress bar, dots) neutral or single-hue too.
5. Preview each changed slide (SKILL.md Preview loop) and check contrast: body ≥ 7:1, muted ≥ 4.5:1 on the slide background.

## Title gradient hook

`runtime.js` renders `.l-grad` as solid `#f0f6fc` by default. For a single-hue shimmer, set `--lg` to the slide accent on the slide or heading (e.g. `.atk-title { --lg: #79c0ff; }`); do not write new multi-stop `.l-grad` gradients.

## Generated brand assets

Optional `github`-skin artwork, social cards, wallpapers, charts and PowerPoint companions: [GitHub skin slide playbook](asset-generator.md#github-skin-slide-playbook). Keep other skins independent of the artwork.
