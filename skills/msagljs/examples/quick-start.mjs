// Minimal @msagl/core layout: layered (Sugiyama) with the recommended spacing.
import {
  Graph, Node, Edge, GeomGraph, GeomNode, GeomEdge, CurveFactory, Point, Arrowhead,
  SugiyamaLayoutSettings, EdgeRoutingMode, layoutGeomGraph,
} from '@msagl/core'

const g = new Graph()
const gg = new GeomGraph(g)
for (const id of ['a', 'b', 'c', 'd']) {
  new GeomNode(g.addNode(new Node(id))).boundaryCurve = CurveFactory.mkRectangleWithRoundedCorners(80, 28, 6, 6, new Point(0, 0))
}
for (const [s, t] of [['a', 'b'], ['a', 'c'], ['b', 'd'], ['c', 'd']]) {
  const ge = new GeomEdge(new Edge(g.findNode(s), g.findNode(t)))
  ge.targetArrowhead = new Arrowhead()
  ge.targetArrowhead.length = 8
}

const s = new SugiyamaLayoutSettings()
s.commonSettings.NodeSeparation = 20 // SugiyamaLayoutSettings.NodeSeparation is getter-only
s.LayerSeparation = 40
s.commonSettings.edgeRoutingSettings.EdgeRoutingMode = EdgeRoutingMode.SugiyamaSplines
s.commonSettings.edgeRoutingSettings.Padding = 4
gg.layoutSettings = s
layoutGeomGraph(gg)

// MSAGL is y-up: flip y for screen coordinates.
const top = gg.boundingBox.top
for (const n of gg.nodesBreadthFirst) console.log(n.id, Math.round(n.center.x), Math.round(top - n.center.y))
for (const e of gg.deepEdges) console.log(`${e.source.id}->${e.target.id}`, e.curve.constructor.name, 'tip', Math.round(e.targetArrowhead.tipPosition.x), Math.round(top - e.targetArrowhead.tipPosition.y))
