---
keywords: CracktroSketch, graph.sketch, procedural sketching, computational illustration, drawing, hatching, annotations, prediction, roughness, sketch to precision
---

# Sketch → Execute → Discover → Revise

Draw a **claim that can change**. For example, draw one worker, run a burst,
circle the six waiting jobs, then compare three workers at the same instant.
The model owns that count. The pen owns how the audience sees it.
Start with the [thumbnail and storytelling recipes](sketch-storytelling.md)
for brush choices, research and counterexamples.

## Run the studies

From the source checkout:

```sh
node skills/cracktro/serve.mjs --dir skills/cracktro/sketch/examples --serve skills/cracktro --port 0
```

| Study | Try |
| --- | --- |
| [The Whiteboard Architect](sketch/examples/architect.js) `#architect` | Switch from one to three workers. An empty queue is not nine completed jobs. |
| [The Living Notebook](sketch/examples/notebook.js) `#notebook` | Scrub days 4, 7 and 11. Stem, branches and blooms follow a worker's delayed stocks, not a botanical forecast. |
| [From Doodle to Mathematics](sketch/examples/math.js) `#math` | Advance three times. Check the 8 m span and the 3 m clearance at 2 m; reverse to the same rough drawing. |
| [The Invisible Machine](sketch/examples/machine.js) `#machine` | Tilt the bearing, then separate it. The plan and extruded gear use the same tooth profile. |

For **Draw Your Prediction**, run
`node skills/cracktro/workspace.mjs preview demos/wanninkhof --port 0`
and open `#gust-lab`. Predict, commit, advance and explain the hatched gap.
The two synthetic winds average to 6 m/s; their squared speeds don't
average to 36 unless both winds are equal.

## One graph, one SVG

The [scaffold](setup-build.md) detects `CracktroSketch` or a literal
`graph.sketch`. For indirect use select `--with sketch`. Serve over HTTP(S).
In a custom page put `<script type="module" src="./sketch.js"></script>`
after the runtime and before **deferred** slide scripts. No drawing library,
extra worker, timer or animation loop. In `build({ h, s })`:

```js
const host = s("svg", { viewBox: "0 0 720 320", role: "img",
  "aria-label": "A proposed sagging beam is replaced with a straight brace." });
const shapes = [
  { id: "datum", kind: "line", points: [[40, 100], [680, 100]],
    brush: "pen", roughness: 0, construction: true, opacity: .35 },
  { id: "beam", kind: "curve", points: [[40, 100], [360, 300], [680, 100]],
    weight: 6, progress: "--draw", anchors: { hinge: [40, 100] },
    morph: { progress: "--fix", to: { points: [[40, 100], [360, 100], [680, 100]],
      roughness: 0, weight: 3 } } },
];
return { group: "light", el: h("section", { class: "slide" }, host),
  graph: {
    signals: { draw: 850, note: { delay: 850, duration: 250 },
      fix: { delay: 1700, duration: 700, bezier: [.2, .85, .3, 1] } },
    sketch: { host, shapes, seed: 12, brush: "pencil",
      scaffolding: f => 1 - f.values["--fix"],
      annotations: [{ id: "sag", target: "beam", kind: "circle",
        progress: "--note", opacity: f => 1 - f.values["--fix"] }] },
  } };
```

