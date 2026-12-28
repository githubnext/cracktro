---
keywords: theme skins, built-in themes, skin selection, shipped skins, palette, fallbackSkin, --skin, project name hash, Lab Paper, scientific figures
---

# Cracktro skins: shipped and built-in

Follow [skin rules](theme.md) for all skins and [design steps](theme-design.md) for new ones.

## Choosing a skin

For a new talk, honor an explicit choice or brand first, then prefer a clear topic,
audience or venue match. Hosting code on GitHub alone is not a reason to use `github`.
If no look clearly fits, keep the project-specific `skin` seeded by `--minimal` or
`--scheme light`; pass `--skin NAME` to seed a chosen built-in instead. For other authoring paths, use the same fallback:

```sh
node --input-type=module -e 'import { fallbackSkin } from "./skills/cracktro/scaffold.mjs"; console.log(fallbackSkin(process.argv[1], process.argv[2]))' "project-name" auto
```

Adjust the import to the installed skill. Set `create({ skin })` to the result and
include that built-in in `skins`. The scaffold hashes the trimmed, lowercased origin
repository name (otherwise the supplied title or project folder). `auto` and `dark`
use dual-scheme skins; `light` adds paper, ink and pastel looks. Record the fallback
in the rationale, not as evidence of a topic match. Don't reselect on a refresh.

- Viewers: T cycles forward, Shift+T back; `?skin=<name>` or `#<id>&skin=<name>` picks one; the last pick
  persists in `localStorage["aw-skin"]`, keyed with the deck directory like every viewer preference (`mechanics-styling.md` "Themes, sound and audio isolation").
  A URL or saved choice overrides the starter default.
- The tutorial starter ships these, in cycle order:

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
| `aurora` | A slowly swirling, blurred rainbow gradient mesh in the style of a macOS wallpaper, animated in CSS. |
| `github` | GitHub Universe light or Primer dark, with a flat canvas and GitHub green (default for the auto tutorial). |
| `academic` | White canvas, navy serif headings, quiet citation styling and no music, for research talks. |
| `dracula` | Dracula dark or a white light canvas with Alucard hues, Dracula code panels, editor windows and device frames, for coding demos. |
| `science` | White figure-ready canvas, Helvetica/Arial type, Okabe–Ito data hues, math type and booktabs tables, for biology, medicine and chemistry talks. |
| `business` | White canvas, bold sans headings, tabular figures, KPI colours and no music, for product, sales and executive reviews. |
| `editorial` | Warm newsprint, italic serif headlines and double oxblood rules for essays and interviews. |
| `fieldbook` | Pale survey crosses, typewriter headings and dashed frames for field reports and expeditions. |
| `workshop` | Rounded display type, violet dot paper and raised note cards for classes and group exercises. |
| `poster` | Heavy uppercase headlines, vermilion blocks and hard shadows for launches and rallies. |
| `gallery` | Light-weight sans titles, spaced captions and fine gold frames for portfolios and photography. |
| `circuit` | Monaspace Neon headings and copper traces for embedded systems and hardware makers. |
| `folio` | Palatino small caps, italic captions and russet rules for archives and digital humanities. |
| `tempo` | Wide, heavy Mona Sans italics and violet accents for electronic music and audio software. |
| `transit` | Frutiger-style wayfinding, tabular numbers and blue route markers for urban planning and public transport. |
| `storybook` | Heavy Bookman-style serif titles and leaf-green frames for children's authors and librarians. |
| `broadcast` | Condensed scoreboards, tabular clocks and stadium contrast for sports production. |
| `courtroom` | Serif authority, restrained exhibit rules and clear citation margins for legal analysis. |
| `weather` | Forecast-map blues, time-horizon markers and legible alert and uncertainty colors. |
| `flightdeck` | Instrument-panel contrast, tabular readouts and distinct checklist and caution states. |
| `playbill` | Black-and-cream theatre typography, cast credits and formal act-break rules. |
| `tabletop` | Parchment, ruled stat blocks and deep red accents for role-playing adventures. |
| `comics` | Bold panel borders and speech-balloon cards for sequential stories. |
| `recipe` | Warm kitchen whites and ingredient and step cards for home cooks. |
| `pattern` | Cutting-grid marks, stitch lines and measured details for textile makers. |
| `chalkboard` | Dark board, chalk-like type and spare rules for math educators. |
| `labpaper` | Off-white lab paper, cobalt labels and gridded `.labpaper-figure` panels for technical talks and simulators. |
| `koka` | Pale yellow canvas, curved red margin and white code panels inspired by Daan Leijen's Koka slides. |

