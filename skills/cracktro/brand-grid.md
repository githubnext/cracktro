---
keywords: brand grid, customer logos, compliance, turnover, CracktroBrandGrid, ESM migration, classic script, upgrade codemod
---

# Brand Grid

Show scale through third-party logo density and turnover, without captions or numbers by default. Add `engine/brand-grid.js` manually (`window.CracktroBrandGrid`, types `CracktroDeck.BrandGrid` in `engine/runtime.d.ts`); `scaffold.mjs` never copies it. Research every logo before publishing using `.github/skills/brand-guidelines-research/SKILL.md`.

## Rules (mandatory)

- Show only real, consenting customers, one logo each. Never duplicate a logo, invent a customer or imply that turnover means newly acquired customers.
- Keep the logo field free of captions, cards, borders and shadows. If you opt into a centre overlay, keep it inside `reserve` and label what it measures. The background is pure white `#FFFFFF` in every theme; it cannot be overridden.
- Public decks use `compliance: "strict"` (the default): only `verified` brands with an approved white-background variant are shown, and every excluded brand is reported. `draft` previews unknown brands with conservative fallbacks and a "Draft" tag; never publish a draft.
- `compliance: "internal"` is for internal-only decks where brand compliance is explicitly out of scope, never for public use. It admits unresearched brands with preview fallbacks and permits fades when opacity permission is unknown, without a Draft tag or its reserved band. Explicit opacity prohibitions and other restrictions still apply; logos never move or resize while visible. Synthetic-data labels remain independent.
- In draft and internal modes, glyphs whose resolved fill has less than 1.1:1 contrast on white are excluded with a reason in `report.excluded`, even if the colour is approved. Other fills below 3:1 still warn. Local SVG and image artwork is not excluded by this threshold because it renders its own colours.
- A missing or `unknown` record means research, not a guess: run the Brand Guidelines Research skill for those brands only.
- `validate()` covers layout and motion only. Legal permission, trademark authorization and showcase consent always need human review (`report.review`).
- Synthetic demonstration data (`BrandGrid.synthetic`) must say so in the notes and the accessible name; reference decks never mix it with real brands.

## Install in a deck

