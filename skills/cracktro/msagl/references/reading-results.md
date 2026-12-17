# Reading results

This is an upstream API reference for Cracktro's pinned engine, not a deck
integration recipe. For deck work, scaffold Cracktro and use
[`graph.md`](../../graph.md) or [`diagram-layout.md`](../../diagram-layout.md);
do not install or bundle `@msagl/core` directly.

After `layoutGeomGraph(gg)`, all geometry lives on the `Geom*` objects. Source
paths are relative to `modules/core/src/`.

## Coordinate system

- **MSAGL is y-up.** With TB layered layout, the source nodes end up at the
  **largest** y.
- **The bounding box is shifted to the origin.** `layoutGeomGraph` moves the
  bounding box (nodes plus `gg.margins`, default 10 on each side) so its
  bottom-left corner is at (0, 0) (`shiftToFirstQuarter`, `layout/driver.ts`).
- **Converting to screen space.** Use `x' = x - bb.left`,
  `y' = bb.top - y`, where `bb = gg.boundingBox` (`top` is the larger y).
- **The one built-in flip.** `layoutGraphWithSugiayma(gg, token, true)`
  applies that flip itself (`layout/layered/layeredLayout.ts:56-59`), so its
  results are already in screen coordinates.

## Nodes

```js
for (const n of gg.nodesBreadthFirst) {     // includes nodes inside subgraphs
  n.id, n.center, n.boundingBox             // Point, Rectangle (left, right, bottom, top, width, height)
  n.boundaryCurve                           // the curve you supplied, translated
}
```

- Use `gg.shallowNodes` for the top level only.
- Use `gg.findNode(id)` for lookup.
- Subgraph nodes are `GeomGraph` instances, each with its own `boundingBox`.

## Edges and curves

```js
for (const e of gg.deepEdges) {
  e.source.id, e.target.id
  e.curve                                    // ICurve, or null if unrouted
  e.targetArrowhead?.tipPosition             // arrow tip on the target boundary
  e.sourceArrowhead?.tipPosition
  e.label?.center, e.label?.boundingBox      // GeomLabel
}
```

`e.curve` is one of these types:

| Class | Comes from | Convert with |
|---|---|---|
| `LineSegment` | Straight routing, short edges | `L end` |
| `BezierSeg` | Inside a spline `Curve` | `C B(1) B(2) B(3)`; `B(0)` is the start |
| `Curve` | Spline, SugiyamaSplines, Sleeve, Rectilinear | Iterate `curve.segs` recursively |
| `Polyline` | Some router paths | `for (const pp of poly.skip(1)) L pp.point`; add `Z` when `poly.closed` |
| `Ellipse` (arc) | Rectilinear corner arcs, self-loops | Sample `value(t)` from `parStart` to `parEnd`, or emit an SVG `A` arc |

The renderer-svg conversion is in `modules/renderer-svg/src/svgCreator.ts`
(around L530–620). The following upstream snippet illustrates the conversion;
deck code should use Cracktro's graph APIs instead.

```js
import {Curve, LineSegment, BezierSeg, Polyline} from '@msagl/core'

export function curveToPath(c, P) {           // P(point) -> "x y" in screen space
  const parts = [`M${P(c.start)}`]
  const add = (s) => {
    if (s instanceof Curve) s.segs.forEach(add)
    else if (s instanceof LineSegment) parts.push(`L${P(s.end)}`)
    else if (s instanceof BezierSeg) parts.push(`C${P(s.B(1))} ${P(s.B(2))} ${P(s.B(3))}`)
    else if (s instanceof Polyline) {
      for (const pp of s.skip(1)) parts.push(`L${P(pp.point)}`)
      if (s.closed) parts.push('Z')
    } else for (let i = 1; i <= 16; i++) parts.push(`L${P(s.value(s.parStart + ((s.parEnd - s.parStart) * i) / 16))}`)
  }
  add(c)
  return parts.join(' ')
}
```

Flipping y with an affine map preserves Bézier control points, so it's
enough to convert each point.

## Arrowheads

- **Where the curve stops.** Routing trims the curve by `arrowhead.length` at
  each end that has an arrowhead. The curve ends at the arrowhead's **base**
  (`curve.end` for the target, `curve.start` for the source), and the tip is
  `arrowhead.tipPosition`, on the node boundary.
- **Drawing the triangle.** Draw tip, base + n, base − n, where
  `n ⟂ (tip − base)`. `|n| = |tip − base| · tan(θ)`, and
  `@msagl/renderer-svg` uses θ = 12.5° (a 25° apex).
- **Line caps.** If you draw the arrowhead as a line marker instead, keep the
  stroke's `stroke-linecap` at `butt`, so the curve doesn't poke through the
  head.

## Labels

- `GeomLabel.center` and `.boundingBox` hold the placed label box. Its size is
  whatever you passed to the constructor.
- With `SugiyamaSplines`, labels sit in reserved slots beside their edges.
  Otherwise `EdgeLabelPlacement` puts them close to the curve, avoiding
  nodes and other labels.
- MSAGL never draws text. Measure the text before layout, and draw it at
  `label.center` after flipping y.