- Classic skins turn off pattern and glows across the tutorial deck; patterned skins overlay dark bands only, so
  light bands stay readable.
- `graphite` sits near the text-contrast minimum: its `#2c2c2c` base gives `#8b949e` muted text about 4.54:1 and
  `#e6edf3` body about 11.82:1. Keep its dots dark and glows off; brighter overlays drop below 4.5:1.
- Pattern `ang` is radians: `0` horizontal lines, `Math.PI / 2` vertical stripes, `-Math.PI / 4` diagonal hatching.
- `aurora`: two transform-animated gradient layers (`body::before`, `body::after`) beneath
  `canvas.cr-bg` scrim. Dark → 55% over jewel tones; light → 82% over bright hues.
  Each stop under scrim: 7:1 body, 4.5:1 muted. Avoid blend modes and brightening filters.
  `prefers-reduced-motion` or Q → freeze layers.
- Rerunning the scaffold preserves an existing `deck.js`; add new entries to its `SKINS` to adopt them. The minimal
  starter exposes the built-ins; the light starter lists `paper`, `print`, `sky`, `github`, `academic`, `dracula`,
  `science`, `business`, `editorial`, `fieldbook`, `workshop`, `poster`, `gallery`, `circuit`, `folio`, `tempo`,
  `transit`, `storybook`, `broadcast`, `courtroom`, `weather`, `flightdeck`, `playbill`, `tabletop`, `comics`,
  `recipe`, `pattern`, `chalkboard`, `labpaper` and `koka`.

### Image direction for community skins

Plan optional art via `CracktroDeck.skins[name].imageStyle` (guidance only).
Keep labels/titles live. Skin changes preserve existing images.

| Skin | Direction |
|---|---|
| `circuit` | Light one chip from the side in a top-down macro, with copper traces on matte solder mask. Use actual board photos or schematics for pinouts. |
| `folio` | Use credited scans for evidence. Generate only decorative woodcuts in russet ink on ivory, without lettering or seals. |
| `tempo` | Crop tightly around a synth knob with violet rim light and exposure trails on black. Plot waveforms from real audio. |
| `transit` | Draw a vehicle side-on in flat cobalt and white over one ground line. Build maps and station labels from verified data. |
| `storybook` | Layer torn moss, ochre and cream paper with soft shadows. Give one character a clear silhouette and leave the facing page open for text. |
| `broadcast` | Use a licensed sideline action photo with stadium lights and dark negative space. Keep scores, clocks and team names as live text; source logos and statistics. |
| `courtroom` | Use a neutral still life of a closed case file, blank paper and evidence tabs. Never generate legal documents, citations, seals or purported evidence. |
| `weather` | Build maps and forecast graphics from verified meteorological data. Decorative cloud imagery should carry no labels or imply a specific forecast. |
| `flightdeck` | Use licensed aircraft or simulator panel photography with no legible fabricated readings. Keep procedures, checklists and instrument values as verified live text. |
| `playbill` | Use a licensed theatre performance photograph with a restrained spotlight and dark negative space. Keep cast credits, titles and act numbers as live text. |
| `tabletop` | Use decorative parchment maps or inked objects; draw encounter statistics and map labels from authored data. |
| `comics` | Illustrate sequential panels with clear gutters; leave balloons empty for live text. |
| `recipe` | Show a dish or ingredients in soft window light; keep quantities and instructions as live text. |
| `pattern` | Show fabric swatches and cutting pieces; draw measurements and labels from verified pattern data. |
| `chalkboard` | Use spare chalk marks as decoration; build formulas, graphs and derivation steps as accessible authored content. |
| `labpaper` | Draw diagrams and plots from authored data; use white graph paper, navy labels and cobalt annotations. |

