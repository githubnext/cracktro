// Recommended, visually good default configuration for @msagl/core 1.1.25.
// Input and output are plain JSON so this runs unchanged in a Web Worker.
import {
  Graph, Node, Edge, Label, GeomGraph, GeomNode, GeomEdge, GeomLabel, CurveFactory, Point, Rectangle, Arrowhead,
  SugiyamaLayoutSettings, MdsLayoutSettings, FastIncrementalLayoutSettings, LayerDirectionEnum, EdgeRoutingMode,
  layoutGeomGraph, routeEdges, Curve, LineSegment, BezierSeg, Polyline,
} from '@msagl/core'

/**
 * @param {{nodes: {id: string, width: number, height: number, shape?: 'box'|'ellipse'|'circle'}[],
 *          edges: {source: string, target: string, label?: {width: number, height: number}}[],
 *          directed?: boolean}} input
 * @param {{layout?: 'auto'|'layered'|'force'|'mds', routing?: 'auto'|'spline'|'bundled'|'sleeve'|'straight'|'rectilinear'|'none',
 *          direction?: 'auto'|'TB'|'LR'|'BT'|'RL', strokeWidth?: number}} [options]
 */
export function layoutGraph(input, options = {}) {
  const n = input.nodes.length
  const m = input.edges.length
  const directed = input.directed ?? true
  const strokeWidth = options.strokeWidth ?? 1.5
  const h = median(input.nodes.map((v) => v.height)) || 20

  const layout = options.layout && options.layout !== 'auto' ? options.layout : pickLayout(n, m, directed)
  const routing = options.routing && options.routing !== 'auto' ? options.routing : pickRouting(layout, n, m)
  const direction = options.direction ?? 'auto'

  let [gg, edges] = run(direction === 'auto' ? 'TB' : direction)
  if (layout === 'layered' && direction === 'auto' && n <= 500) {
    // Wide, shallow DAGs read better left-to-right. SugiyamaLayoutSettings.AspectRatio is not applied by 1.1.25.
    const bb = gg.boundingBox
    if (bb.width > 2 * bb.height) [gg, edges] = run('LR')
  }
  return toResult(gg, edges, directed, strokeWidth)

  function run(dir) {
    // Edge labels need routed curves: EdgeLabelPlacement throws on edges without one.
    const [gg, edges] = buildGeometry(input, directed, strokeWidth, routing !== 'none')
    gg.layoutSettings = makeSettings(layout, routing, dir, h)
    try {
      layoutGeomGraph(gg)
    } catch (err) {
      // Sleeve throws on overlapping obstacles and label placement throws on unrouted edges: fall back to straight lines.
      const ers = gg.layoutSettings.commonSettings.edgeRoutingSettings
      ers.EdgeRoutingMode = EdgeRoutingMode.StraightLine
      ers.bundlingSettings = null
      for (const e of gg.deepEdges) e.requireRouting()
      if (hasPositions(gg)) routeEdges(gg, Array.from(gg.deepEdges), null)
      else layoutGeomGraph(gg)
    }
    for (const e of gg.deepEdges) {
      if (!e.curve && routing !== 'none') {
        // Bundling silently leaves edges unrouted when node boundaries overlap.
        e.curve = LineSegment.mkPP(e.source.center, e.target.center)
      }
    }
    return [gg, edges]
  }
}

function pickLayout(n, m, directed) {
  if (directed && n <= 1000 && m <= 2000) return 'layered'
  if (n <= 5000) return 'force'
  return 'mds'
}

function pickRouting(layout, n, m) {
  if (layout === 'layered' && n <= 1000) return 'spline' // SugiyamaSplines: routed inside the layered layout
  if (n <= 300) return m > 3 * n ? 'bundled' : 'spline'
  if (n <= 3000) return 'sleeve'
  return 'straight'
}

