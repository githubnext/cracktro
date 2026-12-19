# Hierarchical treemaps

`engine/treemap.js` exposes `window.CracktroTreemap`, a full-screen-first canvas explorer for weighted trees and forests. Use the [graph viewer](graph.md) for connections, treemaps for containment and relative size.

- No library, CDN, worker or install. Load `runtime.js` first, then `treemap.js` lazily from the owning slide only, never globally in deck HTML.
- The scaffold copies `treemap.js` when the deck references `CracktroTreemap` or `treemap.js` (or `--with treemap`).

## Input

One nested tree, an array of roots (forest), or flat `{ nodes: [...] }`:

```js
const data = [
  { id: "services", label: "Services", icon: "package", children: [
    { id: "api", label: "API", value: 80, icon: "globe" },
    { id: "workers", label: "Workers", value: 20, icon: "tasklist" },
  ] },
  { id: "docs", label: "Documentation", value: 10 },
];
const flat = { nodes: [
  { id: "services", label: "Services" },
  { id: "api", parent: "services", label: "API", value: 80 },
  { id: "workers", parent: "services", label: "Workers", value: 20 },
  { id: "docs", label: "Documentation", value: 10 },
] };
```

- `id`: unique string (numbers converted); omitted ids get traversal ids — set explicit ids for stable integrations.
- `label` → `name` → id.
- `value`: default 1, finite and ≥ 0. Branch size = sum of descendant **leaf values**, not its own `value`.
- Zero-weight nodes stay searchable and keyboard-accessible but take no area; an all-zero or empty forest announces it.
- Flat parents may appear in any order; omitted/null `parent` = root.
- Throws descriptively on empty/duplicate ids, unknown parents, cycles, shared nested objects, malformed children, invalid values, aggregate overflow. Input is not mutated.
- `data`: retained for selection callbacks.
- `color`: CSS canvas color, inherited by descendants; must keep contrast with the theme's tile text.
- `icon`: bundled `CracktroDeck.aw.icons` Octicon, painted as a cached vector in the box header (native 16/24 grid, theme text color). Unknown names throw before attaching DOM. Icons are culled with labels on tiny boxes; no image requests or per-icon DOM.

## Theme

The viewer inherits the active Cracktro deck theme: no skin picker or own palette. `controller.skin(...)`, T / Shift+T outside the focused viewer, color-scheme and token changes repaint canvas and controls, including in the full-screen overlay. Set tokens in the deck's `tokens` / `skins[name].tokens`:

```js
skins: {
  candy: {
    title: "Candy grove", scheme: "light",
    tokens: {
      "--ui-bg": "#fff5fc", "--ui-hi": "#352346",
      "--ui-line": "#dac4e5", "--ui-accent": "#9b297f",
      "--ctm-bg": "#fff5fc", "--ctm-tile-text": "#352346",
      "--ctm-color-0": "#ffa9cf", "--ctm-color-1": "#a9c5ff",
      "--ctm-radius": "9",
    },
  },
}
```

| Token | Default source |
|---|---|
| `--ctm-bg`, `--ctm-fg` | `--ui-bg`, `--ui-hi` |
| `--ctm-border`, `--ctm-accent` | `--ui-line`, `--ui-accent` |
| `--ctm-tile-text` | `--ui-hi` (also colors Octicons) |
| `--ctm-gap` | Treemap background |
| `--ctm-tooltip-bg` | Treemap background (tooltip panel) |
| `--ctm-color-0` through `--ctm-color-7` | Tints mixed from the active accent and background |
| `--ctm-radius` | 8 CSS pixels (unitless; 0 makes square boxes) |
| `--sans` | Cracktro typography |

Colors are assigned at the first branching level (through single-root wrappers) and inherited unless overridden. Set all eight palette tokens for a multicolor forest.

## Full-screen exploration

```js
const viewer = CracktroTreemap.view(document.querySelector("#map"), data, {
  label: "Repository sizes",
  screen: true,
  onSelect(node) { console.log(node?.id, node?.data); },
});
```

- Give the container an explicit height (e.g. `height:100dvh`); the viewer fills it, observes resizes and scales for high DPI.
- `screen: true` moves the viewer into a window-filling overlay on `body` (escapes transformed deck stages); not native browser full screen. F, toolbar or Escape toggles/exits and restores DOM position and focus. The overlay traps Tab; handled input doesn't advance the deck.

| Action | Controls |
|---|---|
| Drill into a branch | Click its tile/header, breadcrumb, search result, or keyboard node-list button |
| Parent / whole forest | Up or Backspace / Home |
| Back / forward through visited branches | Toolbar or Alt+Left / Alt+Right |
| Zoom at pointer / center | Wheel or pinch / + and - |
| Pan | Drag (mouse, pen or touch), or arrow keys |
| Fit current branch | Fit or 0 |
| Full screen | F or toolbar; Escape exits |
| Find any node | / focuses search; match label or id, then Tab to results |
| Box details | Hover, keyboard focus in breadcrumbs/node list/search, or touch-and-hold (450 ms) |

