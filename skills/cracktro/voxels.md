# CracktroVoxels

Use a bounded voxel model when a cut, a sequence of layers or a spatial
population explains the claim. For a handful of distinct named objects use
[Cracktro3D](cracktro3d.md) meshes or instances instead. Keep the conclusion,
counts, controls and a useful description in HTML. See the
[shared supports example](voxels/examples/deck.js).

In a reviewed deck module, import `{ compile }` from `./voxels.js` or load
that module before using `CracktroVoxels.compile`. Serve over HTTP(S).

```js
const compiled = CracktroVoxels.compile({
  scene: { camera: { position: [2, 2, 4] }, objects: [] },
  volumes: [{
    id: "joint", size: [8, 8, 8], cellSize: .2,
    palette: { support: { color: "#71ebcf" }, link: { color: "#ffaa6a", emission: .1 } },
    source: { type: "cells", cells: [[3, 3, 3, "support"], [3, 4, 3, "link"]] },
    bind: { "rotation.y": "--turn" },
  }],
}, { host });
return { el, ...CracktroDeck.scene3D(el, compiled.scene, compiled.options) };
```

## Sources

`size` is XYZ, 1–1024 per axis. The volume is centered on its local origin.
Cells start at the minimum corner. `cellSize` is the positive world length
before the node's scale. Use normal TRS, `visible`, or `parent` (an existing
scene id). Never scale through zero. Bind axes, visibility and opacity to
`--graph-outputs`. No ambient motion on evidence or semantic positions.

Use 1–255 named palette roles, assigned indices in declaration order;
zero is empty. Colors are `#rrggbb`, optional emission is 0–1.
`channels` is `["material"]` or `["material","story"]`.

- `cells`: up to 65,536 `[x,y,z,roleOrIndex]` tuples, adding a final story
  byte for two channels. Do not duplicate coordinates.
- `dense`: supply `size`, `format: "R8UI"` or `"RG8UI"` and a transferable
  `data: Uint8Array`. X fastest, then Y, then Z, channels interleaved.
  Give it a dedicated buffer. Preparation transfers ownership to the worker.
- `asset`: `url: "./assets/frame.vox"` on the deck's HTTP(S) origin.
  Single MagicaVoxel model, SIZE and XYZI, up to 256 per axis; file Z becomes
  up, file Y becomes negative Z. Declare `[fileX,fileZ,fileY]` and author
  palette roles matching file indices. Scene graphs and embedded colors are
  not imported.

The second argument carries trusted [native options](cracktro3d.md#custom-glsl-and-native-passes),
not part of scene JSON. `compile` returns the ordinary scene with geometry-free
nodes, `options`, `passes`, `bindings`, `estimates`, `prepare` and immutable
`diagnostics`. The adapter awaits worker preparation before creating a canvas.
Manual owners must `await compiled.prepare()` before constructing a renderer.
Prepared buffers survive leave and context loss; upload happens on setup only.
Never supply shaders, code or worker paths through data or participant input.

`budget` is bytes per volume (default 32 MiB). Count a four-byte page per
8³ cells, one byte per 4³ pages, 1 KiB for the palette and 512 or 1,024
bytes per unique mixed brick plus row padding. Empty and uniform materials
need no tile. Allocation checks the budget and device limits, not a guessed
texture size. See [comparative measurements](perf.md#voxel-comparison).
