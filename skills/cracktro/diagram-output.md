# Diagram output and baking it into a slide

Part of [diagram-layout.md](diagram-layout.md). Rules live there.

## Output (`--emit json`, `layoutDiagram()`)

`cracktro-diagram` v1, slide pixels in the frame, origin top-left:

- `viewBox`, `frame`, `scale`, `fontSize`, `edgeFontSize`, `lineHeight`, `box` (drawing bounds in the frame).
- `nodes[]`: `{ id, label, lines, shape, x, y, w, h, cx, cy, rx?, group?, class?, step?, lit? }` — `x`, `y` top-left; `cx`, `cy` centre; `rx` corner radius for `box` / `round`.
- `edges[]`: `{ source, target, d, shaft, head?, start, mid, end, startAngle, midAngle, endAngle, length, segments, label?, lx?, ly?, class?, step?, lit? }` — `lx`, `ly` = edge label centre.
- `clusters[]`: cluster frames (when the spec has clusters).
- `groups[]`: `{ group, x, y, w, h }`, padded bounds per group for a tinted zone. Layout does not keep groups apart; an overlapping zone is reported — tint those nodes instead of framing the group.
- `engine` (`algorithm`, `routing`), `diagnostics`.

### Edge routing

| Field | SVG use |
|---|---|
| `d` | Source boundary → target boundary; absolute `M`, `L`, cubic `C` only (works in `<path d>`, `offset-path: path(...)`, `getPointAtLength()`). Directed edges end with a straight `L` to the arrow tip. |
| `shaft` | `d` minus that last run (stops where the head begins), for your own head or a `<marker>`. Equals `d` when undirected. |
| `head` | Chevron `M wing L apex L wing`, apex at `end`, aligned with the shaft; passes `verify/arrows.mjs`. Absent when undirected. |
| `start`, `end` | `[x, y]` where the route leaves the source / reaches the target (arrow tip). |
| `mid`, `midAngle` | Halfway point by arc length and travel direction there; centre chips, badges or icons here. |
| `startAngle`, `endAngle` | Travel direction in SVG degrees (0 = +x, 90 = down), for `rotate()`; `endAngle` = what `orient="auto"` uses. |
| `length` | Arc length in px, for `stroke-dasharray` / `stroke-dashoffset` and `pathLength`. |
| `segments` | `d` as arrays `["M", x, y]`, `["L", x, y]`, `["C", x1, y1, x2, y2, x, y]`; joining them gives `d`. |

- Draw-on: set `stroke-dasharray` and `stroke-dashoffset` to `length`, transition offset to 0 when the edge's step becomes current, show the head when the stroke reaches it. With `reveal`, key CSS on the container's `data-step` ([mechanics-steps.md](mechanics-steps.md)) so every frame stays a static state.
- Measure your own paths with exported `edgeRoute(d)`, `pathSegments(d)`, `pathLength(segments)`, `pointAlong(segments, frac)`.

### Bundled routing

- MSAGL spline bundling merges routes travelling the same way into shared trunks; visible when edges skip layers. Fans between adjacent layers stay nearly straight.
- At `fontSize` 22–28 use `edgePadding` 8 and `edgeSeparation` 4.
- Overlapping padded boundaries no longer prevent routing. If bundling fails, MSAGL tries unbundled splines. Check the preview for shared trunks.
- Fix with spacing first; `spline` only as a last resort. Diagnostics:
  - `N of M edges were not routed`: edges fall back to straight centre lines without arrowheads. Check node spacing and route clearance.
  - `edge a -> b passes through node c`: lower `edgePadding`, or widen `nodeSep` / `layerSep`.

## `--emit js` tree

Classes prefixed by `--prefix` (default `dia`):

```text
svg.<p> [role=img, aria-label=title, viewBox]
  g.<p>-edges > g.<p>-edge [data-from, data-to, data-step?, class?] > path.<p>-e, path.<p>-h?, text.<p>-el*
  g.<p>-nodes > g.<p>-node.<p>-g-<group>? [data-id, data-step?, class?] > rect|circle|polygon.<p>-s, text.<p>-t*
```

Edges draw before nodes, so boxes cover touching ends. `--emit svg` is the same tree with preview colours — for looking at, not for the deck.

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

- Copy output `fontSize` / `edgeFontSize` into the CSS (already scaled when `scale` < 1).
- Size the SVG to `frame.w` × `frame.h` so one SVG unit = one slide pixel.
- Use deck colours and tokens ([brand.md](brand.md), [theme.md](theme.md)), one accent hue; check light mode if the deck follows the viewer's scheme.
- `step` → `data-step`, so `reveal(el, n)` builds one stage per press. Give an edge the later step of its ends. Add `lit` steps after the build to light a path or neighbourhood. Complete example: starter `#feature-graph-flow` ([graph-demos.md](graph-demos.md#small-static-demo)).
- `aria-label` names the diagram; also put its point in notes or reading text (screen readers do not walk the boxes).

## Layout only (`--emit layout`)

`node <skill-dir>/graph/diagram.mjs spec.json --emit layout` prints geometry only:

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

Paste as `const L = <output>;` in `build()`, then:

- A relatively positioned board `L.w` × `L.h`.
- HTML cards absolutely positioned at each node's `x`, `y`, `w`, `h`, content from a table keyed by node id (spec owns sizes, slide owns content).
- One SVG connector layer: a path per edge `d` (`--len: length` for draw-on) and per `head`.
- Chips centred on `mid` with the `translate: -50% -50%` property — not `transform`, which reveal classes reset.
- Motion with `offset-path: path("<d>")`, timed from `length` for constant speed.
- `step` / `class` from the spec for reveals and colour.

Worked example: starter `#feature-diagram` (`starter/deck/feature-diagram.js`, spec `graph/feature-diagram.json`) — bundled routing, HTML cards, draw-on connectors, chips, pulses. A test fails when its `L` is stale or the script no longer parses. Regenerate with the Node version in the Cracktro repository's `.node-version` (matches CI); bundled coordinates differ across Node versions.