- Clicking a leaf calls `onSelect(node)`; empty canvas calls `onSelect(null)`. Search focuses leaves and branches.
- Live status: focused/selected node's value and leaf count.
- Tooltip: label, id/path, formatted value, share of current view and parent, direct child count, leaf/file count, up to eight primitive `data` fields (+ more-fields count). Aggregate tiles show the grouped range's own weight/count. Text/DOM only, never interpolated HTML; `role="tooltip"` + `aria-describedby`; stays inside the viewer. Escape dismisses details first; navigation/drag/zoom hide stale details; a touch hold opens details without drilling.
- Accessibility: semantic toolbar/breadcrumb buttons, live status, keyboard node list (revealed on Tab; first 100 children by weight). Search reaches every node, shows ≤ 50 matches.
- Paths deeper than 12 show Forest + the last 11; Up still walks every level.
- Motion: drill 380 ms; zoom/fit 220 ms; drag immediate. Interruptible, never gates navigation; honors `prefers-reduced-motion`, Q / `controller.motion(false)`, and viewer `motion: false`.

## Deck lifecycle

```js
CracktroDeck.slide({
  id: "repository-sizes",
  build() {
    return CracktroTreemap.slide({
      id: "repository-sizes", title: "Repository sizes",
      data, screen: true, notes: "Explore containment and relative leaf sizes.",
    });
  },
});
```

- `slide({ id, data, group?, title?, notes?, reading?, embed?, screen?, focus?, onSelect? })` creates the viewer lazily on entry. `leave()` exits full screen but keeps branch/camera; `destroy()` releases it.
- `embed: true` returns a bare `div`; forward its `enter`, `leave`, `destroy` hooks.
- `formatValue(value, node)`, `valueLabel`, `leafLabel` customize status and tooltip (e.g. bytes, "Go file bytes", "Go files").
- Viewer methods: `focus(id)` (`null` = Forest), `up()`, `home()`, `back()`, `forward()`, `fit()`, `zoom(factor)`, `find(query, limit = 50)` (normalized nodes with `data`), `fullscreen(boolean)`, `isFullscreen()`, `current()`, `camera()` (copy of `{ x, y, k }`), `stats()` (`{ nodes, drawn }`), `cancel()` (settle motion), `destroy()`. `model` (`nodes`, `byId`) is read-only.
- `normalize(input)` and `tiles(node, box, options)` work via Node `require()` without a DOM.

## Massive hierarchies

- Iterative walks (no stack overflow on deep trees); siblings sorted by weight, tiled by balanced binary splits along the longer axis; prefix sums let culling skip sibling ranges; rendering coalesced per animation frame, no per-tile DOM; breadth-first budget spreads detail across trees.
- Subpixel sibling ranges render as aggregate tiles: **click to zoom** until children emerge.
- Budget: 4,000 rectangles and 32 levels per frame; zoom ≤ 65,536x. Budget-limited ranges stay aggregate tiles, not holes.
- Weights are doubles: values below sibling precision may get no area.
- Everything stays in memory; normalization is synchronous with sorting (O(n log n)). Not streaming: fetch/parse first, partition data that exceeds host memory.

## Demo slides and data

- [Go folder demo](treemap/examples/gh-aw.html): **real tracked Go file bytes in github/gh-aw** (incl. tests, fixtures, generated `.go`), not invented data. Starts in `pkg/`; Home shows the repo; footer and selections link the exact commit; the Candy/Neon/Grove dropdown calls the real deck skin API.
- `treemap/gh-aw-go.json`: committed snapshot with provenance (repository, full commit SHA, date, file/folder counts, total bytes, test count). `treemap/gh-aw-go.mjs` regenerates it via `gh api` tree metadata, rejecting truncated trees and missing sizes. Viewing needs no network. Refresh only at a reviewed commit:

```sh
node skills/cracktro/treemap/gh-aw-go.mjs --ref <full-commit-sha>
node skills/cracktro/treemap/gh-aw-go.mjs --check
```

- [Synthetic stress example](treemap/examples/index.html): a labeled forest of 25,000+ invented nodes. Serve both from the skill root, open `/treemap/examples/gh-aw.html` for the real-data slide:

```sh
node skills/cracktro/serve.mjs --dir skills/cracktro/treemap/examples --serve skills/cracktro
```

Focused checks (browser test skips without Chrome/Chromium):

```sh
node --test skills/cracktro/treemap/*.test.mjs
```
