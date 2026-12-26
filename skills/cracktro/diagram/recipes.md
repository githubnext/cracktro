---
keywords: diagram.sequence, diagram.architecture, diagram.dataFlow, diagram.workflow, diagram.tree, diagram.lifecycle, diagram.timeline, diagram.waterfall, diagram schema, edge links
---

# Diagram recipes: v1

See [technical diagrams](../technical-diagrams.md) for selection, evidence,
validation, gallery and mounting. Run the examples from the skill directory
in a Node ES module. The `diagram` and `CracktroDiagram` exports are aliases.
For JSON add `version:1` and `family` equal to the method name to its argument.

| Record | Fields and defaults |
|---|---|
| Root | `title`, optional `description`, `frame:{w,h}` (1680 x 720), `annotations`, `steps` or `tour`, `bind`, `evidence` and family fields below |
| Entity | `id` unique in this spec, `label` defaults to ID, optional `role`, `description`, `source`. IDs start with a word character; remaining characters can also include `.`, `:`, `-`. Nodes and sequence participants take `sublabel`, `icon` (legacy AW name or [semantic ID](../icons.md)). Semantic icons accept `state` and `iconMode`. |
| Action | On a node, edge or other mark: `url:"https://…"` or `evidence` (inline excerpt or key in the root evidence map). See [working example](../technical-diagrams.md#diagram-tours-evidence-and-beams). |
| Graph | `nodes`, `edges`, optional `groups`, `boundaries`, `lanes` (nest containers with `parent`). Name the innermost container via `group` or `lane`. Optional `options:{direction,algorithm,routing,fontSize,layerSep,nodeSep,edgePadding,edgeSeparation,arrowLength}`. Default spline routes, LR except TB trees. |
| Edge | `from`, `to`, optional `type`, `label` or `guard`, `primary`. Supply explicit IDs for referenced edges, messages, annotations, activations and regions: otherwise IDs depend on array order. |
| Annotation | `{id,target,label}` names a node, message, event or span; reserve one short line. |
| Step | `label` plus operations below. Targets are an ID or array unless noted. |
| Tour | Array or `{stops:[…]}`. One selector per stop: `target`, `overview:true`, or on graphs `node`, `edge`, `group`, `path`. Optional `caption`, graph `zoom`, `beam:true` for routes. |

`reveal` targets start hidden; `hide` and `reveal` persist. `highlight`, `dim`,
`focus` (dim everything else), `isolate` (container), `upstream`, `downstream`
`trace` (edge, message, span) and `beam` (edge or message; arrays travel
simultaneously) apply to one pose. `advance` takes **one**
node, message, event or span ID and reveals through it in source order. Keep
temporal inputs chronological. `cursor` takes one time; `interval:[start,end]`
zooms to a new domain until changed. Step 0 is the initial pose.

## Graphs

```js
import { diagram } from "./diagram/index.mjs";

const architecture = diagram.architecture({
  title: "Only the API crosses into storage",
  boundaries: [{id:"private", label:"Private network"}],
  nodes: [{id:"web", role:"frontend"}, {id:"api", role:"service"},
    {id:"db", role:"database", group:"private"}],
  edges: [{from:"web", to:"api"}, {from:"api", to:"db", primary:true}],
  tour: [{path:["web","db"], beam:true, caption:"The API mediates every read."},
    {group:"private"}, {overview:true}]
});

const workflow = diagram.workflow({
  title: "Approval gates publication",
  lanes: [{id:"review"}, {id:"release"}],
  nodes: [{id:"ready", label:"Ready?", role:"decision", lane:"review"},
    {id:"approve", role:"approval", lane:"release"}, {id:"stop", role:"terminal", lane:"release"}],
  edges: [{from:"ready", to:"approve", guard:"yes"},
    {from:"ready", to:"stop", type:"failure", guard:"no"}]
});

const dataFlow = diagram.dataFlow({
  title: "Only redacted data reaches the store",
  nodes: [{id:"log", role:"source"}, {id:"redact"}, {id:"db", role:"store"}, {id:"reader", role:"consumer"}],
  edges: [{from:"log", to:"redact"}, {from:"redact", to:"db"}, {from:"db", to:"reader"}],
  steps: [{upstream:"db"}]
});

const lifecycle = diagram.lifecycle({
  title: "A transient failure stays in review",
  nodes: [{id:"review"}, {id:"done", role:"terminal"}],
  edges: [{from:"review", to:"review", type:"retry"}, {from:"review", to:"done", guard:"pass"}]
});

const tree = diagram.tree({
  title: "The API owns both modules",
  nodes: [{id:"api", role:"repository"}, {id:"auth", parent:"api"}, {id:"http", parent:"api"}],
  steps: [{downstream:"api"}]
});
```

Architecture roles include `service`, `database`, `cache`, `queue`, `actor`,
`agent`, `tool`, `gateway`, `external`, `frontend`. Use `securityBoundary` for
trust, not just grouping. Edges default to `request`; other types: `response`,
`async`, `dependency`, `failure`, `retry`. Workflow defaults to `operation`
and `transition`, also accepts the architecture edge types. Model parallelism
with a `parallel` fork and explicit outgoing branches. Decisions require at
least two distinct labeled exits. Data flow defaults to `transformation` for
both nodes and edges; also accepts `async`, `dependency`, `failure`. Sources
have no inputs and consumers no outputs. Lifecycle uses `initial`, `state`,
`terminal` and `transition`, `failure`, `retry`, `cancellation`. Terminals
have no exits. Trees use `repository`, `module` or `owner`, exactly one root,
no explicit edges; derived edge IDs are `contains:<child>`.

## Signal-driven layout

Compile in Node. The graph moves both nodes and the route, then draws the
request as the database appears. No coordinates or per-frame code.

```js
import { diagram } from "./diagram/index.mjs";

const scene = diagram.architecture({
  title: "The API reads the database",
  nodes: [{id:"api", role:"service", bind:{emphasis:"--move"}},
    {id:"db", role:"database", bind:{opacity:"--read"}}],
  edges: [{id:"query", from:"api", to:"db", label:"read",
    bind:{trace:"--read", beam:"--read", emphasis:"--read"}}],
  alternate: {direction:"TB"}, bind: {layout:"--move"}
});
```

In the deck module, pass the resulting scene to this slide builder:

```js
function requestSlide(scene) {
  const host = CracktroDeck.h("div", {style:{height:"720px"}});
  return {
    group: "system", el: CracktroDeck.h("section", {class:"slide"}, host),
    graph: {
      signals: { move: 900, read: {delay:450, duration:900} },
      diagram: { host, scene }
    }
  };
}
```

For synchronized views use `diagram: [{host, scene}, {host: clock, scene: timeline}]`
with `bind:{cursor:"--elapsed"}` on the timeline and a signal such as
`elapsed:{op:"mul", args:["read", 95]}`. See [the gallery](examples/deck.js).

## Sequence

```js
import { diagram } from "./diagram/index.mjs";

const sequence = diagram.sequence({
  title: "A miss triggers one database read",
  participants: [{id:"web", role:"frontend"}, {id:"api", role:"service"},
    {id:"cache", role:"cache"}, {id:"db", role:"database"}],
  messages: [
    {id:"get", from:"web", to:"api", label:"GET /dashboard"},
    {id:"lookup", from:"api", to:"cache", label:"lookup"},
    {id:"miss", from:"cache", to:"api", label:"miss", type:"return"},
    {id:"query", from:"api", to:"db", label:"SELECT"},
    {id:"rows", from:"db", to:"api", label:"results", type:"return"}
  ],
  activations: [{participant:"api", from:"get", to:"rows"}],
  regions: [{type:"alt", label:"Cache miss", from:"query", to:"rows"}]
});
```

Messages run in array order. `type` can be `call` (default), `request`, `async`,
`return`, `response`, `failure` or `retry`. Equal endpoints mean a self-call.
Use `note` for a short note and `time` for a recorded display value. Regions
(`alt`, `else`, `loop`, `parallel`, `phase`) and activations name inclusive
message ranges. By default each step traces one exchange and highlights both
endpoints. `pageSize` caps exchanges; automatic breaks also consider height
and active columns. A participant with an ongoing activation keeps a column
even on pages where it sends and receives nothing. When overriding steps,
include `advance` for each intended page. Keep participants in the same
relative order.

## Time

```js
import { diagram } from "./diagram/index.mjs";

const timeline = diagram.timeline({
  title:"The scan ends before review", unit:"s", timing:"illustrative",
  events:[{id:"scan", start:0, end:6, track:"CI"},
    {id:"review", role:"milestone", start:9, track:"Maintainer"}],
  steps:[{cursor:6}, {interval:[5,10], cursor:9}]
});

const waterfall = diagram.waterfall({
  title:"Two checks share the same ten seconds", unit:"s", timing:"illustrative",
  spans:[{id:"build", start:0, end:10}, {id:"scan", start:0, end:6, parent:"build"},
    {id:"tests", start:1, end:10, parent:"build", critical:true},
    {id:"review", start:10, end:12, dependsOn:"build"}],
  steps:[{trace:"tests", cursor:10}, {focus:"review", cursor:12}]
});
```

`unit` defaults to `ms`; `domain` is an optional increasing numeric crop.
Each event or span needs `start`, spans also need `end`. Use a named `track`
or a `lane` ID from `lanes` for timelines. Set `timing` globally or per item:
`measured` or `inferred` needs `source` or `evidence`; `illustrative` must
not be described as recorded. Omit `parent` or use `parent:null` on roots;
name the enclosing span on children. Use `dependsOn` for one completed
predecessor or an array such as `dependsOn:["scan","tests"]` for a join.
Mark `critical:true` only with evidence or as an explicit illustration.
Never add parent and child durations together.
