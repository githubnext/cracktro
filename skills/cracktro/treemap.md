# Hierarchical treemaps

`engine/treemap.js` exposes `window.CracktroTreemap`: a full-screen-first
explorer for weighted trees and forests. It complements the MSAGL
[graph viewer](graph.md): use graphs for connections, treemaps for containment
and relative size. No library, CDN, worker or package install is required.
Load `runtime.js` first, then load `treemap.js` only on a slide that uses it.
The scaffold copies `treemap.js` once the deck references `CracktroTreemap` or
`treemap.js` (or with `--with treemap`), and never loads it eagerly.

## Input

Pass one nested tree, an array of nested roots (a forest), or a flat
`{ nodes: [...] }` hierarchy:

```js
const data = [
  { id: "services", label: "Services", icon: "package", children: [
    { id: "api", label: "API", value: 80, icon: "globe" },
    { id: "workers", label: "Workers", value: 20, icon: "tasklist" },
  ] },
  { id: "docs", label: "Documentation", value: 10 },
];
// Equivalent flat input:
const flat = { nodes: [
  { id: "services", label: "Services" },
  { id: "api", parent: "services", label: "API", value: 80 },
  { id: "workers", parent: "services", label: "Workers", value: 20 },
  { id: "docs", label: "Documentation", value: 10 },
] };
```

Ids are unique strings (numbers are converted). Omitted ids receive traversal
ids; provide explicit ids for stable integrations. `label` defaults to `name`,
then id. `value` defaults to 1 and must be finite and nonnegative. Branch size
is the sum of its descendant **leaf values**, not its own `value`. Zero-weight
nodes remain searchable and keyboard-accessible but occupy no area; an
all-zero or empty forest announces that it has no positive values.
Flat parents may appear in any order; omitted/null parents denote roots.
Empty/duplicate ids, unknown parents, cycles, shared nested objects, malformed
children, invalid values and aggregate overflow throw descriptive errors.
Input is not mutated. Optional `data` is retained for selection callbacks;
`color` is a CSS canvas color, inherited by descendants unless overridden.
Custom colors must preserve contrast with the active theme's tile text.
`icon` names a bundled `CracktroDeck.aw.icons` Octicon. Paths are cached and
painted as vectors inside the box header, using the icon's native 16/24-unit
grid, theme text color and a reserved label offset. Unknown names throw before
attaching viewer DOM. Icons on tiny boxes are culled with their labels and
become visible when zoomed; no image requests or per-icon DOM are created.

## Cracktro theme, not a separate skin system

The viewer inherits the active **Cracktro deck theme**. It does not own a skin
picker or maintain a competing palette. `controller.skin(...)`, T / Shift+T
outside the focused viewer, color-scheme changes, and inherited token changes
repaint both the canvas and its controls. Colors and fonts continue following
the original slide's theme while the viewer is in its body-level full-screen
overlay.

Set treemap tokens in the deck's existing `tokens` / `skins[name].tokens`:

