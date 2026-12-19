# Brand Grid

A slide type for customer and product logos. By default, the space the logos fill and their turnover carry the scale, without captions or numbers. The engine is `engine/brand-grid.js` (`window.CracktroBrandGrid`, types `CracktroDeck.BrandGrid` in `engine/runtime.d.ts`). It is opt-in: `scaffold.mjs` never copies it.

Load this file when adding, configuring or reviewing a slide that shows third-party logos. Brand rules come from `.github/skills/brand-guidelines-research/SKILL.md`; never put a logo on a slide without its record.

## Rules (mandatory)

- Show only real, consenting customers, one logo each. Never duplicate a logo, invent a customer or imply that turnover means newly acquired customers.
- Keep the logo field free of captions, cards, borders and shadows. If you opt into a centre overlay, keep it inside `reserve` and label what it measures. The background is pure white `#FFFFFF` in every theme; it cannot be overridden.
- Public decks use `compliance: "strict"` (the default): only `verified` brands with an approved white-background variant are shown, and every excluded brand is reported. `draft` previews unknown brands with conservative fallbacks and a "Draft" tag; never publish a draft.
- A missing or `unknown` record means research, not a guess: run the Brand Guidelines Research skill for those brands only.
- `validate()` covers layout and motion only. Legal permission, trademark authorization and showcase consent always need human review (`report.review`).
- Synthetic demonstration data (`BrandGrid.synthetic`) must say so in the notes and the accessible name; reference decks never mix it with real brands.

## Install in a deck

