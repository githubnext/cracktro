---
keywords: CracktroCAD, parametric CAD, mechanical parts, housing, enclosure, blueprint, isometric, annotations, exploded assembly, dimensions
---

# CracktroCAD

Describe mechanical parts as data. The compiler turns them into one
[Cracktro3D](cracktro3d.md) scene, drawn as a blueprint, isometric or
perspective view and moved by the slide's [animation graph](animation-graph.md).
[CracktroSketch](sketch.md) draws its annotations and the
[shader engine](shaders.md) colors its surfaces, on that same graph.
Use it to explain how an object fits together, not to manufacture it.

## Draw an assembly

Put the model in `graph.scene3D.cad`. The compiler loads on entry.

```js
CracktroDeck.slide({
  id: "sensor-housing",
  build({ h }) {
    const el = h("section", { class: "slide" }, h("h2", {}, "The lid lifts off without tools"));
    return { group: "Hardware", el, graph: {
      signals: { open: { delay: 400, duration: 900, bezier: [.2, .8, .2, 1] } },
      scene3D: { cad: {
        units: "mm",
        view: "isometric",
        explosion: "--open",
        parts: [
          { id: "base", shape: "housing", size: [90, 26, 60], wall: 2.5, radius: 8,
            cutouts: [{ side: "front", at: [0, 2], size: [16, 8], radius: 2 }] },
          { id: "board", shape: "box", size: [70, 2, 42], position: [0, -6, 0], explode: [0, 26, 0], color: "#3f8f63",
            parts: [{ id: "motor", shape: "cylinder", radius: 7, height: 12, position: [18, 7, 0] }] },
          { id: "lid", shape: "box", size: [90, 3, 60], radius: 8, position: [0, 14.5, 0], explode: [0, 60, 0],
            finish: { shader: "heatmap", face: "top", params: { color: "#ff7043", density: 6 }, strength: "--open" } },
        ],
        dimensions: [{ part: "base", axis: "x" }, { part: "base", axis: "z" }],
        annotations: [
          { kind: "callout", part: "motor", at: [0, 6, 0], text: "Heat source", offset: [220, -40], progress: "--open" },
          { kind: "measurement", part: "base", at: [-45, 13, 30], to: "lid", toAt: [-45, -1.5, 30], text: "Lift" },
        ],
      } },
    } };
  },
});
```

Rerun scaffold (auto-detect or `--with cad`). Serve over HTTP(S). To place
the drawing in part of a slide, add a positioned `host` beside `cad`.
`cad` replaces the native scene fields; `host` and `options` still apply.
State the conclusion in HTML: the canvas is hidden from screen readers and
absent in forced colors or without WebGL2.

## Parts

Y is up and front faces +Z. Every shape is centered on its own origin.
`position` and `rotation` (degrees, X then Y then Z) are relative to the parent.
Children in `parts` follow their parent; omit `shape` for a plain group.

| Shape | Fields |
|---|---|
| `box` | `size: [x, y, z]`, `radius` for vertical corners, `holes` through Y |
| `cylinder` | `radius`, `height`, `bore`; along Y |
| `cone` | `radius`, `height`, `tip` radius |
| `sphere` | `radius` |
| `extrude` | `profile: [[x, y], ...]`, `depth` along Z, `holes` |
| `revolve` | `profile: [[radius, y], ...]` around Y |
| `gear` | `teeth`, `module`, `depth` along Z, `bore` |
| `housing` | `size`, `wall`, `floor` (default `wall`), `radius`, `cutouts` |

A hole is `{ at, radius }`, or `{ at, size, radius? }` for a rectangle. `at` is
`[x, z]` on a box and `[x, y]` on an extrusion.

A housing is hollow with an open top; add a `box` as its lid. Each cutout names
a `side`: `front` and `back` use `at: [x, y]`, `left` and `right` use `[z, y]`,
`bottom` uses `[x, z]`. Coordinates are model axes, never mirrored. Keep
cutouts on the flat wall, clear of rounded corners, floor and rim.

Set `color: "#rrggbb"` and `opacity` per part. A translucent housing shows
its contents in isometric and perspective views.

## Views

| `view.mode` | Result | Options |
|---|---|---|
| `blueprint` | Third-angle orthographic sheet, dashed hidden edges | `sides` (default `["front", "top", "right"]`), `grid`, `hidden` 0–1 |
| `isometric` | Equal scale on all three axes, no vanishing point | `azimuth` 45, 135, 225 or 315, `orbit` |
| `perspective` | Camera lens | `azimuth`, `elevation`, `fov`, `orbit` |

A bare string selects the defaults. All views take `fit` (margin, default
1.15), `paper` and `ink`. `fit: 1` removes the margin; moving parts still stay in
frame. Switch views by changing `view` only.

`dimensions` prints the generated size of a part along its **own** axis, so
the number cannot disagree with the model. Set `offset` or, on a blueprint,
`side` to move it. An axis pointing at the camera is an error. Sizes are not
converted: `units` (`mm`, `cm`, `m`, `in`) is only the label.

## Annotations

`annotations` are hand-drawn marks from Sketch's `CracktroSketch.annotate`.
They follow their parts through motion, orbit and resizing.

