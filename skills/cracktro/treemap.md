# Hierarchical treemaps

`engine/treemap.js` exposes `window.CracktroTreemap`: a full-screen-first
explorer for weighted trees and forests. It complements the MSAGL
[graph viewer](graph.md): use graphs for connections, treemaps for containment
and relative size. No library, CDN, worker or package install is required.
Load `runtime.js` first, then load `treemap.js` only on a slide that uses it.
The scaffold ships both files but does not eagerly load the treemap engine.

## Input

Pass one nested tree, an array of nested roots (a forest), or a flat
`{ nodes: [...] }` hierarchy:

```js
const data = [
  { id: "services", label: "Services", children: [
    { id: "api", label: "API", value: 80 },
    { id: "workers", label: "Workers", value: 20 },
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
The default palette has white labels; custom colors must preserve contrast.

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

Clicking a leaf selects it and calls `onSelect(node)`; clicking empty canvas
calls `onSelect(null)`. Search can focus leaves as well as branches.
The live status shows the focused/selected node's value and leaf count.
Canvas is complemented by semantic toolbar/breadcrumb buttons, a live status
and keyboard node list. Tab into that list reveals it visually; it contains the
first 100 children by weight. Search reaches every node, including zero-weight
nodes and children outside that list, and displays at most 50 matches.
Paths deeper than 12 nodes show Forest plus the last 11 ancestors/current node;
Up still traverses every level. Geometry changes are immediate, with no
motion-dependent navigation.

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

`slide({ id, data, title?, notes?, reading?, embed?, screen?, focus?, onSelect? })`
creates the viewer lazily on entry. `leave()` exits full screen without
discarding the user's branch/camera; re-entry restores exploration.
`destroy()` releases it. `embed: true` returns a bare `div` for another slide;
forward its `enter`, `leave` and `destroy` hooks. Load the treemap script lazily
from the owning slide, not globally in the deck HTML.

Standalone viewer methods:
`focus(id)` (`null` means Forest), `up()`, `home()`, `back()`, `forward()`,
`fit()`, `zoom(factor)`, `find(query, limit = 50)`,
`fullscreen(boolean)`, `isFullscreen()`, `current()` (focused id),
`camera()` (copy of `{ x, y, k }`), `stats()` (`{ nodes, drawn }`), `destroy()`.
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

The self-contained [example](treemap/examples/index.html) generates a clearly
labeled **synthetic** forest with over 25,000 nodes, not repository measurements.
Serve it from the skill root:

```sh
node skills/cracktro/serve.mjs --dir skills/cracktro/treemap/examples --serve skills/cracktro
```

Focused checks (browser test skips without Chrome/Chromium):

```sh
node --test skills/cracktro/treemap/*.test.mjs
```
