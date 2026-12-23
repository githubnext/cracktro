# What does depth add to a plan?

Choose `3d:planar-spatial-morph` to expose a ridge profile in a map.
Reject for a conventional time series; a line already shows the dip.

**Map and stage.** Nine terrain strips retain their map positions. Height
is elevation. (1) Establish an orthographic plan. (2) Move from near-vertical
`[0,8,.01]` to `[0,4,8.01]` on `--reveal-1` so the audience notices the
footprint's near edge. (3) Extrude and inspect on `--reveal-2`. (4) Move
from oblique to `[0,0,8.01]` on `--reveal-3` so the audience notices the
dip between summits. Keep the origin targeted throughout.

**Still and HTML.** Step 3, orthographic profile. “The two 4-unit peaks
share a 2-unit saddle.” No ambient relief changes. Avoid changing the
horizontal spacing, unmarked exaggeration or tilting while extruding.

**Hybrid: projection ambiguity.** Keep `cell0` through `cell8` in order.
A direct swap from plan to profile loses which footprint became the saddle.
Let the audience follow `cell4` (strip 5) from footprint to ridge to dip.
Back restores the oblique ridge before lowering it. Q and reduced motion
snap to the same poses; export the last one.

## Dossier and slide metadata

```json
{"spatial":{
  "candidate":true, "reason":"The footprint conceals the height of the saddle.",
  "recipe":"planar-spatial-morph", "camera-purpose":"Move from plan to profile so the audience notices the dip between peaks.",
  "beats":["Show the map","Tilt to the edge","Extrude the ridge","Resolve to profile"],
  "description":"Peaks at strips 3 and 7 rise 4 units. Strip 5 connects them at 2 units, a dip hidden in the map.",
  "still":"Step 3: the saddle is visible in a straight-on profile."
}}
```

```text
techniques: 3d:planar-spatial-morph, hybrid:projection-ambiguity
animation: staged-transition
```

## [Run #planar-spatial-morph](index.html#planar-spatial-morph)

[Slide](deck/planar-spatial-morph.js) · [plate and graph](deck.js) · [tests](recipes.browser.test.mjs)

```js
CracktroDeck.slide({
  id: "planar-spatial-morph",
  build({ h, plate }) {
    const { el, host, mount } = plate(h, "Topography", "Two peaks share a saddle.",
      "Peaks at strips 3 and 7 rise 4 units. Strip 5 connects them at 2 units, a dip hidden in the map.",
      ["Map the footprint", "Tilt to the horizon", "Raise the terrain", "Read the profile"]);
    const heights = [1, 2, 4, 3, 2, 3, 4, 2, 1];
    const scene = {
      camera: { type: "orthographic", height: 6.5, position: [0, 8, .01] },
      objects: heights.map((height, i) => ({
        id: `cell${i}`, scale: [.82, .1, 2], position: [(i - 4) * .84, 0, 0],
        color: height === 4 ? "#ffc158" : "#86a6c2",
      })),
    };
    return mount(CracktroDeck.scene3D(el, scene, {
      host,
      update({ nodes, camera }, { values }) {
        // Serialize overlapping reveals so the camera holds throughout extrusion.
        const phase = values["--reveal-1"] + values["--reveal-2"] + values["--reveal-3"];
        const tilt = Math.min(1, phase), project = Math.max(0, phase - 2);
        const rise = Math.min(1, Math.max(0, phase - 1));
        camera.position.set([0, 8 - 4 * tilt - 4 * project, .01 + 8 * tilt]);
        heights.forEach((height, i) => {
          const tile = nodes.get(`cell${i}`);
          tile.scale[1] = .1 * (1 - rise) + height * rise;
          tile.position[1] = tile.scale[1] / 2 - 2 * rise;
        });
      },
    }));
  },
});
```

**Advanced:** [relief](../../starter/deck/relief.js) displaces a mesh while
keeping the underlying contour interval fixed.

[Sources](../references.md#storytelling-evidence): Heer and Robertson on
transitions; Conlen et al. on camera staging; PowerPoint Morph and Keynote Magic Move.
