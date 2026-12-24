---
keywords: ambient motion, graph.ambient, idle animation, gesture, binding, timing, reduced motion
---

# Ambient motion

[Directed scenes](art-direction.md) reject ambient motion on evidence, labels,
axes and measured marks. Keep atmosphere removable and export neutral.

During holds, let a mascot breathe, a cloud drift or a motor shake. Keep
the main action clear with **Q** pressed. Freeze text, code, tables, data
marks, axes, measurements, precision diagrams and camera. Never count
decoration as a step, interaction, simulation or liveness evidence.

For custom-painted 3D atmosphere, read the independent ambient clock from
`frame.ambientTime` rather than the stepped `frame.t`. This keeps rain, smoke
or clouds moving during holds without advancing the narrated or measured scene.

## One property

In `build({ h, s, uid })`, give each moving object a stable ID. HTML/SVG
elements can carry their own recipes without a 3D engine or WebGL.
For defaults or non-element targets use `graph.ambient`. Serve over HTTP(S).

```js
const robot = h("div", { id: uid("robot"), ambient: "breathe" }, illustration);
const tree = s("g", { id: uid("tree"), style: { transformOrigin: "50% 100%" },
  ambient: [{ type: "hover", amplitude: .02, period: 4 }, "sway"] }, branches);
const graph = {
  ambient: { seed: 42, intensity: "subtle", variation: .2 },
  scene3D: {
    objects: [{ id: "satellite", geometry: "sphere", ambient: ["hover", "sway"] }],
  },
};
```

Use one [graph](animation-graph.md). An ambient layer's `default: "breathe"`
applies to 3D objects and **opted-in**
`h`/`s` elements with `ambient: true`. Set a recipe to override, `false` to
skip that object's own motion. Children still follow their parent. Prefer
one moving group to defaults on every part. Keep connected SVG nodes and
edges together. Use a dedicated inner group when transforms, individual CSS
properties or opacity already have owners.

## Choose a gesture

[Generated catalog](ambient/catalog.md) · [Registry](engine/operators/Ambient.js)

- Start with `subtle` (gain .65); `normal` is 1, `expressive` 1.5, `off` 0.
  These are engineering defaults, not perceptual thresholds. A four-second
  `breathe` changes size by about 1% at subtle intensity.
- `amplitude` is a fraction of the reference size for translation, radians for
  rotation, a deviation from 1 for scale or light. `axis` selects x/y/z on
  axial recipes; use z rotation and x/y displacement in 2D. Set `period` in
  seconds or `frequency` in Hz; for noise, period means lattice spacing.
  `phase` is radians. Oscillator `bias` shifts the center before weighting.
- Phase comes from seed, ID, recipe and channel. `variation` adds up to half
  its value either side of nominal amplitude and frequency; it also varies
  orbit/glance direction. Set `variation: 0, phase: 0` for exact oscillators.
  Use the same recipe and `sync: "heartbeat"` to share timing intentionally.
  Drift and shimmer interpolate neighboring seeded values with cubic easing;
  glance checks only two jittered time cells, never an event log. Its attack
  takes a fraction of the duration; the remainder is decay.
- Translation and angles add. Uniform scale and material intensity multiply;
  opacity multiplies bounded attenuation, so a pulse never needs opacity
  above 1. `weight` and both bindings scale deviations toward neutral.
  The first part supplies seed/phase/variation; `strength` is the largest
  effective gain. Nothing writes back to model or authored coordinates.

## Bind without feedback

```js
const motor = h("i", { id: uid("motor"), ambient: {
  type: "vibrate", bind: { intensity: "--load", weight: "--idle" },
} });
// In the returned slide; update load only from accepted simulator snapshots.
return { el, group: "dark", graph: {
  signals: { idle: 500, load: { source: "input", key: "--occupancy" } },
  inputs: () => ({ "--occupancy": load }),
} };
```

