# Author a slide shader

For decorative shimmer or vertex displacement during holds, use the
[ambient frame adapter](ambient.md#apply-one-sample). Keep `u_time` on the
score and gate procedural ambient offsets with `u_strength`.

Use a fragment shader only for pixel-level effects (flow, glow, texture) that
help read a state change. Simulation, controls, labels and outcomes stay in
HTML/SVG, and the slide must tell the same story with WebGL off, without
colour, and as a still frame. Pad text inside rounded panels so clipping the
effect never clips labels. For materials in a [Cracktro3D scene](cracktro3d-storytelling.md),
assume WebGL2 and supply the textual conclusion, not a second rendering.

**Choose the cheapest useful representation.** Name the mechanism first.
Use SVG for a few marks. For continuous fields, find a [recipe](#recipes)
and configure it. Compose operations only if the preset can't express the
relationship. Reach for reviewed GLSL for a new equation or vertex stage,
and a native pass only for direct GPU control. Verify the moving *and* static
explanation. [Design and sources](shaders/references.md).

## Start with a preset

In `build({ h })`, given a slide `el` and positioned child `host` containing
a fallback, return:

```js
return {
  el, group: "dark", loop: { cues: { throughput: { duration: 1800 } } },
  ...CracktroDeck.shader(el, {
    shader: "flow", params: { density: 5, speed: .6 },
    bind: { intensity: "--throughput" },
  }, { host }),
};
```

Rerun scaffold (`--with shaders` if not auto-detected). Serve over HTTP(S).
Without `host`, the slide is the host. Keep the explanation visible. Hide
only duplicate art with `.plot[data-rendered] .fallback { display:none }`.
The adapter loads on entry, waits for cold capture, restores after context
loss, aborts on leave and exposes the fallback without WebGL or in forced
colors. A host should own one layer. Use separate hosts for multiple layers.

`params` are constants. `bind` maps **scalar** parameter names to applied
`frame.values` channels. Use the same property in CSS, SVG or 3D. Chain
`view.tick(t, frame)` if adding HTML readouts. Never derive phase from `t`
(deck milliseconds), wall time or a delta. The [animation graph](animation-graph.md)
owns pause, steps, seeking, replay, loop limits and `stillMs` for reduced
motion and exports. Without a graph, time is zero. Bind only channels
present at every sample. [Flow and HTML meter](starter/deck/flow.js).

## Recipes

Each object below replaces the second argument to `CracktroDeck.shader`.
Use `loop: { bindings: { "--amount": ".5 + .25 * sin(t)" }, cycleMs: 6283, stillMs: 1571 }`
for these examples. All are one pass. [Exact defaults, ranges and socket
types](shaders/catalog.md) are generated from the registries. Omitted RGB
colors follow light/dark bands; overrides are fixed.

| Effect and configuration | Meaning, units and cost | Still and non-color equivalent |
| --- | --- | --- |
| `{ shader: "flow", bind: { intensity: "--amount" } }` | Throughput: packet fill, not speed. Nonzero direction, density repeats/UV, speed repeats/s. Seven analytic lanes. | Keep sender/receiver arrows and a numeric meter. Mark illustrative traffic as such. |
| `{ shader: "heatmap", params: { density: 6 }, bind: { radius: "--amount" } }` | Extent of an illustrative hotspot. Center and radius in UV; density counts contour intervals. One radial distance, no inferred observations. | Label center, extent and contour interval. Use a real field for measured values. |
| `{ shader: "pulse", params: { speed: .3 }, bind: { speed: "--amount" } }` | Propagation from a UV center. Density rings/UV; speed rings/s. One distance and periodic band. Use constant speed for uniform propagation. | Show source, direction and arrival marks. Avoid rapid full-field pulses. |
| `{ shader: "surface", params: { density: 12, elevation: .2 } }` | Height from a radial sine, density radians/UV. Bind `elevation` to a 0–.5 channel. One sine per pixel; also per vertex on a mesh. | Label height range, units and exaggeration; show a cross-section. |
| `{ shader: "reveal", bind: { threshold: "--amount" } }` | Left-to-right threshold in UV; one smooth alpha edge. Use over artwork, never text. | State the threshold and inclusion rule in HTML. |

## Compose a field

```js
const effect = {
  shader: { nodes: {
    p: { op: "uv" },
    radius: { op: "distance", inputs: ["p", [.5, .5]] },
    lines: { op: "contours", inputs: ["radius", "$density"] },
    ink: { op: "gradient", inputs: ["lines", "#102030", "#54efd2"] },
  }, output: "ink" },
  params: { density: 6 },
};
```

Inputs in [socket order](shaders/catalog.md#operations) are finite numbers,
2–4 element vectors, `#rrggbb` (vec3), node IDs, `$parameter` or `$time`.
Use `uv` for coordinates. `add`, `multiply`, `sin` (radians), `abs`,
`distance`, `dot` and `smoothstep(low, high, x)` follow GLSL; keep low below
high. `gradient(x, lowRGB, highRGB)` clamps x; `opacity(rgb, alpha)` clamps
alpha. `contours(field, count)` marks integer multiples of 1/count.
`stripes(uv, direction, density, phase, fill)` uses phase in repeats. Output
RGB or RGBA. Example: [two hills and an isoline](starter/deck/field.js).

Use identifiers up to 48 characters; start with a letter or underscore.
Use every node and parameter. Limit 64 nodes, depth 16, 64 parameters;
no expressions, loops, source snippets, arbitrary functions or imports.
One assignment per reachable node per stage. Use fewer on limited GPUs.

## Native files and uniforms

For a managed layer use `{ shader: { fragment: "./field.frag" },
params: { u_seed: 7 }, bind: { u_phase: "--phase" } }`. Use exact active
uniform names. Standard inputs are optional: `float u_time` in applied
seconds, `vec2 u_resolution` in drawing-buffer pixels. Other uniforms
(`u_progress`, `u_seed`, normalized `u_pointer`, etc.) are explicitly
authored, not implicit interaction or randomness. Use finite floats, vec2–4
or flat float/vector arrays up to 256 components. Never derive paths or
programs from client data. No version translation.

UV runs bottom-left (0,0) to top-right (1,1); Y up. Correct aspect explicitly
for circular shapes. RGB is display-referred sRGB, components 0–1, no gamma
conversion. Output straight alpha: layers use non-premultiplied canvases,
3D blends into a premultiplied canvas with `blend: true`. Generated WebGL1
prefers highp with mediump fallback; WebGL2 uses highp.

### Legacy manual layer

- Fragment source is GLSL ES 1.00 in a reviewed deck file, e.g.
  `shaders/backdrop.frag`: `precision mediump float;` (check support before
  requiring `highp`), output to `gl_FragColor`. Never build shader source or
  paths from participant input.
- In `deck/<slide-id>.js`, import `../shaders.js` on entry (the scaffold copies
  it when referenced or with `--with shaders`), then
  `loadShaderLayer(host, "./shaders/backdrop.frag", { signal })`. The URL is
  relative to the **deck page**, not the slide module; serve over HTTP(S),
  same-origin, no redirects.
- Host: positioned, sized independently of the canvas. The canvas sits behind
  readable content, is pointer-transparent and hidden from assistive tech;
  also hide it in forced colors.
- `layer.draw(seconds, uniforms)` sets `u_time` (seconds) and `u_resolution`
  (drawing-buffer pixels, long edge capped at 1024). Normalize
  `gl_FragCoord.xy` by `u_resolution`; flip Y to align with a top-left SVG.
- Custom uniforms: floats or 2–4-float vectors. Pass theme colours and bounded
  values; keep per-pixel work small; redraw static scenes only when inputs
  change.

### Manual entry, exit, and capture

1. `enter()`: clean up any prior visit, capture `CracktroDeck.now()`, start
   loading with a fresh `AbortController`. Check the signal after the module
   import and after `loadShaderLayer`; dispose a layer that arrives after the
   visit was cancelled.
2. Keep the fallback mounted throughout. The loader returns `null` without
   WebGL and rejects on fetch/compile failure. Ignore cancelled loads; on
   unexpected failure dispose any acquired layer and report the error.
3. Prefer `layer.draw(frame.t, uniforms)` inside a graph tick. For legacy
   slides only, use the [slide clock](mechanics-lifecycle.md#transitions-and-slide-lifecycle)
   (ms → s), not an independent loop. With `CracktroDeck.reducedMotion()`,
   show a deterministic frame. `still()` waits for pending setup before the
   final frame, only if the same visit is still current.
4. `leave()`: abort the load, dispose the layer, clear the visit's references.
   Re-entry must work even if the previous load never finished.

## Cracktro3D materials

Select a program name from scene data. Supply reviewed effects separately:

```js
const scene = {
  materials: { topo: { program: "hills" } },
  objects: [{ id: "map", geometry: "plane", material: "topo" }],
};
const shaders = new Map([["hills", { shader: "surface", bind: { elevation: "--height" } }]]);
const view = CracktroDeck.scene3D(el, scene, { host, shaders });
```

Use a subdivided XY grid for real relief: generated UV is local XY + .5,
`shader.displacement` optionally names a scalar node added to local Z
before instance and world transforms. The built-in plane has only four
corners. Works with the same geometry, points, instance matrices, camera,
depth and lifecycle; 3D shader slides cap the long edge at 1920px. Generated
color comes from the graph, not lighting or tint. Use a native pair for
other attributes, lighting or projection. Replace the map value with
`{ shader: { vertex: "./land.vert", fragment: "./land.frag" }, bind: { gain: "--gain" } }`.
Use `#version 300 es` first in both files. See [relief](starter/deck/relief.js),
[vertex](engine/assets/shaders/land.vert), [fragment](engine/assets/shaders/land.frag)
and the [renderer ABI and reserved names](cracktro3d.md#custom-glsl-and-native-passes).

## Adapt data, not code

Use reviewed options outside effect data. From a [simulator](simulator-slides.md)
`onFrame`, retain the latest accepted snapshot of this visit. For a flow layer:

```js
const view = CracktroDeck.shader(el, { shader: "flow", params: { speed: 0 } }, {
  host, snapshot: () => latest,
  adapt: sample => ({ intensity: sample.state.utilization }),
});
```

The layer shows the fallback while `snapshot()` returns null or undefined.
Wait for the matching delivered snapshot before `still` (not just seek acknowledgment).
Do not show defaults as observations. Clear on leave. Adapters return
absolute overrides of declared keys after graph binding; no mutation,
deltas or simulation steps. Use `adapt(snapshot, frame)` or 3D
`adapt(snapshot, node, frame)` for vectors, small arrays and other applied
inputs. For example, map an ambient sample's strength to `u_strength`
without replacing `u_time`. [Worker-to-pixel check](engine/shader-effects.browser.fixture.js).
Use 3D `update` for instances, or a reviewed pass for data textures.

**Raw WebGL:** use the existing [native pass](cracktro3d.md#custom-glsl-and-native-passes),
even for full-screen work (`objects: []`). `setup(ctx)` owns allocations;
`before(ctx, frame)` and `after(ctx, frame)` get `gl`, viewport, camera,
meshes and snapshot. Legacy `draw` runs in place of `after`. Use `before`
for depth-writing [voxel passes](voxels.md), and `after` for overlays. The
renderer resets draw state; restore other state including texture bindings.
Delete owned handles in `dispose(ctx)` even on failed setup or context loss.
Never delete borrowed resources. For custom passes, `createProgram(gl,
{ vertex, fragment }, label, "300 es")` from `shader-program.js` returns
`handle`, `attributes`, `uniforms`, `uniform(name)`, float `set(name, value)`
and `dispose()`. Bind before setting. Use native APIs for matrices, samplers,
buffers, framebuffers or multi-pass work. No additional context or clock.

## Verify the result

Pass `{ host, debug: ({ vertex, fragment, lines }) => console.log(vertex, fragment, lines) }`
to inspect generation once at setup. Errors include stage, driver log and
node when the driver supplies a line. For link failures match varying
types and precision; check version and uniform budgets. For inactive
uniforms check spelling and optimizer removal. For missing channels check
the slide host's applied values, not a child node or a requested time.

The starter's Features band follows `#feature-shaders` with `#flow`, `#field`
and `#relief`. To run just those three slides from `skills/cracktro`:

```sh
node serve.mjs --dir shaders/examples --serve . --port 0
node --test engine/shader*.test.mjs engine/cracktro3d*.test.mjs engine/lazy-engine.test.mjs
node perf/perf.mjs --root . --path /shaders/examples/index.html
```

Run [contrast and axe](a11y.md), [applied FPS](perf.md) and `verify/shoot.mjs`
against the printed URL. Use `#flow --throughput` and `#field --level`
(eight seconds each). At `#relief` advance twice to tilt, then raise the
terrain. Verify the camera holds and the PDF shows the final relief.

- In the served deck, check initial, active and final frames; labels fit; same
  story in forced colors and (standalone effects only) without WebGL; reduced motion; static
  capture.
- Leave during a slow fragment fetch and after render: the fetch aborts and the
  canvas is removed. Return: exactly one canvas.

Reference: the starter's [factory burst slide](starter/deck/feature-shaders.js),
[GLSL fragment](engine/assets/shaders/factory-burst.frag) and
[browser lifecycle test](engine/shaders.browser.test.mjs). The
[F* model](starter/deck/FeatureShaders.fst) proves tile placement, uniform
packing/decoding, state thresholds and queue invariants (not GPU
floating-point or pixels). When changing modeled logic, update and recheck it
with the JavaScript and GLSL:

```bash
FSTAR_EXE=/path/to/fstar.exe node --test skills/cracktro/starter/deck/feature-shaders.fstar.test.mjs
```

Without F*, the proof check is skipped; the source drift check still runs.