| `kind` | Points at | Fields |
|---|---|---|
| `callout` | A spot on `part` | `text` (required), `at`, `offset` of the text in pixels (default `[60, -60]`) |
| `arrow`, `connector`, `comparison` | From `part` to another part | `to`, `at`, `toAt`, `text` |
| `measurement` | The same | Prints the current distance after `text`, so it counts as parts move |
| `box`, `circle`, `bracket`, `cross`, `check` | Around the whole part | `text` |

`at` and `toAt` are points in each part's own coordinates, `[0, 0, 0]` by default.
All kinds take `side` (blueprint sheet), `color`, `brush` (a
[Sketch brush](sketch.md)) and `progress`, a number, signal or range from 0 to 1
that draws the mark in. Marks sit above the drawing, even when another part hides
theirs; bind `progress` to show them once it is visible. The camera doesn't
reserve room for them, so raise `view.fit` when text nears the edge.

## Shader finishes

`finish` colors one part with an existing shader. CAD passes it to
Cracktro3D as an [`options.shaders` material](shaders.md#cracktro3d-materials);
it creates no second canvas.

- `shader`: the preset `flow`, `heatmap`, `pulse` or `reveal`, or a
  [node graph](shaders.md#compose-a-field) `{ nodes, output }`.
- `params` and `bind` work as in [shaders.md](shaders.md#start-with-a-preset). `bind` takes raw signals
  within the preset's range. `background` defaults to the part's color.
- `face`: the side the pattern is projected from, straight through the part
  (default `front`). UV runs 0–1 across the part seen from there.
- `strength`: 0–1 or a signal (default .8). Lower values show more shading and edges.
  The part's `opacity` multiplies it, so a translucent part stays see-through.
  The same finish at another opacity counts as a different finish.

A finish is illustrative unless its inputs are real data; label it as such.
Blueprints omit finishes. `surface`, `displacement` and GLSL files are
rejected because they would move vertices or load code from the config.

The shader engine's own API is unchanged. Its global is `window.CracktroShaders`
(`slide`, `loadShaderLayer`), and decks use `graph.shader` or
`CracktroDeck.shader(el, effect, options)`. Use those for a full-slide or
panel effect, on a different `host` from the CAD drawing.

## Motion

Declare signals on the graph. It owns time, seeks, stills and reduced motion.

- `explosion: "--open"` moves every part with `explode` by that offset times
  the signal. A number fixes the separation. Override one part with
  `bind: { explosion: "--lid" }` to stage the order.
- `bind: { "rotation.y": { signal: "--turn", from: 0, to: 90 } }` replaces that
  axis while the signal has a value. Any `position` or `rotation` axis works.
  A bare `"--turn"` uses the raw value in degrees or length units.
- `bind: { visible: "--show" }` shows the part above zero.
- `view: { mode: "perspective", orbit: { signal: "--turn", from: 0, to: 360 } }`
  circles the model. Blueprints don't orbit.

Prefer `{ signal, from, to }`: the camera frames the whole range for signals
from 0 to 1, including full turns and signals that move independently, so parts
don't leave the picture. Many independent joints in one chain get a looser frame.
Raw signals are framed only for 0–1.

A `gear` lies in the XY plane. To lay it flat **and** spin it, use
`rotation: [90, 0, 0]` and bind `rotation.y`. Mesh two gears by placing them
`module * (teethA + teethB) / 2` apart and turning them in opposite
directions at the inverse tooth ratio.

## Compile directly

```js
import { compile } from "./cracktrocad.js";
const { scene, options, measurements } = compile(spec);
const graph = { signals, scene3D: { ...scene, options } };
```

`compile` is pure and runs in Node tests. `measurements.parts.base` holds the
`size` and material `volume`, excluding children. Pass Cracktro3D
[slide options](cracktro3d.md) as the second argument to keep an `update` or
native passes; they run after the CAD ones. Spread both `scene` and `options`:
the options contain the motion, framing, shader programs, dimension text and
annotations. `shaders` you pass are kept beside the CAD finishes.

## Limits

- Not a solid modeler: no booleans between parts, fillets on arbitrary edges,
  threads, tolerances, interference checks or STEP/STL export. Curves are
  polygons with `segments` sides (12–128, default 48), so volumes and holes are
  slightly small. Printed diameters use the authored radius. Gear teeth are straight-sided, not involute.
- Blueprints follow drawing conventions but aren't standards-compliant and have
  no printed scale. Curved sides of a part that rotates have a fainter outline.
- Up to 256 parts, 16 levels, 200,000 vertices before views are repeated, 32
  holes per part, 32 dimensions, 32 annotations and 16 different finishes. Lengths run from 0.001 to 100,000.
- One drawing per slide. For two views at once, use blueprint `sides`.
- Input is finite plain data. Unknown fields, functions, overlapping holes and
  walls too thick for a cavity throw an error naming the field. Parts have no `scale`, which would
  falsify dimensions.

Tests: `node --test skills/cracktro/engine/cracktrocad.test.mjs
skills/cracktro/engine/cracktrocad.browser.test.mjs`.
