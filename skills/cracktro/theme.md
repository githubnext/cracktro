# Cracktro theme (skin) design

Paths are gh-aw's deck layout; in another repository read `.github/cracktro.md` (first run: `setup.md`) and substitute its `deck` and `slides`.

Skin styling is **data only**: one entry in `SKINS` in `docs/public/cracktro/deck.js` (grep `const SKINS = `), passed to `CracktroDeck.create({ skins, skin, type, tokens })`.

Viewers choose skins in three ways:

- T cycles forward and Shift+T back.
- A link chooses one with `?skin=<name>` or `#<id>&skin=<name>`.
- The last pick persists in `localStorage["aw-skin"]`, keyed with the repo path
  like every saved viewer preference (see `mechanics-styling.md`).

The tutorial starter ships these built-in skins, in this cycle order:

| Name | Look |
|---|---|
| `night` | Original band colours, drifting glows and square grid (default for `--scheme dark`). |
| `projector` | Quiet dots, still glows and heavier text for washed-out rooms. |
| `retro` | Horizontal scanlines, monospace titles and square-wave sound. |
| `blueprint` | Blue registration crosses and slow, subtle glows. |
| `ember` | Amber dots over a warm, dark canvas. |
| `hatch` | Diagonal graphite hatching with a still, neutral palette. |
| `terminal` | Vertical green stripes, monospace titles and dry tones. |
| `studio` | Plain charcoal, no pattern or glows, and no background music. |
| `graphite` | A brighter neutral grey with subtle dark dots and no glow. |
| `all-white` | Classic solid white canvas with no grid or glows. |
| `all-dark` | Classic solid charcoal canvas with no grid or glows, even when the viewer prefers light. |
| `github` | GitHub Universe light or Primer dark, with a flat canvas and GitHub green (default for the tutorial and light starter). |

The classic skins turn off the pattern and glows across the tutorial deck.
The patterned skins overlay dark bands only, preserving light-band readability. The
`graphite` canvas is deliberately near the minimum text-contrast threshold:
its `#2c2c2c` base gives `#8b949e` muted text about 4.54:1 and `#e6edf3`
body text about 11.82:1. Keep its dots dark and glows disabled; brighter
overlays can reduce contrast below 4.5:1.
Pattern orientations use radians in `ang`: `0` keeps lines horizontal,
`Math.PI / 2` makes vertical stripes, and `-Math.PI / 4` makes diagonal hatching.
New tutorial decks include them automatically; rerunning the scaffold preserves
an existing `deck.js`, so add the entries to that deck's `SKINS` to adopt them.
The minimal starter leaves skins to the author; the light starter lists
`paper`, `print`, `sky` and `github`. A URL or saved viewer choice overrides
the starter default.

### Built-in skins

The runtime ships frozen skins on `CracktroDeck.skins`. List one in
`config.skins` like any other entry, or spread it to extend it:

```js
skins: {
  github: CracktroDeck.skins.github,
  // or a variant with per-band accents:
  // github: { ...CracktroDeck.skins.github, bands: { evidence: { accent: ["#583af7", "#ae85ff", "#583af7", "#ece6ff"] } } },
},
skin: "github", // make it the default
```

