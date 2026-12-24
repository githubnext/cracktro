---
keywords: progressive-construction, 3D, bridge, piers, build order, sequence
---

# When do the two sides meet?

Use `3d:progressive-construction` for layer or workflow order; a list for step counts.

**Map and stage.** Fix an orthographic view on both piers and the central gap.
Name materials by role; encode reveal order in story bytes. (1) Show the
24-cell gap. (2) Raise `reveal` across six paired courses on one cue,
closing four cells per course. (3) Lift the upper slice to uncover the cap.

**Still and HTML.** Step 2, full arch. Cap marks joint, not missing span.
Show arithmetic in HTML. No shuffled blocks, random colors or camera motion.

## Dossier and slide metadata

```json
{"spatial":{
  "candidate":true, "reason":"The opening narrows as the courses overlap the piers.",
  "recipe":"progressive-construction", "camera-purpose":"Keep the gap centered and both sides at the same scale.",
  "beats":["Show the opening","Close the gap in six courses","Cap the joint"],
  "description":"Each course reaches two cells farther in from both sides. Six courses close a 24-cell gap.",
  "still":"Step 2: six paired courses meet under the cap."
}}
```

```text
techniques: 3d:progressive-construction
animation: staged-transition
```

## [Run #progressive-construction](index.html#progressive-construction)

[Slide](deck/progressive-construction.js) · [plate and graph](deck.js) · [voxel bindings](../../voxels.md#animate-the-view-first)

```js
CracktroDeck.slide({
  id: "progressive-construction",
  build({ h, plate }) {
    const { el, host, mount } = plate(h, "Corbel arch", "Six courses close the gap.",
      "Each course reaches two cells farther in from both sides. Six courses close a 24-cell gap.",
      ["Start with two piers", "Add six pairs of steps", "Cap the closed joint"]);
    const cells = [];
    for (let y = 0; y < 34; y++) for (let z = 0; z < 12; z++) {
      if (y >= 30) {
        for (let x = 14; x < 30; x++) cells.push([x,y,z,"cap",255]);
        continue;
      }
      const course = y < 12 ? 0 : 1 + Math.floor((y - 12) / 3);
      for (let x = 2 * course; x < 2 * course + 10; x++) {
        const role = course ? "course" : "pier";
        cells.push([x,y,z,role,course*40], [43-x,y,z,role,course*40]);
      }
    }
    const { scene, options } = CracktroVoxels.compile({
      scene: { camera: { type: "orthographic", position: [4,3,9], height: 6.3 } },
      volumes: [{ id: "arch", size: [44,34,12], cellSize: .14, channels: ["material","story"],
        palette: { pier: { color: "#669ac8" }, course: { color: "#94e5de" }, cap: { color: "#ffb55f" } },
        source: { type: "cells", cells }, render: { quality: "low", reveal: 0, sliceY: 30/34 },
        bind: { reveal: "--reveal-1", sliceY: { channel: "--reveal-2", from: 30/34, to: 1 } } }],
    }, { host });
    return mount(CracktroDeck.scene3D(el, scene, options));
  },
});
```
