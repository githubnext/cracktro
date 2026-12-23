---
keywords: hidden-depth-reveal, 3D, occlusion, viewpoint, cube, masked layers
---

# What is hidden by this viewpoint?

Use `3d:hidden-depth-reveal` for masked layers as in
[the cube study](../../starter/deck/feature-cracktro3d.js); aligned bars for inventory totals.

**Map and stage.** One cube/unit, nine/plane. Orthographic, target origin.
(1) Show 3 × 3 face at `[0,0,6]`. (2) `--reveal-1` → tilt to `[6,3,6]`
to expose two hidden layers. (3) Hold for edge inspection.

**Still and HTML.** Step 1, oblique, no ambient motion. “Two more layers sit behind
the front nine. The stack is three cubes deep.” Keep the 27 total visible.
Avoid telltale gaps and tilts that hide the front face.

## Dossier and slide metadata

```json
{"spatial":{
  "candidate":true, "reason":"The front plane hides two complete layers.",
  "recipe":"hidden-depth-reveal", "camera-purpose":"Move from face-on to oblique so the audience notices the depth behind nine faces.",
  "beats":["Establish nine faces","Tilt to reveal depth","Hold on the third layer"],
  "description":"Two more layers sit behind the front nine. The stack is three cubes deep.",
  "still":"Step 1: three faces visible, 27 cubes in the heading."
}}
```

```text
techniques: 3d:hidden-depth-reveal
animation: staged-transition
```

## [Run #hidden-depth-reveal](index.html#hidden-depth-reveal)

[Slide](deck/hidden-depth-reveal.js) · [plate and graph](deck.js) · [tests](recipes.browser.test.mjs)

```js
CracktroDeck.slide({
  id: "hidden-depth-reveal",
  build({ h, plate }) {
    const { el, host, mount } = plate(h, "Sight lines", "Nine faces hide 27 cubes.",
      "Two more layers sit behind the front nine. The stack is three cubes deep.",
      ["Face on", "Look past the edge"]);
    const objects = Array.from({ length: 27 }, (_, i) => ({
      id: `cube-${i}`,
      position: [i % 3 - 1, Math.floor(i / 3) % 3 - 1, 1 - Math.floor(i / 9)],
      scale: [.94, .94, .94],
      color: i < 9 ? "#88a5bd" : "#ffc158",
    }));
    const scene = {
      camera: { type: "orthographic", height: 5.6, position: [0, 0, 6] },
      objects,
    };
    return mount(CracktroDeck.scene3D(el, scene, {
      host,
      update({ camera }, { values }) {
        const tilt = values["--reveal-1"];
        camera.position.set([6 * tilt, 3 * tilt, 6]);
      },
    }));
  },
});
```

[Sources](../references.md#storytelling-evidence): Conlen et al. on viewpoint;
Kim et al. on the limits of immersion.
