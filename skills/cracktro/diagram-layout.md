# Static diagram layout (MSAGL at authoring time)

`graph/diagram.mjs` uses MSAGL, the layout engine vendored in `engine/msagl.js`, while you **write** a slide. You
describe the boxes, clusters and arrows as JSON. It returns node rectangles, cluster frames, routed edge paths,
arrowheads and label positions in slide pixels. You bake that output into the slide as ordinary `CracktroDeck.s(...)` SVG. The shipped slide is static:
it loads no `graph.js`, no worker and no MSAGL, appears instantly and looks the same everywhere.

This is a tool for you, the authoring agent, and its output is a slide, not a viewer. Use it instead of guessing
coordinates by hand whenever a slide needs more than a few connected boxes.

## When to use it

| Slide | Use |
|---|---|
| 2 to 5 boxes in a row or a simple fork | Hand-placed markup (`arrows.md`); a layout engine adds nothing. |
| Existing SVG cards, illustrations, or panels that must stay where they are | **Fixed placement**: MSAGL routes around their bounds without moving the artwork. |
| About 5 to 40 connected boxes known when the deck is built, shown rather than explored: architecture maps, request paths, pipelines, flowcharts, dependency or ownership trees, state machines | **This guide.** |
| More than about 40 nodes, or a graph the audience pans, zooms, searches or tours | The live viewer (`graph.md`). |
| A graph built or edited while the deck runs | The live viewer with worker layout (`graph.md`). |

When a diagram needs more than about 40 nodes to fit the frame, it is usually two slides or a viewer. Split it before
you shrink the labels.