## Built-in skins

The runtime ships frozen skins on `CracktroDeck.skins`. List one in `config.skins` or spread it to extend it:

```js
skins: {
  github: CracktroDeck.skins.github,
  // or a variant with per-band accents:
  // github: { ...CracktroDeck.skins.github, bands: { evidence: { accent: ["#583af7", "#ae85ff", "#583af7", "#ece6ff"] } } },
},
skin: "github", // make it the default
```

`editorial`, `fieldbook`, `workshop`, `poster`, `folio`, `transit`, `storybook`, `tabletop`, `comics`, `recipe` and
`pattern` keep their paper backgrounds in dark mode. `chalkboard` uses a dark board except in forced-light decks,
where it uses a light-paper fallback.
`gallery`, `circuit` and `tempo` follow the deck scheme, switching between a near-black and an off-white canvas.
These skins use system fonts and starter font fallbacks, so check line breaks on the presentation machine,
especially for `poster`'s uppercase headings and `fieldbook`'s fixed-width titles.

`github` pairs the GitHub Universe 2026 light look from the
[factory mindset deck](https://github.com/githubnext/the-factory-mindset) with a Primer dark palette:

- Follows the deck's scheme: `light` and `dark` layers use flat `#f1f5f2` and `#0d1117` canvases, no pattern,
  glows or drift. Override `bands`, `light` or `dark` for more hues; keep `accent[2]` at least 4.5:1 against the
  band canvas.
- `type` sets Mona Sans and Monaspace Neon families; the deck must still load the faces (starters do: `type.faces`
  in their `deck.js`).
- `css` sets regular-weight titles and band headers, two-tone light-mode band titles, outlined tiles without glows.
- `tokens` (dark) and `lightTokens` (light) set `--ui-accent` and `--gh-*` for slide CSS: `--gh-canvas`, `--gh-ink`,
  `--gh-ink-2`, `--gh-ink-3`, decorative `--gh-muted` and `--gh-rule`, and `--gh-green`, `--gh-blue`,
  `--gh-purple`, `--gh-pink`, `--gh-orange`, `--gh-mustard` for strokes, fills and large headings, each with a
  `-ink` variant at ≥ 4.5:1 for small text. Write `var(--gh-ink, #1f2328)` so other skins keep a fallback.
- Every skin receives an opaque `--surface` by default in both schemes; the GitHub skin matches it to
  `--gh-canvas`. Use it for text containers and keep any skin override opaque.
- `sound` uses sine waves with a short echo; loader colours derive from the selected scheme.

When the author chooses `github` and the `asset-generator` MCP (`asset-generator-mcp`) is enabled and the host
allows images, suggest a GitHub-branded opener or framed product screenshot per the
[GitHub skin slide playbook](asset-generator.md#github-skin-slide-playbook); otherwise use the skin's typography
and tokens.

To add a built-in: put its data next to `GITHUB_SKIN` in `runtime.js`, add it to `BUILTIN_SKINS` and its type to
`API.skins` in `runtime.d.ts`, list it in the starters, and extend the starter contrast tests in
`scaffold.test.mjs`.

### Academic

Use `skins: { academic: CracktroDeck.skins.academic }, skin: "academic"` in the
deck configuration. It stays light regardless of viewer preference, with a
flat white stage, Georgia headings, a system sans-serif body and muted navy
citations. It does not change slide content or add a bibliography; register
sources and paper locators as usual. This is the default recommendation for
Paper2Cracktro, not a change to the tutorial's default skin.

Use `--academic-ink`, `--academic-navy`, `--academic-muted` and
`--academic-rule` with fallbacks in custom slide CSS. Figures retain their
authored palettes; check marks, labels and legends on white rather than
assuming the skin recolors them.

### Lab Paper

Use `skins: { labpaper: CracktroDeck.skins.labpaper }, skin: "labpaper"`
to apply the scientific look of the standalone LLGuidance lecture. It stays light
regardless of viewer preference, with system sans headings, monospace labels
and no music. The skin does not add the lecture's layout, diagrams or simulators.

Use `.labpaper-figure` on a `figure` with a `figcaption` for a white panel
with a ruled frame and pale caption strip. Use `.labpaper-grid` on the
plot area for a fine grid and `.labpaper-output` on a `pre` or `output`
for a navy readout. ANSI blocks pick up the navy background automatically.
For custom slide CSS, use `--labpaper-ink`, `--labpaper-muted`,
`--labpaper-rule` and `--ui-accent` with fallbacks for other skins.

### Koka

Use `skins: { koka: CracktroDeck.skins.koka }, skin: "koka"` for the look of
[Daan Leijen's Koka overview slides](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/koka-2012-overviewkoka.pdf).
The skin stays light regardless of viewer preference, with a pale yellow canvas, a curved red left margin,
Calibri-style headings and no music. Leave the stage's left edge clear for the decorative margin. No fonts or
artwork from the reference deck are bundled.

The `ansi` helper uses square white code panels with thin red borders. Use ANSI `34` for keywords, `36` for types,
`31` for strings and `32` for comments. For custom slide CSS, use `--koka-ink`, `--koka-red` and `--koka-code`
with fallbacks for other skins.

### Dracula

Use `skins: { dracula: CracktroDeck.skins.dracula }, skin: "dracula"` for coding demos. It follows the deck's
scheme: dark uses the [Dracula](https://draculatheme.com) `#282a36` canvas with faint purple, pink, cyan and green
glows; light uses a flat white canvas with the darker Alucard hues. Band titles get a purple-to-pink gradient and
kickers turn pink.

- Code stays vibrant in both schemes: `ansi` panels and kinetic code panels use the Dracula panel, current-line
  highlight and a pink marked-line edge. ANSI colours map to Dracula: `31` red, `32` green, `33` yellow, `34` purple,
  `35` pink, `36` cyan, `90` comment (lightened to 4.5:1). Orange has no ANSI slot; write `38;2;255;184;108`.
- A Dracula syntax recipe: keywords `35`, strings `33`, functions `32`, types `3;36`, numbers and constants `34`,
  parameters orange, comments `90`.
- `type.mono` prefers JetBrains Mono, Fira Code or Cascadia Code when installed; the deck still has to load a face
  to guarantee it.
- `tokens` and `lightTokens` set `--dracula-canvas`, `--dracula-panel`, `--dracula-ink`, `--dracula-ink-2`,
  `--dracula-ink-3`, decorative `--dracula-line` and `--dracula-comment`, and `--dracula-purple`, `--dracula-pink`,
  `--dracula-cyan`, `--dracula-green`, `--dracula-orange`, `--dracula-yellow`, `--dracula-red`. Every hue and ink
  token reads at 4.5:1 on its scheme's canvas. Write `var(--dracula-pink, #a3144d)` so other skins keep a fallback.

### Dracula slide templates

`CracktroDeck.skins.dracula.slideTemplates` holds opt-in factories; their CSS ships in the runtime, so they keep
their Dracula look under any skin.

**`codeTour`**: a stepped walk through one file in an editor window. Entry shows the first stop; each → lights the
next stop's `lines` (absolute numbers from `first`; `[]` for the whole file), dims the rest, scrolls them into view
and swaps the note. Steps, screen-reader descriptions, `still` and a reading-view equivalent are wired for you.

```js
// deck/handler-tour.js
const E = "\x1b[", K = `${E}35m`, F = `${E}32m`, S = `${E}33m`, C = `${E}90m`, R = `${E}0m`;
CracktroDeck.slide({
  id: "handler-tour",
  build: () => CracktroDeck.skins.dracula.slideTemplates.codeTour({
    group: "code", kicker: "Code tour", title: "One request, three checks",
    file: "src/handler.js", first: 12,
    code: [
      `${K}export function${R} ${F}handle${R}(req) {`,
      `  ${C}// reject anonymous calls${R}`,
      `  ${K}if${R} (!req.user) ${K}return${R} ${F}deny${R}(${S}"login"${R});`,
      `  ${K}return${R} ${F}reply${R}(req.user);`,
      `}`,
    ],
    stops: [
      { lines: [12], note: "One exported entry point." },
      { lines: [13, 14], note: "Anonymous requests stop here." },
      { lines: [], note: "Everything else gets a reply." },
    ],
  }),
});
```

**`device`**: a titled slide with one screenshot (`src` and required `alt`) or element (`content`) in a frame.
`kind` is `browser` (default, with `url`), `editor` or `terminal` (with `frameTitle`), `phone` or `laptop`; add an
optional `caption`. Keep screenshots in the deck folder and capture them at the frame's aspect: about 9:19.5 for
`phone`, 16:10 for `laptop`; the image is cropped from the top.

```js
CracktroDeck.slide({
  id: "mobile-review",
  build: () => CracktroDeck.skins.dracula.slideTemplates.device({
    group: "code", title: "Review from your phone", kind: "phone",
    src: "assets/review-phone.png", alt: "A pull request review open on a phone", caption: "The same diff, on the go",
  }),
});
```

**`frame(options)`** returns the frame element alone, with the same `kind`, `title`, `url`, `src`/`alt` or `content`
options and an optional group `label`; size it with your slide's CSS. Use it to put an `ansi` panel in an editor
window, a terminal transcript beside a diagram, or a mock UI built from DOM nodes next to the code that renders it.

### Science

Use `skins: { science: CracktroDeck.skins.science }, skin: "science"` for
life-science, clinical and chemistry talks: lab meetings, journal clubs, grand
rounds, conference abstracts and thesis defences. It follows the habits of
those rooms and of journal figure guides (Nature research figure guide;
Wong 2011, *Nature Methods* 8:441):

- **White, flat stage**, light regardless of viewer preference, so figures
  exported from Prism, R, matplotlib or ImageJ sit on the slide without a box.
  No pattern, glows, drift or music.
- **Helvetica/Arial for everything**, ink-black sentence headlines (the
  assertion–evidence style: the title states the finding, the figure is the
  evidence), tabular lining numerals, and an upright system monospace for
  sequences, SMILES and accession IDs.
- **Okabe–Ito hues** as `--sci-*` tokens, plus `-ink` variants at ≥ 4.5:1 for
  labels; a viridis `--sci-sequential` and a blue–grey–vermillion
  `--sci-diverging` gradient for colour bars and heat maps.
- **Math type**: `CracktroDeck.math` formulas and the Show the math panel use
  `--sci-math` (STIX Two Math, Cambria Math, Latin Modern Math, then the
  browser's math font). `.stage sub` and `sup` no longer push line spacing.
- **Booktabs tables** (rules above, below and under the header only, no
  vertical lines) and muted `figcaption` text whose leading `<b>` panel label
  (A, B, …) stays ink.

It changes no slide content. Charts keep their authored colours; write them
with the tokens and a fallback so other skins still render:

| Token | Use |
|---|---|
| `--sci-ink`, `--sci-ink-2`, `--sci-muted` | Text: primary (≥ 7:1), secondary (≥ 7:1), muted (≥ 4.5:1) |
| `--sci-axis`, `--sci-grid`, `--sci-rule` | Axis lines and ticks, optional light gridlines, decorative rules |
| `--sci-accent` | The one highlight hue for kickers, citations and the story series |
| `--sci-c1` … `--sci-c6` | Categorical series in order: blue, vermillion, bluish green, reddish purple, sky blue, orange. `c1`–`c4` reach 3:1 on white; give `c5` and `c6` a 2px stroke, a marker shape or a direct label |
| `--sci-blue`, `--sci-vermillion`, `--sci-green`, `--sci-purple`, `--sci-sky`, `--sci-orange`, `--sci-yellow`, `--sci-black` | Okabe–Ito by name, for fixed meanings (treatment vs control); each colour except black has a `-ink` text variant |
| `--sci-band` | Translucent fill for confidence bands and shaded intervals |
| `--sci-sequential`, `--sci-diverging` | `linear-gradient` values for colour-bar legends |
| `--sci-math` | Font list for MathML |

Field conventions to keep when authoring for this skin (see
[data-stories.md](data-stories.md) for the general rules):

- **Axes:** open L-shaped axes (no top or right spine), outward ticks, labels
  with units in parentheses ("Concentration (µM)"), log axes labelled as such
  for dose–response; gridlines only when values are read off the chart.
- **Uncertainty:** show the points (strip or dot plot) with mean or median and
  error bars, and state in the caption whether bars are SD, SEM or 95% CI and
  the n per group. Survival uses Kaplan–Meier steps with censor ticks and a
  numbers-at-risk row; effect sizes use a forest plot with a line of no effect.
- **Significance:** show the effect and [uncertainty](statistical-validity.md#how-large-and-how-uncertain).
  If reproducing a paper's asterisks, explain its cutoffs, test and multiplicity
  adjustment in the caption. `ns` does not mean equivalent.
- **Micrographs and gels:** a labelled scale bar, never a magnification alone.
- **Chemistry:** quote element symbols so they stay upright, e.g.
  `CracktroDeck.math('"CO"_2 + "H"_2"O" -> "H"_2"CO"_3')`; type ⇌ directly for
  an equilibrium. Show structures as authored SVG or images with alt text.
- **Medicine:** a disclosures slide after the title when the venue requires it,
  and abbreviations expanded on first use.
- **Colour:** never red versus green alone; pair hue with shape, dash or a
  direct label.

```js
// A bar of mean ± SEM with the points and a significance bracket.
const y = CracktroPlot.linear([0, 40], [360, 40]);
const axis = "var(--sci-axis, currentColor)";
const series = (i) => `var(--sci-c${i}, currentColor)`;
s("line", { x1: 80, x2: 80, y1: 40, y2: 360, stroke: axis, "stroke-width": 2 });  // y axis, no top or right spine
s("rect", { x: 140, width: 80, y: y.position(24), height: 360 - y.position(24), fill: "none", stroke: series(1), "stroke-width": 3 });
s("line", { x1: 180, x2: 180, y1: y.position(24 - 3.1), y2: y.position(24 + 3.1), stroke: axis, "stroke-width": 2 });  // ± SEM
s("text", { x: 260, y: y.position(36) - 8, "text-anchor": "middle", fill: "var(--sci-ink, currentColor)" }, "**");
```

### Business

Use `skins: { business: CracktroDeck.skins.business }, skin: "business"` for
product reviews, roadmaps, sales pitches, QBRs and executive updates. It stays
light regardless of viewer preference (bright rooms, screen shares and PDF
exports), with a flat white stage, bold system sans-serif headings in near-black,
uppercase blue kickers, lining tabular figures so numbers align in tables and
KPI tiles, card-style band tiles with a soft shadow, and no background music.

Tokens for custom slide CSS, always with fallbacks
(`var(--biz-up, #067647)`):

| Token | Use |
|---|---|
| `--biz-ink`, `--biz-ink-2`, `--biz-muted` | Headings and body (≥ 7:1), secondary copy (≥ 7:1), captions and footnotes (≥ 4.5:1). |
| `--biz-accent` | Text-safe brand blue for links, labels and the one number that matters. |
| `--biz-blue` | Bars, fills and large strokes; not small text. |
| `--biz-up`, `--biz-down`, `--biz-warn` | Positive deltas, negative deltas and at-risk status; all ≥ 4.5:1 on white. Pair each with a sign or arrow (`▲ 12%`) so meaning never relies on colour alone. |
| `--biz-rule`, `--biz-tint`, `--biz-highlight` | Decorative dividers, tinted panels and callout fills; never text. |

The skin does not change slide content. For PM and sales content:

- Lead with the answer: the first content slide states the decision, ask or
  headline outcome in one sentence; the rest of the deck is evidence.
- Keep one message per slide and write titles as conclusions
  ("Activation rose after onboarding v2"), not topics ("Activation").
- Follow a short arc: customer problem → impact (cost, time, risk) → solution →
  proof (metrics, customer quotes, logos) → plan or roadmap → the ask and next
  steps with owners and dates.
- Pick archetypes from [slide-patterns-archetypes.md](slide-patterns-archetypes.md):
  Animated dashboard for KPIs, Measured chart for trends, Side-by-side race for
  before and after, Stepped timeline for roadmaps, Brand Grid for customer logos
  and Clickable explorer for live demos or pricing tiers.
- Show at most four KPIs per slide, each with its unit, period and comparison
  (target, prior period or baseline). Use `CracktroMeasurements`
  ([data-story-apis.md](data-story-apis.md)) for measured figures;
  [never invent measurements](content-rules.md), and label
  forecasts, targets and pipeline estimates as such.
- Put sources, definitions and caveats in speaker notes or evidence, not on the
  slide; use the notes for objection handling and talk tracks.
- Keep customer names, revenue and pipeline data out of public decks unless the
  host's content policy allows them.

### Community skins

These skins change visual treatment only; they do not add, infer or replace slide content. Use
`skins: { broadcast: CracktroDeck.skins.broadcast, courtroom: CracktroDeck.skins.courtroom,
weather: CracktroDeck.skins.weather, flightdeck: CracktroDeck.skins.flightdeck,
playbill: CracktroDeck.skins.playbill }` to list them in a deck. Their `imageStyle` fields are optional-artwork
guidance. Scores, citations, forecasts, procedures and credits must remain author-supplied content.

| Skin | Author-facing styling |
|---|---|
| `broadcast` | Dual dark/light scoreboard styling, condensed headlines and tabular figures. Optional `.broadcast-scorebug`, `.broadcast-clock`, `.broadcast-live`, `.broadcast-replay` and `.broadcast-replay-enter` classes; the entry animation respects reduced motion and the viewer's motion toggle. Use live text for scores and clock values. Tokens: `--broadcast-ink`, `--broadcast-muted`, `--broadcast-rule`, `--broadcast-panel`, `--broadcast-live`, `--broadcast-alert`. |
| `courtroom` | Light-only serif styling with exhibit rules and citation colors. Optional `.courtroom-exhibit` and `.courtroom-citation` classes. Tokens: `--courtroom-ink`, `--courtroom-muted`, `--courtroom-rule`, `--courtroom-citation`, `--courtroom-navy`. |
| `weather` | Dual dark/light forecast palette and distinct alert, watch and uncertainty tokens. Optional `.weather-alert`, `.weather-watch` and `.weather-uncertain` classes. Tokens: `--weather-alert`, `--weather-alert-bg`, `--weather-watch`, `--weather-watch-bg`, `--weather-uncertain`. Maps and forecast values must come from verified data. |
| `flightdeck` | Dual dark/light instrument palette and tabular readouts. Optional `.flightdeck-instrument`, `.flightdeck-checklist`, `.flightdeck-safe`, `.flightdeck-caution` and `.flightdeck-danger` classes. Tokens: `--flightdeck-safe`, `--flightdeck-caution`, `--flightdeck-danger`; do not use color alone for operational status. |
| `playbill` | Dual dark/light theatre palette with serif display type. Optional `.playbill-credits` and `.playbill-act-break` classes for author-provided credits and act markers. Tokens: `--playbill-ink`, `--playbill-muted`, `--playbill-rule`, `--playbill-red`, `--playbill-gold`. |

### GitHub slide templates

`CracktroDeck.skins.github.slideTemplates` holds two opt-in factories; call one from a slide module's `build`.
Selecting the skin adds no slides and switching skins removes none. Artwork ships beside `runtime.js`; no
downloads or extra script tags.

**`mona`**: a title slide inspired by [The Factory Mindset](https://github.com/githubnext/the-factory-mindset);
Mona glides behind the GitHub Universe tessellation. Keep the title to one or two lines; `kicker` is optional.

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

**`floatingMona`**: the full-body Mona from the [gh-aw deck](https://github.com/github/gh-aw) enters from the
left and bobs beside the content. Takes `aw.concept` options except `mascot`; defaults to `layout: "center"`.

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

Both show stationary artwork under reduced motion. Use Mona sparingly and follow
[GitHub's mascot guidelines](https://brand.github.com/graphic-elements/mascots).