```js
// Part of the existing CracktroDeck.create config:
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

Colors are assigned at the first branching level, including through single-root
wrappers. Descendants inherit that group's color unless the input overrides it.
Set all eight palette tokens for a vibrant multicolor forest.

## Full-screen exploration

```js
const viewer = CracktroTreemap.view(document.querySelector("#map"), data, {
  label: "Repository sizes",
  screen: true,
  onSelect(node) { console.log(node?.id, node?.data); },
});
```

Give the container an explicit height, such as `height:100dvh`. The viewer
fills it, observes resizing, and scales its canvas for high-DPI displays.
`screen: true` moves the viewer into a window-filling overlay on `body`,
escaping transformed/letterboxed deck stages like the graph viewer.
This does not request the browser's native full-screen permission or hide
browser chrome. F, the toolbar, or Escape toggles/exits the overlay; exiting
restores its original DOM position and focus. The overlay contains Tab focus,
and handled input does not advance the underlying deck.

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

Clicking a leaf selects it and calls `onSelect(node)`; clicking empty canvas
calls `onSelect(null)`. Search can focus leaves as well as branches.
The live status shows the focused/selected node's value and leaf count.
The themed tooltip shows label, id/path, formatted value, share of the current
view and parent, direct child count, and leaf/file count. Aggregate tiles show
the grouped range's own weight/count, not the entire parent's weight. Up to
eight primitive `data` fields appear as extra details; an additional-fields
count indicates more. Tooltip content is text/DOM, never interpolated HTML.
Tooltips stay inside the viewer, follow its theme in full screen, and use
`role="tooltip"` with `aria-describedby` for keyboard targets. Escape dismisses
details first; navigation, dragging and zoom hide stale details. A touch hold
opens details without drilling when released.
Canvas is complemented by semantic toolbar/breadcrumb buttons, a live status
and keyboard node list. Tab into that list reveals it visually; it contains the
first 100 children by weight. Search reaches every node, including zero-weight
nodes and children outside that list, and displays at most 50 matches.
Paths deeper than 12 nodes show Forest plus the last 11 ancestors/current node;
Up still traverses every level. Drilling has a soft 380 ms entrance; zoom and
fit ease over 220 ms, while dragging tracks the pointer immediately. Transitions
are interruptible, never gate navigation, and honor both
`prefers-reduced-motion` and Cracktro's Q / `controller.motion(false)` setting.
Set viewer `motion: false` to disable its motion independently.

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

`slide({ id, data, group?, title?, notes?, reading?, embed?, screen?, focus?, onSelect? })`
creates the viewer lazily on entry. `leave()` exits full screen without
discarding the user's branch/camera; re-entry restores exploration.
`destroy()` releases it. `embed: true` returns a bare `div` for another slide;
forward its `enter`, `leave` and `destroy` hooks. Load the treemap script lazily
from the owning slide, not globally in the deck HTML.
Viewer/slide `formatValue(value, node)`, `valueLabel` and `leafLabel` customize
the status and tooltip (for example, formatted bytes, "Go file bytes" and
"Go files").

Standalone viewer methods:
`focus(id)` (`null` means Forest), `up()`, `home()`, `back()`, `forward()`,
`fit()`, `zoom(factor)`, `find(query, limit = 50)`,
`fullscreen(boolean)`, `isFullscreen()`, `current()` (focused id),
`camera()` (copy of `{ x, y, k }`), `stats()` (`{ nodes, drawn }`),
`cancel()` (settle motion immediately), `destroy()`.
`model` exposes normalized nodes and `byId`; treat it as read-only.
`find()` returns normalized nodes, including original `data`.
`normalize(input)` and `tiles(node, box, options)` also work via Node `require()`
without a DOM.

## Massive hierarchies

Normalization/aggregation use iterative walks, so deeply nested hierarchies
do not overflow the JavaScript stack. Siblings are ordered by weight and tiled
by balanced binary splits along the longer axis. Prefix sums let viewport
culling skip whole sibling ranges without visiting every leaf on every frame.
Rendering is coalesced to animation frames with no per-tile DOM elements.
Breadth-first expansion spreads the drawing budget across trees before adding
deep detail, rather than spending it all in the first branch.
Subpixel sibling ranges appear as aggregate tiles: **click to zoom** until
their individual children emerge. Ancestor frames remain visible, and
selection details do not depend on fitting labels into tiny rectangles.

The default drawing budget is 4,000 rectangles and 32 hierarchy levels per
frame. Deeper detail becomes available by drilling into a branch; zoom is
limited to 65,536x. Budget-limited ranges remain aggregate tiles, not blank
holes. Numeric weights use JavaScript doubles: values below representable
precision relative to a sibling may have no drawable area.
All input and search indexes stay in memory; initial normalization is
synchronous and includes sorting (worst case O(n log n)). This is not a
streaming/out-of-core viewer. Fetch/parse large JSON before creating it and
partition datasets that exceed the host's available memory.

## Demo slides and data

The [Go folder demo slide](treemap/examples/gh-aw.html) maps **real tracked Go
file bytes in github/gh-aw**, not call-graph weights or invented measurements.
It starts in `pkg/`, with Home exposing the whole repository. It includes tests,
fixtures and generated `.go` files. The footer links the exact source commit;
selected files link to that revision. Its Candy, Neon and Grove dropdown calls
the real Cracktro deck skin API: the slide, chrome, tiles and Octicons change
together.

`treemap/gh-aw-go.json` is a committed snapshot with provenance (repository,
full commit SHA, commit date, file/folder counts, total bytes and test count).
`treemap/gh-aw-go.mjs` regenerates it from GitHub tree metadata via `gh api`,
rejecting truncated trees and missing byte sizes. No source checkout or network
access is needed to **view** the demo. Refresh deliberately at a reviewed commit:

```sh
node skills/cracktro/treemap/gh-aw-go.mjs --ref <full-commit-sha>
node skills/cracktro/treemap/gh-aw-go.mjs --check
```

The [synthetic stress example](treemap/examples/index.html) generates a clearly
labeled forest with over 25,000 invented nodes, not repository measurements.
Serve both examples from the skill root, then open
`/treemap/examples/gh-aw.html` for the real-data slide:

```sh
node skills/cracktro/serve.mjs --dir skills/cracktro/treemap/examples --serve skills/cracktro
```

Focused checks (browser test skips without Chrome/Chromium):

```sh
node --test skills/cracktro/treemap/*.test.mjs
```