function makeSettings(layout, routing, dir, h) {
  let s
  if (layout === 'layered') {
    s = new SugiyamaLayoutSettings()
    s.layerDirection = LayerDirectionEnum[dir]
    s.commonSettings.NodeSeparation = Math.max(10, Math.round(0.75 * h)) // getter-only on SugiyamaLayoutSettings
    s.LayerSeparation = Math.max(30, Math.round(1.5 * h)) // setter clamps to >= 30
  } else if (layout === 'mds') {
    s = new MdsLayoutSettings()
    s.commonSettings.NodeSeparation = Math.max(10, Math.round(0.75 * h))
    // PivotMDS overwrites ScaleX/ScaleY with 200 (one average edge = 200 units); pin a node-relative edge length.
    const scale = Math.max(40, Math.round(3 * h))
    for (const k of ['ScaleX', 'ScaleY']) Object.defineProperty(s, k, {get: () => scale, set() {}, configurable: true})
  } else {
    s = new FastIncrementalLayoutSettings() // NodeSeparation 20, overlap removal on
  }
  const ers = s.commonSettings.edgeRoutingSettings
  ers.Padding = 4 // tight obstacle padding around nodes (default 2)
  ers.PolylinePadding = 2 // loose padding for the visibility graph (default 1)
  const mode = {
    spline: layout === 'layered' ? EdgeRoutingMode.SugiyamaSplines : EdgeRoutingMode.Spline,
    bundled: EdgeRoutingMode.SplineBundling,
    sleeve: EdgeRoutingMode.Sleeve,
    straight: EdgeRoutingMode.StraightLine,
    rectilinear: EdgeRoutingMode.Rectilinear,
    none: EdgeRoutingMode.None,
  }[routing]
  ers.EdgeRoutingMode = mode
  if (mode === EdgeRoutingMode.SplineBundling) ers.bundlingSettings.EdgeSeparation = 2 // default 0.5 merges bundles into one strand
  else ers.bundlingSettings = null // bundlingSettings is sticky: SplineRouter bundles whenever it is set
  if (mode === EdgeRoutingMode.Sleeve) ers.smoothCorners = true
  return s
}

function buildGeometry(input, directed, strokeWidth, withLabels) {
  const g = new Graph()
  const gg = new GeomGraph(g)
  const edges = []
  for (const v of input.nodes) {
    const node = g.addNode(new Node(v.id))
    const c = new Point(0, 0)
    const curve =
      v.shape === 'ellipse' ? CurveFactory.mkEllipse(v.width / 2, v.height / 2, c)
      : v.shape === 'circle' ? CurveFactory.mkCircle(Math.max(v.width, v.height) / 2, c)
      : CurveFactory.mkRectangleWithRoundedCorners(v.width, v.height, Math.min(6, v.height / 4), Math.min(6, v.height / 4), c)
    new GeomNode(node).boundaryCurve = curve
  }
  for (const [i, e] of input.edges.entries()) {
    const s = g.findNode(e.source)
    const t = g.findNode(e.target)
    if (!s || !t) throw new Error(`edge ${i} references a missing node`)
    const edge = new Edge(s, t)
    const ge = new GeomEdge(edge)
    edges.push(ge)
    if (directed) {
      ge.targetArrowhead = new Arrowhead()
      ge.targetArrowhead.length = Math.max(6, 5 * strokeWidth)
    }
    if (e.label && withLabels) {
      edge.label = new Label(edge)
      new GeomLabel(edge.label, Rectangle.mkPP(new Point(0, 0), new Point(e.label.width, e.label.height)))
    }
  }
  return [gg, edges]
}

function hasPositions(gg) {
  for (const n of gg.nodesBreadthFirst) if (n.center.x !== 0 || n.center.y !== 0) return true
  return false
}

