---
keywords: treemap, hierarchy, weighted tiling, canvas, pan, zoom, navigation
---

# Hierarchical treemaps

Use `engine/treemap.js` (`window.CracktroTreemap`) for containment and relative size in weighted trees or forests; use the [graph viewer](graph.md) for connections.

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

- Set stable unique `id` strings. Numbers convert; omissions use traversal ids.
- `label` → `name` → id.
- `value`: default 1, finite and ≥ 0. Branch size = sum of descendant **leaf values**, not its own `value`.
- Zero-weight nodes stay searchable and keyboard-accessible but take no area; an all-zero or empty forest announces it.
- Flat parents may appear in any order; omitted/null `parent` = root.
- Throws descriptively on empty/duplicate ids, unknown parents, cycles, shared nested objects, malformed children, invalid values, aggregate overflow. Input is not mutated.
- `data`: retained for selection callbacks.
- `color`: CSS canvas color, inherited by descendants; must keep contrast with the theme's tile text.
- `icon`: bundled `CracktroDeck.aw.icons` Octicon. Cached header vector, native 16/24 grid,
  theme text color. Unknown → throw before DOM attach. Tiny tiles → cull icons with labels.
  No requests or per-icon DOM.

## Theme

Set deck `tokens` / `skins[name].tokens`, not a viewer palette.
`controller.skin(...)`, T / Shift+T outside viewer focus, scheme and token changes
repaint canvas and controls even in full screen:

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
- `screen: true` uses a `body` overlay outside the transformed stage, not native full screen.
  It traps Tab and isolates handled input from the deck. Exit restores DOM position and focus.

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
- `import treemap from "./engine/treemap.js"` in Node to use `normalize(input)` and `tiles(node, box, options)` without a DOM.

## Massive hierarchies

- Iterative traversal, weight-sorted siblings, balanced long-axis splits, prefix-sum culling.
  Breadth-first detail; one render/frame, no per-tile DOM.
- Subpixel or over-budget ranges → aggregate tiles. **Click to zoom** for children.
- Budget: 4,000 rectangles, 32 levels/frame; zoom ≤ 65,536x.
- Double weights below sibling precision may lose area.
- Fetch/parse first. Synchronous O(n log n) normalization; no streaming.
  Data exceeds memory → partition.

## Demo slides and data

- [Go folder demo](treemap/examples/gh-aw.html): tracked `.go` bytes in github/gh-aw including tests, fixtures and generated files. Start in `pkg/`; Home shows the repo. Footer and selections link the commit; Candy/Neon/Grove uses the deck skin API.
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
