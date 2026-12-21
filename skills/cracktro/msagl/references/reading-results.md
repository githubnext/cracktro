# Reading results

Upstream `@msagl/core` 1.1.28 API; not a deck entry point ([SKILL.md](../SKILL.md)). After `layoutGeomGraph(gg)` all geometry lives on the `Geom*` objects. Source paths are relative to msagljs `modules/core/src/`.

## Coordinate system

- Y-up: with TB layered, sources get the **largest** y.
- `layoutGeomGraph` shifts the bounding box (nodes + `gg.margins`, 10 per side) so its bottom-left is (0, 0) (`shiftToFirstQuarter`, `layout/driver.ts`).
- To screen: `x' = x - bb.left`, `y' = bb.top - y`, `bb = gg.boundingBox` (`top` is the larger y).
- Only built-in flip: `layoutGraphWithSugiayma(gg, token, true)` (`layout/layered/layeredLayout.ts:56-59`).

## Nodes

```js
for (const n of gg.nodesBreadthFirst) {     // includes nodes inside subgraphs
  n.id, n.center, n.boundingBox             // Point, Rectangle (left, right, bottom, top, width, height)
  n.boundaryCurve                           // the curve you supplied, translated
}
```

- `gg.shallowNodes`: top level only; `gg.findNode(id)`: lookup; subgraph nodes are `GeomGraph`s with their own `boundingBox`.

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

`e.curve` types:

| Class | Comes from | Convert with |
|---|---|---|
| `LineSegment` | Straight routing, short edges | `L end` |
| `BezierSeg` | Inside a spline `Curve` | `C B(1) B(2) B(3)`; `B(0)` is the start |
| `Curve` | Spline, SugiyamaSplines, Sleeve, Rectilinear | Iterate `curve.segs` recursively |
| `Polyline` | Some router paths | `for (const pp of poly.skip(1)) L pp.point`; add `Z` when `poly.closed` |
| `Ellipse` (arc) | Rectilinear corner arcs, self-loops | Sample `value(t)` from `parStart` to `parEnd`, or emit an SVG `A` arc |

Upstream conversion: `modules/renderer-svg/src/svgCreator.ts` (~L530–620). Illustration only; deck code uses Cracktro's graph APIs.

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

An affine y-flip preserves Bézier control points, so converting each point is enough.

## Arrowheads

- Base/tip: see [edge-routing](edge-routing.md#arrowheads-layoutcorearrowheadts).
- Triangle: tip, base + n, base − n with `n ⟂ (tip − base)`, `|n| = |tip − base| · tan(θ)`; renderer-svg uses θ = 12.5° (25° apex).
- Line-marker heads: keep `stroke-linecap: butt` so the curve doesn't poke through.

## Labels

- `GeomLabel.center`/`.boundingBox`: placed box, sized as constructed. Placement: [edge-routing](edge-routing.md#edge-labels).
- MSAGL never draws text: measure before layout, draw at the flipped `label.center`.
