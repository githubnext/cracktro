# Voxel dioramas

`engine/voxel.js` (`window.CracktroVoxel`) draws 8-bit voxel scenes on
[Cracktro3D](cracktro3d.md): boxes painted into instanced layers, one dithered
shader, and a quarter-resolution stage scaled up with hard pixels.

Use it when a **crowd, a terrain or a time of day** carries the point. For a
handful of solids or a precise surface use plain `scene3D`. Choose the question
first with the [recipe selector](cracktro3d-recipes.md). A voxel slide records
the same `3d:<recipe>` technique and dossier as any other 3D slide.

Slides paint at build time, so load the script after `runtime.js` and before
the slide files. Scaffold copies the module and adds the tag when a slide
mentions `CracktroVoxel`, or with `--with voxel`.

```html
<script defer src="./runtime.js"></script>
<script defer src="./voxel.js"></script>
```

## A stage

```js
CracktroDeck.slide({
  id: "sunrise",
  loop: { cues: { walk: { duration: 1600 } } },
  build({ h }) {
    const V = CracktroVoxel, C = V.palette({ coat: "#2f56d6", skin: "#e3ab7d" });
    const hill = (x, z) => Math.round(3 * Math.exp(-(x * x + z * z) / 40) * 4) / 4;
    const el = h("section", { class: "slide" }, h("h2", {}, "Forty people climb one hill"));
    return { group: "dark", el, ...V.scene(el, {
      layers: { ground: 2048, crowd: 200 },
      camera: { position: [0, 9, 22], target: [0, 1, 0], fov: 36 },
      light: frame => V.blendLight("dawn", "noon", frame.values["--walk"]),
      statics({ ground }) { V.terrain(ground, { heightAt: hill }); },
      paint({ crowd }, frame) {
        crowd.begin();
        for (const [x, z] of V.grid(0, 8 - 6 * frame.values["--walk"], 8, 5))
          crowd.at(x, hill(x, z), z, Math.PI).box(0, .4, 0, .3, .8, .2, C.coat).box(0, .9, 0, .2, .2, .2, C.skin);
        crowd.end();
      },
    }) };
  },
});
```

`scene(el, options)` returns the `scene3D` hooks plus `redraw()`.

| Option | Meaning |
|---|---|
| `layers` | Name to box capacity, or `{ capacity, glow: true }` for boxes that ignore light and fog. One draw call each. |
| `camera` | `{ position, target, fov }`, or `(frame, view) =>` one. |
| `light` | A preset name, a light object, or `frame =>` either. |
| `disc` | A striped sun or moon in the sky: `{ at: [x, y, z], size }` in radians, or `frame =>` one. |
| `statics(brushes, view)` | Paints once per visit. `begin()` and `end()` are called for you. |
| `paint(brushes, frame, view)` | Repaints when a graph value changes. Call `begin()` and `end()` on the layers you touch; the others keep their boxes. |
| `live` | Also repaint as `frame.t` advances: rain, smoke. |
| `draw(project)` | After each frame: `project([x, y, z])` returns `[left, top]` in `host` pixels, or null. Move HTML labels with it. |
| `host` | A positioned element for an embedded view. The default fills the slide behind its HTML. |
| `pixel` · `levels` | Size of one pixel, default 4 · colour steps per channel, default 7. |
| `brush` | Your `Brush` subclass. |

`frame` is `{ t, values, reveal(i) }`; `reveal(i)` reads `--reveal-<i>` from a
`StepRise` graph. Paint only from `frame`, so replay, reverse and stills agree.
After changing other state, call `redraw()`. The stage is `.cracktro-voxel`
inside `host`; it carries `data-rendered` while the scene is on screen.

## A brush

`at(x, y, z, yaw, scale, tilt)` sets the ground point and heading. Yaw 0 faces
+z. `box(x, y, z, width, height, depth, [r, g, b], pitch)` adds a box around it,
by its centre. Both chain. Also `shadow`, `puff` (smoke, t from 0 to 1) and
`text`, a 5 × 7 pixel font with A–Z, 0–9 and `. , ! ? - : ' / + %`. Words the
audience must read stay in HTML too.

Build figures as methods, so every slide shows the same one:

```js
class Town extends CracktroVoxel.Brush {
  tree(x, y, z, scale = 1) {
    return this.at(x, y, z, 0, scale).box(0, .5, 0, .24, 1, .24, WOOD).box(0, 1.4, 0, 1.2, 1, 1.2, LEAF);
  }
}
```

A full layer drops further boxes and warns once with its name. A figure of 8 to
12 boxes reads well at this resolution; keep detail for the ones close up.

## Helpers

- `terrain(brush, { x0, x1, z0, z1, base, heightAt, colorAt, soil })`: one
  column per unit cell. Two boxes per cell, or one with `soil: false`.
- `grid(x, z, columns, rows, dx, dz, yaw)`: positions `[x, z, row, column]`.
- `rain(brush, t, { amount, count, size, … })`: streaks as a function of `t`.
- `lights`: `rain`, `dawn`, `noon`, `evening`, `dusk`, `night`, `void`.
  `blendLight(a, b, t)` moves between two.
- `rgb(hex)`, `palette({ name: hex })`, `shade`, `hash`, `clamp`, `mix`, `mix3`,
  `smooth`, `span`.

## Check

[Two islands become one](cracktro3d/examples/deck/tide.js) uses terrain, two
moving layers, a glow layer and a change of light. Serve the
[Cracktro3D examples](cracktro3d.md#examples-and-checks) and open `#tide`.

```sh
node --test skills/cracktro/engine/voxel*.test.mjs
```

Keep labels, counts and conclusions in HTML. Dither lowers contrast: put text on
a solid plate, not on the scene. Forced colors and a lost context hide the
canvas. Measure crowds with [the performance guard](perf.md).