`github` pairs the GitHub Universe 2026 light look from the
[factory mindset deck](https://github.com/githubnext/the-factory-mindset) with a
Primer dark palette:

- The skin follows the deck's scheme. Its `light` and `dark` layers use flat
  `#f1f5f2` and `#0d1117` canvases respectively, with no pattern, glows or drift.
  Override `bands`, `light` or `dark` for more hues; keep `accent[2]` at least
  4.5:1 against the band canvas.
- `type` sets Mona Sans and Monaspace Neon families. The deck still loads
  the faces (the starters do; see `type.faces` in their `deck.js`).
- `css` sets titles and band headers to a regular weight, uses two-tone light-mode
  band titles and outlined tiles, and removes glows from the tiles.
- `tokens` (dark) and `lightTokens` (light) set `--ui-accent` and `--gh-*` colours slide CSS can read:
  `--gh-canvas`, `--gh-ink`, `--gh-ink-2`, `--gh-ink-3`, decorative
  `--gh-muted` and `--gh-rule`, and `--gh-green`, `--gh-blue`, `--gh-purple`,
  `--gh-pink`, `--gh-orange` and `--gh-mustard` for strokes, fills and large
  headings, each with a `-ink` variant at 4.5:1 or more for small text. Write
  slide CSS as `var(--gh-ink, #1f2328)` so other skins keep a fallback.
- `sound` uses sine waves with a short echo. The runtime derives the saved
  loader colours from the selected scheme.

When the author chooses `github`, check whether the `asset-generator` MCP
(`asset-generator-mcp`) is enabled. If the host allows images and the tool
is available, suggest a GitHub-branded opener or framed product screenshot
using the [GitHub skin slide playbook](asset-generator.md#github-skin-slide-playbook).
Otherwise use the skin's native typography and tokens.

To add a built-in, put its data next to `GITHUB_SKIN` in `runtime.js`, add it
to `BUILTIN_SKINS` and its type to `API.skins` in `runtime.d.ts`, list it in
the starters, and extend the starter contrast tests in `scaffold.test.mjs`.

#### GitHub slide templates

`CracktroDeck.skins.github.slideTemplates` contains two opt-in factories. Call
one from a slide module's `build` function. Selecting the skin does not add
slides, and switching skins does not remove them. The artwork ships beside
`runtime.js`; no asset downloads or extra script tags are needed.

**`mona`** is a title slide inspired by [The Factory Mindset](https://github.com/githubnext/the-factory-mindset).
Mona glides behind the GitHub Universe tessellation. Keep the title to one or
two lines; `kicker` is optional.

```js
// deck/opening.js
CracktroDeck.slide({
  id: "opening",
  build: () => CracktroDeck.skins.github.slideTemplates.mona({
    group: "intro",
    kicker: "Engineering at GitHub",
    title: "Build a better loop",
  }),
});
```

**`floatingMona`** uses the full-body Mona from
the [gh-aw deck](https://github.com/github/gh-aw). She enters from the left and
bobs beside the content. It accepts the same options as `aw.concept`, except
`mascot`, and defaults to `layout: "center"`.

```js
// deck/shorter-loop.js
CracktroDeck.slide({
  id: "shorter-loop",
  build: () => CracktroDeck.skins.github.slideTemplates.floatingMona({
    group: "intro",
    kicker: "Feedback",
    problem: "Slow checks delay every change.",
    answer: "Shorten the loop.",
  }),
});
```

Both show stationary artwork under reduced motion. Use Mona sparingly and
follow [GitHub's mascot guidelines](https://brand.github.com/graphic-elements/mascots).

### Light decks and colour schemes

The author picks the deck's scheme in `create({ scheme })` (or `scaffold.mjs --scheme`):

- `"dark"`: dark mode for every viewer; `prefers-color-scheme` is ignored.
- `"light"`: forced light mode. Write the deck's colours, slide CSS and captures for a pale canvas. Bands start
  from the light default theme: `light: true`, base `#f6f8fa`, faint dark pattern ink, `glow: 0.5`,
  `blend: "multiply"` (glows tint the canvas; additive glows cannot darken it) and Primer light blue accents.
- `"auto"` (default): a dark deck that switches to light mode while the viewer prefers light, live as the preference
  changes. Author it dark; the light mode is derived (below) unless configured. The slide map's Light mode / Dark mode
  switch (or `controller.scheme("light" | "dark" | null)`) overrides the preference; the pick is saved
  (`aw-scheme`) until the viewer's preference changes, and the scaffold's first-paint loader honours it.

A skin with `scheme: "light"` forces light mode while it is active, in any deck (a projector or print look).
A skin with `scheme: "dark"` forces dark mode in an `auto` deck without changing the saved
preference. It does not darken a forced-light deck or a band authored light.
`<html data-scheme>`, `controller.scheme()` and the window event `cracktro:scheme` (`detail.scheme`) report the
mode in effect.

In light mode every band is light. A band authored light (its theme, or the light scheme, sets `light: true`)
keeps its theme plus the skin's `light` layer. A band authored dark becomes a *derived* light band, so every colour
is either configured for both modes or adjusted automatically:

- Its theme is the dark one (with the skin's `band`, `dark` and `bands` layers) mirrored by `autoLight` in
  `runtime.js`: same hues, each colour's contrast against black carried over to white, a canvas at least as pale
  as `#f6f8fa`, pastel glows that multiply, faint dark pattern ink, and `accent[0..2]` dark enough for 4.5:1 on
  white. Then `config.lightThemes[group]` and the skin's `light` layer override it, so a dual skin sets both
  `dark` and `light`.
- `config.tokens` and a skin's `tokens` are mirrored the same way (unless the deck scheme is light, or the skin
  forces light), then `config.lightTokens` and a skin's `lightTokens` override them.
- The deck CSS (`config.css` and slide modules' `css`), inline style colours and SVG colour attributes in its
  slides are mirrored while the band shows (`body.cr-auto-light`). Rules you scope to `.light` (for example
  `body.light .card { ... }`), values already written with `light-dark(light, dark)` and `prefers-color-scheme`
  blocks are left alone and win; the stage's `color-scheme` follows the band, so `light-dark()` resolves per band.
- Not adjusted: canvas drawing, images, keyframes, nested CSS rules and styles slide code sets after the deck
  starts. Read `document.body.classList.contains("light")` in slide code, or use `light-dark()`.

Use the [slide contrast lint](a11y.md#lint-slide-contrast) to check each slide and reveal in light and dark mode after changing
these colours. Inspect any canvas or image backgrounds that the lint cannot measure.

A band theme may still set `light: false` explicitly; it is a dark band in dark mode and derived in light mode.
Skins never change the authored `light` flag. On light bands, keep `accent[2]` dark enough for at least 4.5:1
contrast against white, where it is used as text. On dark bands, use a light `accent[2]` with at least 4.5:1
contrast against the dark base, where it is the key-chip background. Dots and crosses draw 2.5x the major grid
alpha, which is too dark on a light canvas unless `grid[3]` and `grid[4]` drop to match.

### Dark color-vision themes

Open **Slide map → Accessibility settings → Dark color-vision theme** and choose
**Protan (red deficiency)**, **Deutan (green deficiency)** or **Tritan (blue
deficiency)**. These cover the major red/green and blue/yellow deficiency
families. **Off** restores the original colors and color-scheme preference.
The selection persists per repository path in `aw-color-vision`; embeds do not
save changes. Scripts can read or change it with
`controller.colorVision("off" | "protan" | "deutan" | "tritan")`.

No separate hand-authored palettes are needed. The runtime compensates the
authored dark band colors, chrome tokens, deck CSS, initial inline styles and
SVG color attributes programmatically. It estimates lost color information
using the full-severity linear-sRGB matrices from
[Machado, Oliveira and Fernandes (2009)](https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html),
redistributes that signal into the other channels, and preserves each source
color's relative luminance (within 8-bit rounding). This is an enhancement,
not a simulation of deficient vision or a guarantee of distinguishability.

Selecting a family uses dark mode in an `auto` deck without overwriting its
saved scheme preference. Authored light bands are unchanged; forced-light decks
and skins keep their light appearance and disable the selector. A saved family
resumes when a dark skin is selected again. `<html data-color-vision>` reports
the selection.

As with derived light colors, images, slide-drawn canvases, keyframes, nested
CSS rules, `light-dark()` values and styles changed after startup are not
recolored. Keep labels, shapes or patterns alongside color-coded states and
review the rendered slides with people who have color-vision deficiencies.

Never add skin-specific styling logic to `runtime.js` or to slide code. If a look needs a new knob, add it to the runtime as data, with a default that keeps today's look. Then type it in `runtime.d.ts` and document it here.

First load `SKILL.md` and `brand.md`. `mechanics-styling.md` describes the band `THEME`s that skins overlay. Everything is public (`content-rules.md`).

## Steps

1. **Brief.** Write one line on the room or mood (bright projector, print, retro, calm kiosk) and what changes. Pick a short lowercase name (the URL value), plus a `title` and `summary`. The T toast, keyboard help and share dialog show them. For a product skin, research the product's visual identity first (`default-deck-theme.md` §Theme designer) and start from its landing page: `node .github/skills/cracktro/refresh/brand.mjs <landing-url>` returns its colour ramps, fonts and a `skin` seed (`base`, `pal`, `accents`, `uiAccent`). Do not keep the starter's green grid unless it is the product's identity.
2. **Background.** Override band themes in layers; later layers win:
   - `band` applies to every band.
   - `dark` or `light` applies by the band's own `light` flag.
   - `bands: { <group>: {...} }` applies to one band.

   Prefer `dark` over `band`, so the light concept bands (mindset, trust) keep their readable grey.

   Fields:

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
   | `music`, `prog` | the band's music and its per-step shifts |
3. **Chrome.** `tokens` colours the nav buttons, dots, minimap and dialogs: `--ui-accent`, `--ui-bg`, `--ui-line`, `--ui-fg`, `--ui-hi`, `--ui-dot`. Any other `--*` token is also set on `:root`, so deck CSS can read it. Keep one accent hue.

   The first-paint loader (`#cracktro-loader` in `index.html`, shown before any script runs) takes the skin's first-band `base` as `--ld-bg` (light bands also get dark `--ld-fg`, `--ld-muted` and `--ld-track`) and `--ui-accent` as `--ld-accent`. Override with `loader: { "--ld-bg": …, "--ld-fg": …, "--ld-muted": …, "--ld-accent": …, "--ld-track": …, "--ld-font": …, "--ld-size": … }`; `create({ loader: { tokens } })` sets them for every skin. The runtime saves each skin's values in localStorage `aw-loader`, so they apply from the next visit's first paint (the first visit uses the `index.html` defaults). Keep `--ld-font` a system font list: a webfont would delay the first paint.
   A skin may also carry `css`: a stylesheet the runtime applies only while that skin is active, after the deck CSS
   and derived light rules, for looks that restyle runtime parts (band headers, kickers, letter titles). It is not
   mirrored for light mode or color vision, so write it for the skin's own scheme (usually with `scheme` set), and
   prefer `tokens` when a colour is all that changes.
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
   | `ui` | button-click feedback multiplier (default 1, already subtle); 0 silences clicks |
   | `music` | `false` plays only the transition whoosh; a `music` key of the synth declaration (such as `title`, `process`, `finale`) plays that theme for every band |

   Grep `CracktroDeck.synth(` and read its `music` keys.
6. **Brand check** (`brand.md`): neutral canvas, one accent hue, no rainbow; Mona Sans stays the default sans. Body text `#e6edf3` needs at least 7:1 contrast and muted `#8b949e` at least 4:1 against the brightest glow overlap (`base` plus each `pal` colour). On a light deck, check `#1f2328` (7:1) and `#59636e` (4.5:1) against the darkest overlap instead: `base` multiplied by every glow, then a major pattern mark. Never use red and green alone for opposing states. To check contrast, pass background colours as arguments:
   ```bash
   node -e 'const L=h=>{const c=h.match(/\w\w/g).map(x=>parseInt(x,16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};const r=(a,b)=>{const[x,y]=[L(a),L(b)].sort((p,q)=>q-p);return((x+.05)/(y+.05)).toFixed(2)};for(const bg of process.argv.slice(1))console.log(bg,"text",r("e6edf3",bg),"muted",r("8b949e",bg))' 030a18 06285e 0b3166
   ```
7. **Add it** to `SKINS` in `deck.js`. Entry order is the T cycle. The default is `create({ skin })`, else the first entry. Then run `node --check docs/public/cracktro/deck.js`.
8. **Favicon.** When the skin becomes the deck's first (default) skin, redraw `favicon.svg` in its `base` and hero hue from the repository's own icons and logo, and keep it linked from `index.html` (`default-deck-theme.md` §Favicon). Every deck ships a favicon; a skin that only cycles in with T leaves it alone.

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

1. Follow the Preview loop in `SKILL.md`. Open `http://127.0.0.1:4329/cracktro/?skin=<name>#security` (dark band), `#stop-manually-translating-intent-into-code` (light band) and the title slide, and capture `.stage` for each.
2. Press T and Shift+T:
   - The toast shows the title and summary.
   - `document.documentElement.dataset.skin` matches the name.
   - The share dialog (S) has a Theme option whose link carries `skin=<name>`.
3. These should resolve as designed:
   - `getComputedStyle(document.documentElement).getPropertyValue("--display")`, and the same for `--sans`, `--mono` and `--ui-accent`.
   - `CracktroDeck.font("mono")`.
4. Turn sound on (M) and move across bands: the music, wave and echo match the brief.
5. Run from `docs/`:
   - `npm run check:cracktro`.
   - `npx playwright test tests/talk.spec.ts -g "skin"`. The deck test cycles every skin, so it covers a new one.
   - If you changed `runtime.js`, keep the perf guard green (`perf.md`).
6. In the PR, attach the `.stage` captures for each skin (`SKILL.md` Pull requests).