// MSAGL is y-up; convert to y-down screen coordinates with the bounding box's top-left at (0, 0).
function toResult(gg, geomEdges, directed, strokeWidth) {
  const bb = gg.boundingBox
  const X = (p) => round(p.x - bb.left)
  const Y = (p) => round(bb.top - p.y)
  const P = (p) => `${X(p)} ${Y(p)}`
  const nodes = []
  for (const n of gg.nodesBreadthFirst) {
    const b = n.boundingBox
    nodes.push({id: n.id, x: round(b.left - bb.left), y: round(bb.top - b.top), width: round(b.width), height: round(b.height)})
  }
  const edges = [] // same order as input.edges
  for (const e of geomEdges) {
    const out = {source: e.source.id, target: e.target.id, path: e.curve ? curveToPath(e.curve, P) : null}
    if (directed && e.targetArrowhead && e.curve) {
      // Curves are trimmed by the arrowhead length: curve.end is the arrowhead base, tipPosition is on the node boundary.
      out.arrow = arrowPolygon(e.curve.end, e.targetArrowhead.tipPosition, strokeWidth).map((p) => [X(p), Y(p)])
    }
    if (e.label) out.label = {x: X(e.label.center), y: Y(e.label.center)}
    edges.push(out)
  }
  return {width: round(bb.width), height: round(bb.height), nodes, edges}
}

function arrowPolygon(base, tip, strokeWidth) {
  const d = tip.sub(base)
  const half = Math.max(d.length * Math.tan((25 * Math.PI) / 180), strokeWidth * 1.5)
  const side = d.normalize().rotate90Cw().mul(half)
  return [tip, base.add(side), base.sub(side)]
}

export function curveToPath(c, P) {
  const parts = [`M${P(c.start)}`]
  const add = (s) => {
    if (s instanceof Curve) s.segs.forEach(add)
    else if (s instanceof LineSegment) parts.push(`L${P(s.end)}`)
    else if (s instanceof BezierSeg) parts.push(`C${P(s.B(1))} ${P(s.B(2))} ${P(s.B(3))}`)
    else if (s instanceof Polyline) {
      for (const pp of s.skip(1)) parts.push(`L${P(pp.point)}`)
      if (s.closed) parts.push('Z')
    } else {
      // Ellipse arcs (rare in edge curves): sample.
      for (let i = 1; i <= 16; i++) parts.push(`L${P(s.value(s.parStart + ((s.parEnd - s.parStart) * i) / 16))}`)
    }
  }
  add(c)
  return parts.join(' ')
}

/** Minimal SVG preview of a layoutGraph() result. */
export function resultToSvg(r, {strokeWidth = 1.5, labels = {}, edgeLabels = []} = {}) {
  const o = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 ${r.width + 20} ${r.height + 20}" width="${r.width + 20}" height="${r.height + 20}" font-family="system-ui,sans-serif" font-size="12">`, '<rect x="-10" y="-10" width="100%" height="100%" fill="#fff"/>']
  for (const e of r.edges) {
    if (e.path) o.push(`<path d="${e.path}" fill="none" stroke="#57606a" stroke-width="${strokeWidth}"/>`)
    if (e.arrow) o.push(`<polygon points="${e.arrow.map((p) => p.join(',')).join(' ')}" fill="#57606a"/>`)
  }
  r.edges.forEach((e, i) => {
    if (e.label && edgeLabels[i]) o.push(`<text x="${e.label.x}" y="${e.label.y + 4}" text-anchor="middle" fill="#9a6700">${edgeLabels[i]}</text>`)
  })
  for (const v of r.nodes) {
    o.push(`<rect x="${v.x}" y="${v.y}" width="${v.width}" height="${v.height}" rx="6" fill="#ddf4ff" stroke="#0969da" stroke-width="${strokeWidth}"/>`)
    o.push(`<text x="${v.x + v.width / 2}" y="${v.y + v.height / 2 + 4}" text-anchor="middle">${labels[v.id] ?? v.id}</text>`)
  }
  o.push('</svg>')
  return o.join('\n')
}

function median(xs) {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b)
  return s[s.length >> 1]
}
function round(v) {
  return Math.round(v * 100) / 100
}