Use the latest finite normalized observation, initially suppressing motion
until known. Show missing data separately. For a single model field,
use a [simulation signal](animation-graph.md#choose-the-source) directly.
Keep `graph.inputs()` a pure read of accepted values. Bindings are
clamped to 0–1; missing/nonfinite inputs fail. Do not read CSS back or send
poses to the model. Use a descending track to suppress idle motion during
a primary action. The [factory](ambient/examples/deck.js) shows aggregate
occupancy, not inferred worker identities.

## Apply one sample

The [game soundtrack](soundtrack.md) can read those same pose components.
See [acoustic interpretations](soundtrack-recipes.md#motion-without-mickey-mousing);
no recipe plays sound by default. Use a shared target for a crowd.

- HTML/SVG: `--ambient-x`, `--ambient-y`, `--ambient-rz`, `--ambient-scale`
  and `--ambient-opacity` drive low-specificity independent properties,
  not `transform`. X/Y reference box width/height. SVG without a transform
  attribute defaults to a centered fill box. Put authored transforms on a
  parent for a local pivot. Stronger CSS wins; multiply existing opacity by
  `var(--ambient-opacity, 1)` explicitly when sharing it.
- [3D](cracktro3d.md): `graph.scene3D` or the low-level `scene3D(el, scene)`
  adapter discovers objects at build time.
  After bindings and snapshot updates, multiply the base world matrix on the
  right by local `T Rz Ry Rx S`, about optional object-local `pivot: [x,y,z]`.
  Local translation uses model units before scale. `space: "world"` instead
  left-multiplies about the transformed pivot in world units. Descendants
  inherit transforms and light modulation. Built-in materials clamp RGB;
  custom programs consume uniforms explicitly. No camera recipe.
- Canvas and shaders: declare `ambient: { targets: { field: "drift" } }`
  inside `graph`. In `render(frame)` or `tick(ms, frame)` read the immutable
  `frame.ambient.field`, not the wall clock. Import these helpers from
  the scaffold's `animation.js`:

```js
ctx.save();
applyAmbient2D(ctx, frame.ambient.field, 80, cx, cy); // size, pivot in user units
drawDecoration(ctx);
ctx.restore();
```

  For a [managed shader](shaders.md#adapt-data-not-code), keep targets on the
  graph, not inside the effect. Declare just the parameters the shader uses:

```js
const view = CracktroDeck.shader(el, {
  shader: { fragment: "./field.frag" }, params: { u_ambientTime: 0, u_strength: 0 },
}, { host, adapt: (_, frame) => ({
  u_ambientTime: frame.ambientTime, u_strength: frame.ambient.field.strength,
}) });
return { el, group: "dark", graph: { ambient: { targets: { field: "drift" } } }, ...view };
```

  A legacy `layer.draw(frame.t, ambientUniforms(frame, "field"))` accepts
  the full map: `u_ambientTime`, `u_strength`, `u_seed`, `u_phase`,
  `u_variation`, `u_intensity`, `u_offset` and `u_rotation` (vec3), `u_scale`
  and `u_opacity`. Keep `u_time` narrative and `u_resolution` renderer-owned.
  Managed adapters reject undeclared overrides. For [3D materials](ambient/examples/deck.js)
  use `adapt: (_, node, frame) => ({ u_offset: ambientUniforms(frame, "field").u_offset })`.
  Multiply any independently calculated procedural displacement
  by strength, not time alone: a stopped wave must also be neutral.
- For thousands of particles use **one** target. Cache `ambientInstance(pose,
  stableId)` from `operators/Ambient.js` once per instance. Rotate and scale
  shared displacement by its phase and gain, in a batched Canvas path or
  using the instance matrix in a vertex shader. Keep identity independent of
  draw order. Use high precision; worker slots are float32, CPU math is
  double, GPU precision varies. Compare projected centers within one pixel
  at 1080p, not bitwise raster equality. Existing worker canvas operators
  retain their own narrative sampling and OffscreenCanvas transport.

## Timing and review

One final `Ambient` root runs on the existing graph worker. Cue end,
`stepMs` and `cycleMs` times the loop limit bound **only** narrative
tracks. On holds the worker recomposes offsets from ambient time and
current signals without extending the score. Each presentation
tick applies CSS and hands the same sample to Canvas and shader adapters;
worker replies during a pause wait for the next tick. Returning to a parked
tour remounts managed shader and 3D canvases without replaying the entrance.
`remaining()`
doesn't wait for idle cycles. `frame.ambientTime` is slide-local seconds;
tooling can pass `{ ambientTime, signals }` to `evaluateAt` independently of
the score time. `null` requests neutral. No per-object worker, timer or rAF.

Serve `skills/cracktro` and open [On standby](ambient/examples/index.html).
Watch full idle interval. Advance, reverse, open evidence, switch tabs,
revisit. Flag synchronized crowds, label drift, resume jumps.
Q, `?motion=0`, OS reduced motion, `still()`, PDF → all information,
no offsets. Check forced colors and standalone shader fallback;
[3D scenes](cracktro3d-storytelling.md) assume WebGL2.
Run `node perf/perf.mjs --root . --path '/ambient/examples/?bench'` from the
skill directory. Add recipes as reviewed registry rows, update public types
and run `node ambient/catalog.mjs`. See [research and limits](../../docs/references.md#ambient-motion).
