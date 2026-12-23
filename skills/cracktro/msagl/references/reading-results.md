---
keywords: MSAGL, layout results, coordinates, boundingBox, y-up, geometry
---

# Reading results

Upstream `@msagl/core` 1.1.28 (`modules/core/src/`), not a deck API ([SKILL.md](../SKILL.md)). Read `Geom*` after `layoutGeomGraph(gg)`.

## Coordinate system

- `layoutGeomGraph` → y-up. TB layered → sources at **largest** y.
- `shiftToFirstQuarter` (`layout/driver.ts`) moves bottom-left to (0, 0), including `gg.margins` (10 per side).
- To screen: `x' = x - bb.left`, `y' = bb.top - y`, `bb = gg.boundingBox` (`top` is the larger y).
- Only built-in flip: `layoutGraphWithSugiayma(gg, token, true)` (`layout/layered/layeredLayout.ts:56-59`).

## Nodes

```js
for (const n of gg.nodesBreadthFirst) {     // includes nodes inside subgraphs
  n.id, n.center, n.boundingBox             // Point, Rectangle (left, right, bottom, top, width, height)
  n.boundaryCurve                           // the curve you supplied, translated
}
```

- Top level → `gg.shallowNodes`; lookup → `gg.findNode(id)`. Subgraphs: `GeomGraph`s with own `boundingBox`.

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
| `BezierSeg` | Spline `Curve` | `C B(1) B(2) B(3)`; start `B(0)` |
| `Curve` | Spline, SugiyamaSplines, Sleeve, Rectilinear | Iterate `curve.segs` recursively |
| `Polyline` | Some router paths | `for (const pp of poly.skip(1)) L pp.point`; add `Z` when `poly.closed` |
| `Ellipse` (arc) | Rectilinear corner arcs, self-loops | Sample `value(t)` from `parStart` to `parEnd`, or emit an SVG `A` arc |

Upstream example: `modules/renderer-svg/src/svgCreator.ts` (~L530–620). Decks → Cracktro graph APIs only.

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

Affine y-flip → transform each Bézier control point.

## Arrowheads

- Base/tip: see [edge-routing](edge-routing.md#arrowheads-layoutcorearrowheadts).
- Triangle: tip, base + n, base − n with `n ⟂ (tip − base)`, `|n| = |tip − base| · tan(θ)`; renderer-svg uses θ = 12.5° (25° apex).
- Line-marker heads → `stroke-linecap: butt` prevents protrusion.

## Labels

- `GeomLabel.center`/`.boundingBox`: placed box, sized as constructed. Placement: [edge-routing](edge-routing.md#edge-labels).
- Measure text before layout; draw at flipped `label.center` yourself.
