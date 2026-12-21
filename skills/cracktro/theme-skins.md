# Cracktro skins: shipped and built-in

Load when choosing, extending or adding a shipped skin. Router and rules for every skin: [theme.md](theme.md);
designing a new skin: [theme-design.md](theme-design.md).

## Choosing a skin

- Viewers: T cycles forward, Shift+T back; `?skin=<name>` or `#<id>&skin=<name>` picks one; the last pick
  persists in `localStorage["aw-skin"]`, keyed with the repo path like every viewer preference (`mechanics-styling.md` "Themes, sound and audio isolation").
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
| `github` | GitHub Universe light or Primer dark, with a flat canvas and GitHub green (default for the tutorial and light starter). |
| `academic` | White canvas, navy serif headings, quiet citation styling and no music, for research talks. |
| `dracula` | Dracula dark or a white light canvas with Alucard hues, Dracula code panels, editor windows and device frames, for coding demos. |
| `business` | White canvas, bold sans headings, tabular figures, KPI colours and no music, for product, sales and executive reviews. |

- Classic skins turn off pattern and glows across the tutorial deck; patterned skins overlay dark bands only, so
  light bands stay readable.
- `graphite` sits near the text-contrast minimum: its `#2c2c2c` base gives `#8b949e` muted text about 4.54:1 and
  `#e6edf3` body about 11.82:1. Keep its dots dark and glows off; brighter overlays drop below 4.5:1.
- Pattern `ang` is radians: `0` horizontal lines, `Math.PI / 2` vertical stripes, `-Math.PI / 4` diagonal hatching.
- Rerunning the scaffold preserves an existing `deck.js`; add new entries to its `SKINS` to adopt them. The minimal
  starter leaves skins to the author; the light starter lists `paper`, `print`, `sky`, `github`, `academic`, `business` and `dracula`.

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