Paths name gh-aw's layout: elsewhere, replace `.github/skills/` with the installed skill directory (`.agents/skills/`), here and in the research skill's commands. Brand research is a separate skill; install it per [setup-install.md](setup-install.md#install).

```bash
node .github/skills/cracktro/brand-grid/catalog.mjs install --dir docs/public/cracktro   # <deck>
```

`install` copies `brand-grid.js`, `simple-icons-index.js` (the searchable upstream index), `brand-registry.js` (the compiled registry) and, unless `--no-font`, `brand-fonts/SimpleIcons.woff2` with its licence and disclaimer. Load the scripts after `runtime.js` and before `deck.js`. The font is fetched only when a Brand Grid slide that shows an upstream glyph is entered.

```js
// deck.js: a header-less solo row on a pure white band, the concept-slide template (concept-style.md)
const BG = window.CracktroBrandGrid;
slides.push(BG.slide({
  group: "customers",
  upstream: window.CracktroSimpleIcons,
  registry: window.CracktroBrandRegistry,
  fontUrl: "brand-fonts/SimpleIcons.woff2",
  brands: ["github", "npm", "kubernetes"], // most prominent first
  notes: "...",
}));
// create({ ..., solo: { customers: "Customers" }, themes: { customers: BG.theme() } })
```

Give every Brand Grid slide its own `group`, list it in `solo` and set `themes[group] = BG.theme()`. That way the band, letterbox and slide are all white. `title`/`subtitle` exist for other decks but are off by default: logos only.

### Prioritize brands

Set `priority` on individual entries in `brands`, for example
`brands: ["github", { id: "npm", priority: 10 }, { id: "kubernetes", priority: 5 }]`.
Use a finite non-negative number. Strings and entries without a score count as zero;
higher scores join earlier reveal waves and claim cells closer to the centre, with input order
breaking ties. Explicit `anchors` still take precedence.

When any priority is positive, the grid keeps the highest-ranked brands in place
from saturation through the final reveal. Turnover uses only unpinned cells on the
grid's outer edge. If the grid overflows, it leaves at least one such cell available
when possible; a single visible slot keeps the top brand instead. The throughput
budget and unshown-brand notes still apply. Priority does not override any brand
constraints or change the choreography when all scores are zero.

## Catalog

- Upstream: `simple-icons-font` (pinned version and tarball integrity in `catalog.mjs`). Its icon data is CC0-1.0, but every mark stays its owner's trademark. A glyph is a rendering, never an approved logo variant by itself. Regenerate the index with `catalog.mjs index`; search with `catalog.mjs search QUERY`; read source and guidelines links with `catalog.mjs info SLUG`.
- Local: `local: [{ id, name, aspect, svg | src, fill, aka, meta }]` for brands missing upstream or needing their approved artwork (SVG or PNG under the deck). Do not copy upstream logos locally.
- Ids: a bare id prefers the local entry, then upstream. `si:<slug>` forces the upstream glyph and `local:<id>` forces the local entry.
- Picker: [start the deck server](#reference-slides-and-lab) and open `/brand-grid/picker.html` on its printed origin (`?font=` points at a local copy of the font for previews). It searches upstream, local and registry entries; shows each brand's compliance state, excluded reasons and open issues; recommends a mode for the selection; and prints the research command for brands without a record, a local-asset hint for brands missing upstream, and a slide snippet.

## Layout modes (thresholds are preferences)

`recommend(n)` maps the brand count to a mode; `mode` overrides it. The computed capacity always wins over the table.

| Brands | Mode | Why |
|---|---|---|
| 1–8 | spotlight | Few marks can be large: recognition first. |
| 9–16 | grid | A calm, spacious grid still reads logo by logo. |
| 17–32 | reveal | Waves keep each new group recognizable. |
| 33–64 | zoom | Fixed slots fill in progressively larger waves. |
| 65–128 | mosaic | The grid usually saturates here; throughput takes over. |
| 129–512 | wall | Capped near 96 visible; rows rotate. |
| 513+ | cohorts | The largest wall, with cohorts of logos rotating through it. |

`capacity()` computes how many logos fit at once from the stage, margins, reserved bands, each brand's minimum size, aspect, clear space and `spacing`/`density`, with a 40 px recognition floor (`minLogoHeight`). It uses deterministic grid packing, never a force simulation. On a 1920×1080 stage the synthetic set saturates at about 81–106 logos. Keep three numbers apart in notes and reviews: **brands** (all listed, each one customer), **capacity** (the most that fit at once) and **brands shown over time** (throughput, bounded by `throughputMax`).

## Storytelling sequence

One continuous plan per slide, sampled deterministically (`sample(plan, t)`) by the slide, the validator and the recorder alike:

- **A, recognition**: a few prominent brands enter the fixed slots nearest the centre.
- **B, expansion**: staggered, accelerating waves fill the remaining slots without moving or resizing existing logos. The last wave fills the available grid corners when there are at least four logos, even if some cells remain empty.
- **C, saturation**: the chosen grid is full.
- **D, throughput**: brands rotate in coordinated waves without increasing density. Anchors stay put, exposure never drops below `exposureMin`, and turnover accelerates by `rotateAccelerate`. No new rotation group starts once the throughput budget ends, even if it was waiting for its current logos to finish their exposure.
- **E, final reveal**: a stable, representative composition (`final: "current"` or `"prominent"`), held for `timing.final`. → or Space jumps here.
- **F, departure**: the exit choreography clears the white canvas, then holds it empty for `timing.conclude` before the next slide. → or Space again starts it.

Slides with no overflow skip C and D. `plan.marks` holds each phase's start time; `plan.notes` lists every compromise (such as brands beyond the throughput budget).

## Choreography

| Option | Values (default first) | Notes |
|---|---|---|
| `entrance` | `universe`, `rows`, `scatter` | `universe`: fade in fixed slots from the centre outward. |
| `rotation` | `auto`, `rows`, `regions`, `cohorts`, `columns`, `scatter` | `auto` takes the mode's choice: regions up to mosaic, rows for walls, cohorts beyond. |
| `exit` | `cascade`, `reverse`, `collapse`, `sweep` | `cascade`: a diagonal wave from the top left, the strongest closing beat. |
| `anchors` | brand ids | Kept from recognition to the end, never rotated. |
| `waves` | e.g. `[3, 8, 24]` | Explicit reveal group sizes. |
| `easing` | name or `[x1, y1, x2, y2]` | `inOutCubic` by default. |
| `timing` | `fade`, `stagger`, `waveSpread`, `hold`, `holdMin`, `accelerate`, `saturate`, `swapOut`, `swapIn`, `exposure`, `exposureMin`, `rotateEvery`, `overlap`, `rotateAccelerate`, `throughput`, `throughputMax`, `final`, `exitFade`, `exitSpread`, `conclude` | See `DEFAULTS` in the engine. Set `overlap: true` (default `false`) to start the next group while earlier swaps are fading. The interval starts at `rotateEvery` when set, with a floor of 0.05 s before and after acceleration. A group still waits for its own logos to meet their exposure. |
| `spacing`, `density`, `optical`, `maxVisible`, `minLogoHeight` | | Grid density and optical balance. |
| `reserve` | `null` or `{ w, h }` | Overlay dimensions in stage px. Omitted or `null` turns it off; anything else must have positive finite numeric `w` and `h`, or `plan()`/`capacity()` throw. Centred in the content rect, clear of logo cells. Capacity excludes any tight-grid cell that touches it before applying `density`. |
| `seed` | integer | Same seed, same plan. |

Defaults were chosen by comparing recorded alternatives (lab and reference deck):
- Entrances look alike once settled but differ in motion. `universe` keeps one focal point and grows from it; `rows` reads as a list and `scatter` as noise.
- `cascade` is a single readable diagonal. `reverse` (later arrivals depart first) is a good bookend for `universe`, `collapse` reads as regional, and `sweep` as a wipe.

## Centre counter

Set `counter` to count up to an independently sourced total, not the number of logos shown:

```js
counter: { total: 1543, label: "Fictional brands", approximate: true }, // settles at 1000+
```

`total` is a non-negative integer and `label` names what it measures. The counter starts with the first logo and accelerates for up to `duration` seconds (default 12), reaching its final value by the final reveal. By default it shows the exact total; `approximate: true` rounds totals of 10 or more down to one significant digit and appends `+`. The count follows the slide clock on replay and seek, and fades during departure. The grid automatically reserves 480 × 240 stage pixels for it; set `reserve: { w, h }` to override those dimensions.

For custom overlays, use `reserve` and `slide(config).onRender(t, plan)`, called before drawing each distinct timeline time. Keep custom content within the reserve and use the timeline so seeks and replays stay deterministic.

## Brand constraints in motion

Logos never move, resize, or flip while visible. They fade in and out of fixed slots; brands without verified opacity permission appear and leave instantly. `validate(plan)` checks minimum size, aspect ratio, clear space (including the reserve), clipping, opacity, and duplicate logos in sampled frames. Exposure below `exposureMin` is reported as a warning. The report also lists exclusions and items needing human review.

Minimum sizes and clear space are checked in stage pixels (`stage`, 1920×1080 by default). A brand minimum always wins over the optional `maxLogoHeight`/`maxLogoWidth` caps. The runtime scales the stage to fit the window, so a 40 px logo at 960×540 is only 20 CSS px tall. `report.minDisplayScale` is the smallest stage scale that keeps every logo at its minimum. Pass `validate(plan, resolved, { displayScale })` to get a warning when a given window or export size is too small. Present and record at that scale or above. The plan does not re-plan on resize.

## Reduced motion and navigation

Under reduced motion the slide shows the final composition statically and the departure is instant. In-slide keys: Next jumps to the final reveal (E), then starts the departure (F), then leaves the slide. Prev during the departure returns to the final reveal, otherwise replays from a deterministic reset. Entering backwards shows the final reveal. ⌘/⌥ arrows leave the slide at any time. A slide creates a fixed pool of logo nodes once (sized for the planned swaps) and reuses them on every visit, with no timers: one `tick` drives everything. `still()` draws the final composition for static exports.

## Reference slides and lab

Set `SKILL_DIR` to the Cracktro skill folder (`skills/cracktro` in this checkout), then serve it with:

```bash
node "$SKILL_DIR/serve.mjs" --dir "$SKILL_DIR/brand-grid/reference" --serve "$SKILL_DIR" --port 0
```

Use the origin from the printed preview URL to open:
- `/brand-grid/reference/`: one slide per scale (8 to 5,000 synthetic brands), the alternative choreographies at 256, a local SVG override, and a centre counter with overlapping rotation. `window.BrandGridReports` validates every slide on read.
- `/brand-grid/reference/lab.html?n=64&counter=1`: scrubber, presets, reduced-motion toggle, frame stats and a WebM recorder (`labRecord`) that replays the pure frames.

## Tests

```bash
node --test .github/skills/cracktro/brand-grid/brand-grid.test.mjs .github/skills/brand-guidelines-research/registry.test.mjs
```

(`make test-cracktro-voice` runs them too.)