Pass a single output or an array, each with a distinct SVG. Shapes are
ordered back to front, with stable, unique `id`s. Numeric fields take
literals, `"--signal"` or pure `frame => number` bindings. For `points`,
`d`, `transform`, `anchors` or `color`, return the whole field. Never
randomize on a frame. Read [accepted observations](animation-graph.md#choose-the-source)
such as `waiting: { from: "line.stages.0.queued" }`. Leave “pending” visible
until the model responds. Don't advance a simulation inside a binding.

Use the same [presenter steps](animation-graph.md) as the other layers:
replace a cue with `--reveal-1` from `StepRise`. Back, seek, pause, replay,
motion-off and capture all sample the graph. The visit adapter disposes
observers and shapes on leave. Pick `stillMs` for continuous expressions;
don't force observational fractions to 1 just because motion is reduced.
For a manual layer call `const drawing = CracktroSketch.scene(svg, shapes, options)`
on entry, `drawing.render(frame)` from `graph.render`, then `drawing.destroy()`
on leave. Use **either** the adapter **or** manual rendering.

## Geometry, paint and identity

`CracktroSketch.geometry(spec)` works without a DOM. It returns the exact
SVG `d` and ordered `strokes` with `d`, `role`, `color`, `width`, `opacity`
and optional solid `fill`. Use resolved literal fields here. For Canvas,
cache `new Path2D(stroke.d)` per stroke, clip fill strokes to `new Path2D(d)`,
use round joins/caps and resolve palette colors once. Paint on the existing
graph sample. Keep hit tests on `d`, never on the texture.

| `kind` | Fields in SVG units |
| --- | --- |
| `line`, `polyline`, `arrow` | `points: [[x,y], ...]`; two points for a line; optional `headSize` on the last arrow segment |
| `curve` | Three quadratic or four cubic control points, including endpoints |
| `rect`, `ellipse` | `x,y,width,height` or `cx,cy,rx,ry` |
| `path` | SVG `d`, including relative commands, arcs and multiple contours |

Choose `pencil`, `pen`, `marker`, `chalk`, `highlighter`, `correction`,
`ink` or `engraving` independently of the skin. Override `weight`,
`roughness` (0–4), `bowing`, `overshoot`, `passes` (1–3), `pressure`,
`taper`, `broken` (fractions). `roughness: 0` draws one exact outline.
Close a curve or polyline with `closed: true`. Choose `fill` from `solid`,
`hatch`, `crosshatch`, `stipple`, `scribble`, `irregular`; set `fillColor`,
`fillOpacity`, `spacing` and `angle` in degrees. The scene clips texture
to the canonical outline. Use `color` or inherit diagram/skin ink. Pass
`tokens: directed.tokens` from [art direction](art-direction.md) to map
each `role` to its palette. Keep correction red and highlighter yellow
only where they contrast; don't encode meaning in hue alone.

`drawing.path(id)` is the stable canonical path; read its `getBBox()`,
`getPointAtLength()` or `isPointInStroke()` rather than group bounds.
`drawing.anchor(id, name)` resolves a local `[x,y]` after transforms;
`start`, `end`, `center` are available without authoring anchors.
Use `fromMark(mark, style)` on a [CracktroViz](visualization-engines.md)
line, polyline, polygon, circle or rect; `connector(mark, style)` takes
the routed `wire` of a [compiled diagram](diagram-output.md). Retain
original labels, keyboard targets, axes, data and hit testing. To move
between unlike layouts use `CracktroViz.interpolate` on the native scenes,
not point matching by eye. For [hybrid transitions](cracktro3d-recipes.md#hybrid-transitions)
use `domId`, `key` and optional `members` on the two native endpoints.
Mount those groups before `directed.bind` validates them. Match `key` to
the same spatial subject and use its graph for tilt, extrusion and return.

## Choreograph a revision

| Move | Bind |
| --- | --- |
| Draw, trace, complete | `progress` from 0 to 1. Individual paths use arc length. Multi-contour textures expose successive pen lifts. For a deliberate order, `sequence(t, [2,1,3], .25)` returns three fractions with two pauses. Use cue easing for variable speed. |
| Retrace, erase, redraw | `retrace` overlays a heavier pass. `erase` removes ink from the end. Reverse `erase` to redraw the same seed. To correct, cross out the old claim first, then draw its replacement. |
| Shade, highlight, remove construction lines | Bind `shade` separately from the outline, a `highlight` annotation to a later cue, and `scaffolding` on the output for all `construction: true` marks. |
| Transform, simplify, straighten | Bind an SVG `transform` or `morph: { progress, to }` on numeric fields and equal-length point arrays. Place redundant points on the final straight segments. Finish at the exact measured coordinates and `roughness: 0`. |
| Duplicate, distribute, regroup | Spread `...CracktroSketch.distribute(shape, offsets, "--spread")` into `shapes`; `offsets` are `[dx,dy]` pairs. Reverse to regroup. Label the population and aggregate explicitly before replacing it with a distribution. |

### Annotate a moving subject

Use `annotations` or `const note = CracktroSketch.annotate(svg, spec)`.
For the latter call `note.render(frame)` **after** the target moves and
`note.destroy()` on leave. A string `target` or `to` in `graph.sketch`
names a shape. Otherwise pass an element (including a code token, chart
mark or diagram node), text `Range`, SVG point or `{x,y,width,height}`.
A callback may read the latest simulation pose, return `null` when hidden,
or return `{ host: ctx.canvas, point: ctx.anchor("gear", local) }` in
[Cracktro3D's after pass](cracktro3d.md#technical-illustration).
For mechanical parts, declare the marks as data in
[CAD annotations](cracktrocad.md#annotations).
The overlay converts screen bounds through its inverse screen matrix.

Use `kind` `underline`, `highlight`, `strike`, `correction`, `cross`,
`check`, `circle`, `box`, `bracket`, `margin`, `callout`, `measurement`
or `uncertainty`. `arrow`, `connector` and `comparison` require `to`.
Set `text`, `padding`, `fontSize`, `color` and `brush`; bind `progress`
to appear, hold at 1 to persist and fade with `opacity`. Measurements and
intervals default to exact pen marks. Supply actual endpoints and units;
don't imply a symmetric interval if the estimate isn't its midpoint.

## Living illustrations

`illustration("gate", { id: "exit", x: 40, y: 80, width: 160, open: "--load",
parts: { arm: { color: "var(--ui-accent)" } } })` returns shapes. Spread
them into the scene. Address `exit.arm` and its `tip` anchor independently.
Use the [metaphor pass](metaphors.md) to specify what a part means:

- `person`, `group`, `population`, `parcel`, `server`, `repository`,
  `document`, `message`, `queue`, `pipeline`, `gate`, `conveyor`.
- `gear`, `spring`, `bridge`, `support`, `tree`, `roots`, `branch`, `network`,
  `funnel`, `scale`, `clock`, `container` (or `tank`).
- `crack`, `leak`, `barrier`, `failure`, `spotlight`, `magnifier`, `thoughtBubble`.

`behaviors` turns a literal into a pose or a binding into a frame reader.
Use `flow(points,t)` along a polyline, `accumulation(count,capacity)`,
`growth(t,start,end)`, `propagation(t,hop,hops)`, `stress(load,limit)`,
`deformation(points,sag)` and `fracture(severity)`. `attraction` and
`repulsion` take a point, center and strength; `clustering` takes points,
centers, **model assignments** and strength. `multiplication(count,index)`,
`decay(lost,initial)` and `recovery(restored,remaining)` visualize supplied
fractions. `kineticTexture(phase,angle,swing)` and `ambient(phase,amplitude)`
use graph phase in cycles, not a clock. Neutralize decorative motion for
Q and capture with [ambient bindings](ambient.md).

## Ask for a prediction

```js
const guess = CracktroSketch.prediction(svg, {
  x: 80, y: 40, width: 520, height: 260, label: "Predict the height",
  actual: [0, .75, 1, .75, 0], fallback: [0, .5, 1, .5, 0],
  missing: [1, 3], color: "#a43915", modelColor: "#144fa1",
  describe: (i, v) => `At ${2*i} m: ${(4*v).toFixed(2)} m`,
});
```

Supply 1–1024 equally spaced samples in `[0,1]`, bottom to top, and
optional inclusive `missing` indices. Use a curve for trajectories,
relationships, boundaries or a distribution; `kind: "points"` for discrete
placements, or one curve sample for a horizontal threshold. Mouse, touch
and pen share pointer capture. Left/Right select a sample, Up/Down adjust
by `step`, Home/End reach the limits, Enter marks and Delete clears.
Present visible instructions and ordinary buttons for `commit()`,
`revise()` and `reset()`. `reveal()` hatches discrepancies; pass normalized
accepted model values on the same grid to `reveal(samples)` for a live run.
Ask what mechanism explains the largest gap. `snapshot()` and `onChange`
expose copies; unmarked values are `null`. Label `fallback` as an example.
Use `still()` on capture: it shows only authored values, never audience ink.
Destroy a dynamically removed pad with `destroy()`.

No network or persistence. For a [room activity](room-activities.md),
follow with an existing quiz about the *reason* for the discrepancy.
Don't send participant traces or infer a score from drawing precision.

## Budgets and review

Prefer under 200 moving marks and 1,000 simple static strokes per panel.
Check frame cost with `inspectGraph().rendererUs` on target hardware;
aim for under 4 ms of a 16.7 ms frame. Unchanged geometry is retained;
animate transforms or dashes, not new arrays of identical points. A held
1,000-line scene with two passes should write nothing on unrelated revisions.
Above 12 people use dots, above 64 use density; queues above 24 slots also
aggregate. Keep exact totals alongside. Drop repeated passes and increase
hatch spacing before sacrificing a label. For dense series, keep the
native chart and sketch only the explanation.

Geometry limits: 2,048 input points, 65,536 path characters, 4,096
contour samples, 8,192 pieces per pass, 2,048 marks per texture layer.
Split unusually long paths at natural lifts. Run
`CracktroSketch.check(svg, shapes, frame)` on the active slide. Review
rough measured marks, varying seeds, decorative motion on references,
unexplained uncertainty, tiny labels and intersecting annotation boxes.
These are warnings, not a substitute for checking both schemes, resizing,
reverse navigation, keyboard use, no-input playback and the exported still.