Paths use gh-aw's layout; elsewhere replace `.github/skills/` with the installed skill directory (`.agents/skills/`), including in the research skill's commands. Brand research is a separate skill; install it per [setup-install.md](setup-install.md#install).

```bash
node .github/skills/cracktro/brand-grid/catalog.mjs install --dir docs/public/cracktro   # <deck>
```

`install` copies `brand-grid.js`, `simple-icons-index.js` (upstream index), `brand-registry.js` (compiled registry) and, unless `--no-font`, `brand-fonts/SimpleIcons.woff2` with its licence and disclaimer. Load the Brand Grid as an ES module after `runtime.js` and before `deck.js`; its script tag must use `type="module"`. The font is fetched only when a slide showing an upstream glyph is entered.

```html
<script type="module" src="./brand-grid.js"></script>
```

During upgrades, workspace validation flags a classic tag only when it points to
the shipped ESM `brand-grid.js`; custom Brand Grid implementations and unrelated
classic scripts are left alone. To inspect or migrate a deck directly:

```sh
node <skill-dir>/brand-grid/upgrade.mjs <deck-dir>          # lint, no writes
node <skill-dir>/brand-grid/upgrade.mjs --write <deck-dir>  # add type="module"
```

The codemod updates only matching script tags in `<deck-dir>/index.html`. See
[workspace upgrade](workspaces.md#upgrade-and-rollback) for validation behavior.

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

Give every Brand Grid slide its own `group`, list it in `solo` and set `themes[group] = BG.theme()` so band, letterbox and slide are all white. `title`/`subtitle` are off by default: logos only.

### Prioritize brands

`brands: ["github", { id: "npm", priority: 10 }, { id: "kubernetes", priority: 5 }]`

- `priority` is a finite non-negative number; strings and unscored entries count as zero.
- Higher scores join earlier waves and claim cells nearer the centre; input order breaks ties. Explicit `anchors` win.
- When any priority is positive, the highest-ranked brands stay in place from saturation through the final reveal, and turnover uses only unpinned outer-edge cells (at least one kept free on overflow when possible; a single visible slot keeps the top brand).
- Throughput budget, unshown-brand notes and brand constraints still apply; all-zero scores change nothing.

## Catalog

- Upstream: `simple-icons-font` (version and tarball integrity pinned in `catalog.mjs`). Icon data is CC0-1.0, but every mark stays its owner's trademark; a glyph alone is never an approved logo variant. `catalog.mjs index` regenerates the index, `search QUERY` searches, `info SLUG` prints source and guideline links.
- Local: `local: [{ id, name, aspect, svg | src, fill, aka, meta }]` for brands missing upstream or needing their approved artwork (SVG or PNG under the deck). Do not copy upstream logos locally.
- Ids: a bare id prefers the local entry, then upstream. `si:<slug>` forces the upstream glyph and `local:<id>` forces the local entry.
- Picker: [start the deck server](#reference-slides-and-lab), open `/brand-grid/picker.html` on its origin (`?font=` points at a local font copy). It searches all sources, shows compliance state, exclusions and open issues, recommends a mode, and prints the research command for unrecorded brands, a local-asset hint and a slide snippet.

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

`capacity()` computes how many logos fit at once (stage, margins, reserved bands, each brand's minimum size, aspect and clear space, `spacing`/`density`, 40 px `minLogoHeight` floor) by deterministic grid packing. A 1920×1080 stage saturates at about 81–106 synthetic logos. Keep three numbers apart in notes and reviews: **brands** (all listed, one customer each), **capacity** (most at once) and **brands shown over time** (throughput, bounded by `throughputMax`).

For draft previews with very wide unresearched logos, set for example:

```js
compliance: "draft",
minLogoHeight: 12,
fallback: { minHeight: 48, minWidth: 160 },
```

For an unknown minimum size, `minWidth` (a positive finite number in stage px) makes the fallback height `max(minLogoHeight, min(minHeight, minWidth / aspect))`, using the resolved artwork's width-to-height aspect. It is a target for the **logo width**, not the cell width: clear space and spacing are added separately, and the recognition floor can make the logo wider. `minHeight` defaults to 48; omitting `minWidth` preserves the fixed-height fallback. The default 40 px `minLogoHeight` may need lowering for wide logos; check legibility at the actual display size. Verified minimums are unchanged. These are draft assumptions, not verified guidelines: research the brands before publishing in strict mode.

For an internal-only wall, use `compliance: "internal"` instead; no fabricated registry records or DOM changes are needed. Both preview modes use the same size and clear-space fallbacks. `validate(plan, resolved)` and `slide.report` expose `compliance` and `notForPublicUse`; internal mode lists every requested brand in `report.review`, including exclusions. Pass the same compliance option to both `resolve()` and `plan()` when using them separately. A false `notForPublicUse` is not legal approval: public decks still require strict mode, research and human review.

## Storytelling sequence

One plan per slide, sampled deterministically (`sample(plan, t)`) by the slide, validator and recorder:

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

Choosing alternatives: `rows` entrance reads as a list and `scatter` as noise (`universe` keeps one focal point). `reverse` exit (later arrivals depart first) bookends `universe`; `collapse` reads as regional, `sweep` as a wipe.

## Centre counter

Set `counter` to count up to an independently sourced total, not the number of logos shown:

```js
counter: { total: 1543, label: "Fictional brands", approximate: true }, // settles at 1000+
```

- `total`: non-negative integer; `label`: what it measures.
- Starts with the first logo, accelerates for up to `duration` s (default 12), reaches the total by the final reveal, follows the slide clock on replay and seek, fades during departure.
- `approximate: true` rounds totals ≥ 10 down to one significant digit and appends `+`.
- Reserves 480 × 240 stage px automatically; `reserve: { w, h }` overrides.

Custom overlays: use `reserve` and `slide(config).onRender(t, plan)` (called before drawing each distinct timeline time); keep content inside the reserve and driven by the timeline so seeks and replays stay deterministic.

## Brand constraints in motion

- Fixed slots. Never move, resize or flip visible logos. No opacity permission → instant entry/exit, except unknown permission in internal mode; otherwise fade.
- Run `validate(plan)` on sampled frames: minimum size, aspect ratio, clear space (including reserve), clipping, opacity, duplicates. Below `exposureMin` → warning. Check exclusions and human-review list.
- Measure size and clear space in stage px (`stage`, default 1920×1080). Brand minimum overrides `maxLogoHeight`/`maxLogoWidth`. Resize scales stage, never replans (40 px at 960×540 → 20 CSS px). Present/record ≥ `report.minDisplayScale`; `validate(plan, resolved, { displayScale })` warns below.

## Reduced motion and navigation

- Reduced motion: static final composition, instant departure.
- Next: final reveal (E), then departure (F), then leave. Prev during departure returns to E, otherwise replays from a deterministic reset. Entering backwards shows E. ⌘/⌥ arrows leave at any time.
- `steps()` reports `[0, 2]` before E, `[1, 2]` at E (including autoplay and backward entry), and `[2, 2]` during departure. Prev from departure returns to `[1, 2]`; replay resets to `[0, 2]`.
- A fixed pool of logo nodes is created once and reused; no timers, one `tick` drives everything. `still()` draws the final composition for exports.

## Reference slides and lab

With `SKILL_DIR` set to the Cracktro skill folder:

```bash
node "$SKILL_DIR/serve.mjs" --dir "$SKILL_DIR/brand-grid/reference" --serve "$SKILL_DIR" --port 0
```

On the printed origin:
- `/brand-grid/reference/`: one slide per scale (8 to 5,000 synthetic brands), the alternative choreographies at 256, a local SVG override, and a centre counter with overlapping rotation. `window.BrandGridReports` validates every slide on read.
- `/brand-grid/reference/lab.html?n=64&counter=1`: scrubber, presets, reduced-motion toggle, frame stats and a WebM recorder (`labRecord`) that replays the pure frames.

## Tests

```bash
node --test .github/skills/cracktro/brand-grid/brand-grid.test.mjs .github/skills/brand-guidelines-research/registry.test.mjs
```

(`make test-cracktro-voice` runs them too.)
