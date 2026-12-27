---
keywords: theme design, custom skin, auto scheme, canvas background, letterboxing, dark mode, background pattern, glow, non-16:9 viewport
---

# Design a Cracktro skin

Follow [skin rules](theme.md). Check [shipped skins](theme-skins.md) and
[light and color-vision behaviour](theme-schemes.md).

## Steps

1. **Brief.** One line on the room or mood (bright projector, print, retro, calm kiosk) and what changes. Pick a short lowercase name (the URL value), a `title` and a `summary` (shown in the T toast, keyboard help and share dialog). For a product skin, research its visual identity first (`default-deck-theme.md` §Theme designer): `node .github/skills/cracktro/refresh/brand.mjs <landing-url>` returns colour ramps, fonts and a `skin` seed (`base`, `pal`, `accents`, `uiAccent`). Drop the starter's green grid unless it is the product's identity.
   Include `imageStyle` for authors: describe the medium, palette and composition for optional generated art,
   or say when to skip generation and what source material to use instead. See [community skins](theme-skins.md#image-direction-for-community-skins).
2. **Background.** Override band themes in layers; later layers win:
   - `band` applies to every band.
   - `dark` or `light` applies by the band's own `light` flag.
   - `bands: { <group>: {...} }` applies to one band.

   Prefer `dark` over `band`, so light concept bands (mindset, trust) keep their readable grey.
   The background canvas extends beyond the slide on non-16:9 screens. If slide CSS paints an opaque
   background, coordinate it with the skin's `dark.base` and `light.base` and its pattern and glow in
   both schemes; changing a slide's CSS alone does not change the surrounding canvas.
   If you clear a built-in skin's `scheme` to use an auto-scheme deck, define both canvas layers:
   missing dark values fall back to the runtime theme, even when slide CSS supplies its own palette.
   The static `css/slide-canvas-theme` warning flags a common case: a `.slide` background with a
   selected inline skin that clears its inherited scheme without defining `dark`. It cannot verify
   inherited themes or all CSS forms; review the canvas even if no warning appears.

   | Field | Value |
   |---|---|
   | `base` | `[r,g,b]` background fill |
   | `pal` | 4 `"#rrggbb"` drifting glow colours |
   | `grid` | `[r,g,b,minorAlpha,majorAlpha]` |
   | `ang` | pattern angle in radians |
   | `cell` | grid cell in px (min 12); a major line every 5 cells |
   | `pattern` | `"grid"`, `"dots"`, `"cross"`, `"lines"` or `"none"` |
   | `glow` | glow strength: 0 hides the glows, 1 is normal (0.5 for `scheme: "light"`) |
   | `blend` | `"lighter"` (default) adds glows; `"multiply"` (the light scheme default) tints a light canvas |
   | `drift` | glow speed multiplier: 0 holds them still |
   | `wash` | `["#inner", "#mid", "#outer", shade?, edge?]` recolours the red security wash. Use `#rrggbb` for the first three (otherwise the default red wash is kept); `shade` and `edge` take `#rrggbb[aa]` and default to `mid` and `outer` with alpha. |
   | `accent` | 4 band header colours |
   | `music`, `prog` | legacy entrance music and shifts, not the deck soundtrack |
3. **Chrome.** `tokens` colours nav buttons, dots, minimap and dialogs: `--ui-accent`, `--ui-bg`, `--ui-line`, `--ui-fg`, `--ui-hi`, `--ui-dot`; any other `--*` token is set on `:root` for deck CSS. `--surface` is the opaque text-container background (the runtime supplies light/dark defaults; a skin may match it to its canvas). Keep one accent hue.

   - First-paint loader (`#cracktro-loader` in `index.html`, before any script runs): `--ld-bg` = the skin's first-band `base` (light bands also get dark `--ld-fg`, `--ld-muted`, `--ld-track`), `--ld-accent` = `--ui-accent`. Override with `loader: { "--ld-bg": …, "--ld-fg": …, "--ld-muted": …, "--ld-accent": …, "--ld-track": …, "--ld-font": …, "--ld-size": … }`; `create({ loader: { tokens } })` sets them for every skin. Values are saved in localStorage `aw-loader` and apply from the next visit's first paint. Keep `--ld-font` a system font list (a webfont delays first paint).
   - Skin `css`: a stylesheet applied only while the skin is active, after deck CSS and derived light rules, for restyling runtime parts (band headers, kickers, letter titles). It is not mirrored for light mode or color vision, so write it for the skin's own scheme (usually with `scheme` set); prefer `tokens` when only a colour changes.
   - [Acronym definitions](acronym-definitions.md#skin-it) follow the skin's surface and accent, with optional feature-specific tokens.
4. **Typography.** `type` overlays the deck's `TYPE`:
   - Families, as CSS family lists that may use `var(--mono)`: `sans`, `display` (titles and `letters()` headings) and `mono` (code and labels).
   - `width` sets the `"wdth"` axis.
   - `weight`, `tracking`, `features` and `adjust` style the body.
   - `faces: [{ family, src, weight?, stretch?, style?, range?, display? }]` is appended to the deck's faces. Ship any new font under `docs/public/cracktro/fonts/` with its licence.

   Canvas text follows the skin through `font(role)`.
5. **Sound.** `sound` restyles the deck's `CracktroDeck.synth` voices and music:

   | Field | Effect |
   |---|---|
   | `wave` | oscillator type for tones and pads |
   | `bell` | wave of the bell partials |
   | `detune` | pad spread multiplier; 0 is none |
   | `transpose` | shift in semitones |
   | `echo` | delay multiplier; 0 is dry |
   | `volume` | master volume multiplier |
   | `ui` | navigation and control feedback multiplier (default 1); 0 silences UI feedback |
   | `music` | `false` suppresses the score, not effects; a string selects a legacy band theme |

   Match the [continuous soundtrack](soundtrack.md) to the world and check action feedback separately.
6. **Brand check** (`brand.md`): neutral canvas, one accent hue, no rainbow; Mona Sans stays the default sans. Body `#e6edf3` needs ≥ 7:1 and muted `#8b949e` ≥ 4:1 against the brightest glow overlap (`base` plus each `pal` colour). Light deck: check `#1f2328` (7:1) and `#59636e` (4.5:1) against the darkest overlap (`base` multiplied by every glow, then a major pattern mark). Never red and green alone for opposing states. Contrast check (pass background colours as arguments):
   ```bash
   node -e 'const L=h=>{const c=h.match(/\w\w/g).map(x=>parseInt(x,16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};const r=(a,b)=>{const[x,y]=[L(a),L(b)].sort((p,q)=>q-p);return((x+.05)/(y+.05)).toFixed(2)};for(const bg of process.argv.slice(1))console.log(bg,"text",r("e6edf3",bg),"muted",r("8b949e",bg))' 030a18 06285e 0b3166
   ```
7. **Add it** to `SKINS` in `deck.js` (entry order is the T cycle; default is `create({ skin })`, else the first entry), then `node --check docs/public/cracktro/deck.js`.
8. **Favicon.** When the skin becomes the default (first) skin, redraw `favicon.svg` in its `base` and hero hue from the repository's own icons and logo, linked from `index.html` (`default-deck-theme.md` §Favicon). A skin that only cycles in with T leaves it alone.

## Example

```js
paper: {
  title: "Paper",
  summary: "ink-blue dots, slow glows, softer music",
  dark: { base: [10, 14, 22], pal: ["#0d2a4a", "#12233d", "#0a1a30", "#163556"], pattern: "dots", cell: 28, glow: 0.7, drift: 0.5 },
  tokens: { "--ui-accent": "#79c0ff" },
  type: { weight: 450, tracking: "0.005em" },
  sound: { wave: "triangle", echo: 0.6, volume: 0.8 },
},
```

## Verify

1. Follow `SKILL.md` Preview loop. Capture `.stage`: `http://127.0.0.1:4329/cracktro/?skin=<name>#security` (dark), `#stop-manually-translating-intent-into-code` (light), title slide. Also inspect the full viewport at a non-16:9 size in both schemes so the exposed canvas and slide background agree with the intended design.
2. T and Shift+T → toast title/summary, matching `document.documentElement.dataset.skin`, share dialog (S) Theme link with `skin=<name>`.
3. `getComputedStyle(document.documentElement).getPropertyValue("--display")` (and `--sans`, `--mono`, `--ui-accent`) and `CracktroDeck.font("mono")` resolve as designed.
4. Enable sound (M), cross bands. Match music, wave and echo to brief.
5. From `docs/`: `npm run check:cracktro` and `npx playwright test tests/talk.spec.ts -g "skin"` (all skins). `runtime.js` changed → pass perf guard (`perf.md`).
6. Attach `.stage` captures per skin to PR (`SKILL.md` §Tests and pull requests).