Automatic placement accepts the same hierarchy as the live graph viewer: declare clusters with unique `{ id, label,
parent? }` entries and give each contained node a `parent` cluster id. The output contains cluster rectangles in the
same scaled slide coordinates as nodes. The SVG and `--emit js` include their frames; `--emit layout` returns them in
`clusters`. See [graph.md](graph.md#clusters) and the runnable
[`clusters-example.json`](graph/clusters-example.json). Fixed placement remains for authored bounds and does not
accept clusters.

## Workflow

1. **Write the spec** as JSON in the consuming repository, for example beside the slides metadata, so the next agent
   can change it and run the tool again. Keep it out of the shipped deck folder.
2. **Preview** it: `node <skill-dir>/graph/diagram.mjs spec.json --emit svg --out /tmp/<id>.svg`. Open the SVG or
   snap it, and fix crossings, crowding and direction in the spec. Read every `cracktro:` diagnostic on stderr.
3. **Bake** it. Choose one emitter:
   - `--emit layout` prints only positions and routes as a `const L = ...` object. The slide draws its own cards,
     connectors, labels and motion from it (see Layout only below). Use it for rich, designed slides.
   - `--emit js --prefix ct-<slide>-dia` prints a ready `s(...)` SVG tree of boxes and text. Paste it into the
     slide's `build()` and add the CSS below to the slide's `css`. Use it for plain box diagrams.
4. **Lint and check**: `node <skill-dir>/verify/arrows.mjs <deck>`, then review the slide at every step
   (`diagnose.md`).

To change the diagram later, edit the spec and bake again. Never hand-edit the generated coordinates: they drift from
the spec, and the next layout overwrites them. The first line of the snippet names the spec it came from.

## Route between existing SVG elements

Compose the slide first. In the shared SVG `viewBox`, record each item's top-left `x`, `y`, and positive `w`, `h`.
Use authored coordinates when available. If measuring a rendered SVG, take `getBBox()` and map all four corners
through the element's transform into the connector SVG's coordinate system, then take their enclosing rectangle.
Don't pass viewport coordinates from `getBoundingClientRect()` directly. Include occupied areas such as labels as
nodes even if no edges connect to them. Use one box per item, covering visible art rather than transparent margins.

```json
{
  "title": "Three inputs share a route around the central panel",
  "placement": "fixed",
  "frame": { "w": 800, "h": 440 },
  "nodes": [
    { "id": "a", "x": 30, "y": 60, "w": 100, "h": 48 },
    { "id": "b", "x": 30, "y": 185, "w": 100, "h": 48 },
    { "id": "c", "x": 30, "y": 310, "w": 100, "h": 48 },
    { "id": "panel", "x": 260, "y": 100, "w": 250, "h": 240 },
    { "id": "out", "x": 660, "y": 185, "w": 110, "h": 48 }
  ],
  "edges": [["a", "out"], ["b", "out"], ["c", "out"]],
  "options": { "routing": "bundled", "edgePadding": 8, "edgeSeparation": 4 }
}
```

Run `node <skill-dir>/graph/diagram.mjs routes.json --emit svg --out /tmp/routes.svg`. The SVG shows proxy
rectangles, not the artwork. Read stderr, inspect where strands converge and split, and adjust the artwork bounds
or routing settings. Leave more than twice `edgePadding` between nearby boxes; if a bundle clutters the story,
tune `edgePadding`, `edgeSeparation` or the bounds rather than turning bundling off. Fixed placement defaults to `bundled` with `edgeSeparation: 2`
and also accepts `spline`, `rectilinear` and `straight`. It never fits the drawing to the frame: `frame.w/h` set the
preview `viewBox`, and flow direction, layout algorithm, fitting options and node shapes do not apply.
Unknown endpoints, invalid bounds and missing routes are errors; the CLI does not bake fallback center lines.
`straight` is the last option: useful for comparison, but it does not avoid obstacles; check any crossing or
clipping diagnostics before baking. Keep `bundled` (or `rectilinear` for orthogonal artwork).

Once the routes look right, rerun with `--emit layout` and paste the result as `const L = …` in the slide.
Render only its edges, in a group behind the existing artwork in the **same** SVG coordinate space:

```js
const connectors = s("g", { "aria-hidden": "true", "pointer-events": "none" },
  ...L.edges.map(e => s("g", { ...(e.step != null ? { "data-step": e.step } : {}) },
    s("path", { d: e.d, fill: "none", stroke: "#8b949e", "stroke-width": 2, "stroke-linecap": "round" }),
    ...(e.head ? [s("path", { d: e.head, fill: "none", stroke: "#8b949e", "stroke-width": 2, "stroke-linejoin": "round" })] : []))));
```

Describe meaningful connections in the slide's accessible text. Use `length` for draw-on reveals or `d` for pulses
that follow the same route. Review the connectors over the actual artwork at every reveal step. Keep the spec beside
the slide source and rerun it when artwork moves; Node callers can use `layoutDiagram(spec)` with the same spec.

## Spec

```json
{
  "title": "How a request reaches the database",
  "nodes": [
    { "id": "web", "label": "Web app", "group": "client" },
    { "id": "gw", "label": "API gateway", "shape": "round", "step": 1 },
    { "id": "auth", "label": "Auth\nservice", "step": 2, "class": "hot" },
    { "id": "db", "label": "Postgres", "group": "data", "step": 3 }
  ],
  "edges": [
    ["web", "gw"],
    { "source": "gw", "target": "auth", "label": "verify", "step": 2 },
    { "source": "auth", "target": "db", "step": 3, "class": "hot" }
  ],
  "options": { "direction": "LR", "fontSize": 28 },
  "frame": { "w": 1600, "h": 600 }
}
```

| Field | Meaning |
|---|---|
| `title` | Accessible name of the SVG (`role="img"`). Required; a missing title is reported as a diagnostic. |
| `nodes[]` | A bare id, or `{ id, label, shape, group, w, h, step, lit, class }`. `label` defaults to the id and may contain `\n` line breaks. Nodes named only by edges are added automatically. |
| `shape` | `box` (default), `round` (pill corners), `circle`, `diamond` or `point`. **Do not use ellipses**: they look clumsy on slides, so `ellipse` is drawn as `round` and reported. |
| `w`, `h` | An exact node size in slide pixels at scale 1. Pass them when a label must fit exactly or a node holds more than text. |
| `edges[]` | `[source, target, label?]` or `{ source, target, label, step, lit, class, directed }`. Edges keep their input order. |
| `directed` | Default `true`. Directed edges get arrowheads and a layered layout. |
| `step`, `class` | Passed through as `data-step` and a class on the node or edge group, for reveals and emphasis. |
| `lit` | A step number or an array of them, passed through as `data-lit` (space separated): `reveal` marks the item `.cr-reveal-lit` at those steps, for highlight stops after the build. |
| `options.direction` | `TB` (default), `LR`, `BT`, `RL`. Choose LR for pipelines and request paths on a 16:9 slide; TB for trees and hierarchies. |
| `options.algorithm` | `auto` (default: `layered` when directed, `force` when undirected), `layered`, `force`, `mds`. |
| `options.routing` | `auto` (default: `sugiyama` for layered layouts, `bundled` for force layouts), `sugiyama` (layered only), `spline`, `straight`, `rectilinear`, `bundled`. Always pass `bundled` (see Rules). |
| `options.fontSize` | Label size in px at scale 1 (default 24; edge labels use 0.85 of it). Use the size the slide's body text uses. |
| `options.charWidth`, `lineHeight` | The label estimate: em per character (default 0.6) and em per line (default 1.2). |
| `options.padding`, `minWidth`, `minHeight` | Space around labels (default 16) and minimum node size. |
| `options.nodeSep`, `layerSep` | Gaps between nodes in a layer and between layers. Defaults scale with `fontSize` (1x and 2.5x). |
| `options.edgePadding`, `edgeSeparation` | Clearance between routes and node boundaries (MSAGL default 2), and between neighbouring routes inside a bundle (default 0.5). Raise both for `bundled` routing; see Bundled routing. |
| `options.arrowLength` | Arrowhead length at scale 1 (default 0.6 x `fontSize`). MSAGL leaves this gap before the target. |
| `frame` | `{ w, h, pad, maxScale, minFont, align }`: the slide area the SVG fills. Default 1600 x 720, `pad` 8, `maxScale` 1, `minFont` 18, `align` `center` (or `start` for top-left). |

### Label sizes

Node has no fonts or canvas, so labels are sized with an estimate. The default 0.6 em per character is
generous for the deck's sans font and about right for its monospace font, so boxes err on the roomy side. When a box
must hug its label, measure the label once in the browser, for example with a canvas `measureText` in the
deck's font, and pass `w` and `h`. Module callers can instead pass `layoutDiagram(spec, { measure })` with
`measure(text, px) -> { w, h }`.

### Fitting the 16:9 slide

Set `frame` to the box the SVG will fill inside the slide's body, not the 1920 x 1080 stage. The result is centred in
the frame and scaled down uniformly when it does not fit. It is never enlarged, so labels keep their designed size
(`maxScale`). `scale` and `fontSize` in the output give the final label size. When it falls below `minFont`, the tool
reports it. Then switch direction, shorten labels, or split the diagram: text below about 18 px is unreadable from
the back of the room.

## Output

`--emit json` (and `layoutDiagram()` in Node) returns `cracktro-diagram` v1. All coordinates are slide pixels in the
frame, with the origin at the top left:

- `viewBox`, `frame`, `scale`, `fontSize`, `edgeFontSize`, `lineHeight` and `box` (the drawing's bounds in the frame).
- `nodes[]`: `{ id, label, lines, shape, x, y, w, h, cx, cy, rx?, group?, class?, step?, lit? }`. `x` and `y` are the
  top-left corner; `cx` and `cy` the centre; `rx` the corner radius for `box` and `round`.
- `edges[]`: `{ source, target, d, shaft, head?, start, mid, end, startAngle, midAngle, endAngle, length, segments,
  label?, lx?, ly?, class?, step?, lit? }`, the routed edge as SVG geometry (see Edge routing below). `lx` and `ly` are the centre of the
  edge label.
- `groups[]`: `{ group, x, y, w, h }`, padded bounds of each group's nodes, for a tinted zone behind them. Layout does
  not keep groups apart: when a zone overlaps another group's node it is reported, so tint those nodes instead of
  framing the group.
- `engine` (`algorithm`, `routing`) and `diagnostics`.

### Edge routing

Every edge's route is ready for SVG as it is, in the same slide-pixel space as the nodes:

| Field | SVG use |
|---|---|
| `d` | Path data from the source boundary to the target boundary: absolute `M`, `L` and cubic `C` commands only, so it drops into `<path d>`, `offset-path: path(...)` or `getPointAtLength()`. MSAGL splines arrive as cubics, straight and rectilinear routes as lines. For directed edges the last command is a straight `L` to the arrow tip. |
| `shaft` | `d` without that last straight run: it stops where the arrowhead begins. Use it when you draw your own head or a `<marker>` that has its own length. Equal to `d` for undirected edges. |
| `head` | Chevron path `M wing L apex L wing`, apex at `end`, aligned with the shaft's last direction; it passes `verify/arrows.mjs`. Absent for undirected edges. |
| `start`, `end` | `[x, y]` where the route leaves the source and where it reaches the target (the arrow tip). |
| `mid`, `midAngle` | The point halfway along the route by arc length, and the direction of travel there. Centre a label chip, badge or icon on the route here. |
| `startAngle`, `endAngle` | Direction of travel at each end in SVG degrees: 0 points along +x, 90 points down. Use them in `rotate()` to place an icon, badge or custom head; `endAngle` is what a marker with `orient="auto"` would use. |
| `length` | Arc length of `d` in pixels, for `stroke-dasharray` / `stroke-dashoffset` draw-on reveals and for `pathLength`. |
| `segments` | `d` as command arrays: `["M", x, y]`, `["L", x, y]`, `["C", x1, y1, x2, y2, x, y]`. Joining them gives back `d`, so you can split, shorten or restyle a route without parsing strings. |

To draw an edge on during a reveal, set `stroke-dasharray` and `stroke-dashoffset` to its `length`, then
transition the offset to 0 when the edge's step becomes current. Show the head once the stroke reaches it. With
`reveal`, key the CSS on the container's `data-step` (`mechanics-steps.md`) so every frame of the build stays a static
state.

`graph/diagram.mjs` also exports `edgeRoute(d)`, `pathSegments(d)`, `pathLength(segments)` and
`pointAlong(segments, frac)` (any fraction of the way along, with its direction), so you can measure your own path
data the same way.

### Bundled routing

`routing: "bundled"` (MSAGL's spline bundling) merges routes that travel the same way into shared trunks, like
lines on a metro map. It shows when many edges skip a layer and must thread between the nodes in between; fans
between adjacent layers stay nearly straight. Give it room: `edgePadding` 8 and `edgeSeparation` 4 at
`fontSize` 22 to 28 keep the trunk's strands apart and clear of the cards. Keep `edgePadding` below half of
`nodeSep`: above that, MSAGL's bundler silently gives up (microsoft/msagljs#179).

Bundling is always on (see Rules); fix these by adjusting spacing first, and switch to `spline` only as a last
resort. Two diagnostics guard the routes:
- `N of M edges were not routed`: MSAGL returned no route, and the edges fall back to straight centre lines
  without arrowheads. Lower `edgePadding` (below half of `nodeSep`), or widen `nodeSep`.
- `edge a -> b passes through node c`: a route crosses another card. Lower `edgePadding`, or widen `nodeSep` or
  `layerSep`.

`--emit js` turns this output into the static tree below, with classes prefixed by `--prefix` (default `dia`):

```text
svg.<p> [role=img, aria-label=title, viewBox]
  g.<p>-edges > g.<p>-edge [data-from, data-to, data-step?, class?] > path.<p>-e, path.<p>-h?, text.<p>-el*
  g.<p>-nodes > g.<p>-node.<p>-g-<group>? [data-id, data-step?, class?] > rect|circle|polygon.<p>-s, text.<p>-t*
```

Edges are drawn before nodes, so boxes cover any edge ends that touch them. `--emit svg` produces the same tree as a
standalone file with preview colours; it is for looking at, not for the deck.

## On the slide

```js
window.CracktroDeck.slide({
  id: "request-path",
  css: `
    .ct-rp-dia { width: 1600px; height: 600px; overflow: visible; font-family: var(--sans); }
    .ct-rp-dia-e, .ct-rp-dia-h { fill: none; stroke: #8b949e; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
    .ct-rp-dia-s { fill: #151b23; stroke: #30363d; stroke-width: 2; }
    .ct-rp-dia-t { fill: #e6edf3; font-size: 28px; text-anchor: middle; dominant-baseline: central; }
    .ct-rp-dia-el { fill: #8b949e; font-size: 23.8px; text-anchor: middle; dominant-baseline: central; }
    .ct-rp-dia .hot :is(.ct-rp-dia-s, .ct-rp-dia-e, .ct-rp-dia-h) { stroke: var(--ac); }
  `,
  build: ({ h, s, reveal }) => {
    const el = h("section", { class: "slide" }, h("h2", {}, "How a request reaches the database"),
      // Paste the output of: graph/diagram.mjs diagrams/request-path.json --emit js --prefix ct-rp-dia
      s("svg", { class: "ct-rp-dia", viewBox: "0 0 1600 600", role: "img", "aria-label": "How a request reaches the database" } /* edges and nodes */));
    return { el, ...reveal(el, 3) };
  },
});
```

- Copy `fontSize` and `edgeFontSize` from the output into the CSS. When `scale` is below 1 they are already scaled.
- Size the SVG to the frame (`width` and `height` equal `frame.w` and `frame.h`), so one SVG unit is one slide pixel.
- Use the deck's colours and tokens (`brand.md`, `theme.md`) and one accent hue. Check light mode when the deck
  follows the viewer's colour scheme.
- `step` values become `data-step`, so `reveal(el, n)` (`mechanics-steps.md`) builds the diagram up one stage per press.
  Give an edge the step of the later of its two ends. Add `lit` steps after the build to light one path or
  neighbourhood and dim the rest. The starter slide `#feature-graph-flow` is a complete example: `graph/flow.mjs`
  builds its spec, runs `layoutDiagram` and splices the `toJs` output into the slide (`--check` for CI).
- The SVG's `aria-label` names the diagram. Put the point of the diagram in the slide's notes or reading text too;
  a screen reader does not walk the boxes.

## Layout only (`--emit layout`)

`node <skill-dir>/graph/diagram.mjs spec.json --emit layout` prints just the geometry, with no SVG, text or styling:

```js
// cracktro-layout: layered/bundled, scale 1; generated by graph/diagram.mjs from graph/feature-diagram.json; ...
{
  w: 1640,
  h: 560,
  nodes: {
    web: { x: 127, y: 154, w: 180, h: 54, cx: 217, cy: 181 },
    gate: { x: 907, y: 216, w: 220, h: 128, cx: 1017, cy: 280, step: 2, class: "person" },
  },
  edges: [
    { from: "web", to: "gate", d: "M...", head: "M...", length: 618.6, start: [307, 202.4], mid: [614, 199], end: [907, 271.6], startAngle: 15.1, midAngle: 3.9, endAngle: -0.8, step: 2, class: "human" },
  ],
}
```

Paste it as `const L = <output>;` in `build()` and build the slide from it:
- A board sized `L.w` x `L.h`, positioned relatively.
- HTML cards absolutely positioned at each node's `x`, `y`, `w`, `h`, with content from a table keyed by node id.
  The spec owns only the card sizes; the slide owns the content.
- One SVG layer for connectors: a path per edge `d` (with `--len: length` for draw-on) and a path per `head`.
- Chips centred on `mid` with the `translate: -50% -50%` property. Reveal classes reset `transform`, so do not
  centre them with `transform`.
- Motion along a route with `offset-path: path("<d>")`, timed from `length` for a constant speed.
- `step` and `class` from the spec, for reveals and colour.

The starter's `#feature-diagram` slide (`starter/deck/feature-diagram.js`, spec `graph/feature-diagram.json`) is the
worked example. It uses bundled routing, HTML cards, draw-on connectors, chips and pulses, and a test fails when its
`L` is stale or the starter script no longer parses. Regenerate this worked example with the Node version
pinned in the Cracktro source repository's `.node-version`, matching CI,
because bundled route coordinates can differ across Node versions.

## Rules

- Lay out only with this tool or `graph/layout.mjs`. Both use the vendored `engine/msagl.js`; never add another graph
  library or a second copy of MSAGL.
- The slide ships static markup only. Do not load `graph.js` or `msagl.js` for a baked diagram.
- No ellipses. Use `box` or `round`, and `circle` only for small markers.
- Edge bundling is always on: pass `routing: "bundled"` in every spec, with `layered` (Sugiyama) layout preferred,
  following `graph.md` (Choosing layout and routing). Use `rectilinear` only for known orthogonal scenarios
  (circuits, wiring, swimlanes, flowchart or UML-style boxes) when the preview has no jogs beside the nodes; unbundled
  `spline` / `sugiyama` only when bundling cannot route after spacing fixes; `straight` last, never as the baked
  result when a bundled route works.
- Build everything with `CracktroDeck.h` / `CracktroDeck.s`, never `innerHTML`.
- Re-run the tool whenever the spec changes, and run `verify/arrows.mjs` on the result.

## Files

| File | Role |
|---|---|
| `graph/diagram.mjs` | Spec -> `cracktro-diagram` JSON, a layout-only `L` object, a static `s(...)` snippet or a preview SVG. Module (`layoutDiagram`, `edgeRoute`, `pointAlong`, `toLayout`, `toJs`, `toSvg`) and CLI. |
| `graph/layout.mjs` | Loads the vendored MSAGL in a Node `vm` context (`msagl()`); `diagram.mjs` reuses it. |
| `engine/graph.js` | `layoutSync()`, the MSAGL layout `diagram.mjs` wraps (`graph.md`). |
| `graph/diagram.test.mjs` | Determinism, fitting, arrowheads, edge routing, bundling, emitters and CLI tests. |
| `graph/feature-diagram.json`, `starter/deck/feature-diagram.js` | The bundled layout-only example slide and its spec. |

For MSAGL behavior and verified engine gotchas, see the
[Cracktro MSAGL reference](msagl/SKILL.md). Decks use the Cracktro scaffold and
`graph/diagram.mjs`; do not install or bundle `@msagl/core` directly.
