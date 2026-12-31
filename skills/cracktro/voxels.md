---
keywords: CracktroVoxels, volume, ray traversal, storage, budgets, snapshots, brick patches, bloodSpill, voxel particles, clickable voxels
---

# CracktroVoxels

Use bounded voxels for sections, layers or spatial populations; prefer
[Cracktro3D](cracktro3d.md) meshes or instances for a few named objects.
Keep conclusions, counts, controls and descriptions in HTML.

| What changes? | Study | What to keep fixed |
|---|---|---|
| The opening closes as courses accumulate | [Progressive construction](cracktro3d/recipes/progressive-construction.md) | The two piers and the 24-cell scale |
| The top half disappears to expose three separate paths | [Section reveal](cracktro3d/recipes/section-reveal.md) | Viewpoint, channel identities and the exact HTML count |
| An alert reaches 1, 5, then 13 sites | [Semantic propagation](cracktro3d/recipes/semantic-propagation.md) | The 25 sites and the four-neighbor rule |

## Add a volume

Rerun [scaffold](setup-build.md) with `--with voxels` (or let it detect
`CracktroVoxels`). This includes `3d`, the module worker and reviewed shaders.
Use `--with art-direction,voxels` for [directed marks](art-direction.md#voxel-marks).
Serve over HTTP(S). Scaffold loads `voxels.js` as a module before deferred
slides. Alternatively, import `{ compile }` from `./voxels.js` in a reviewed deck module.

Inside a slide's `build`, with `el` and its positioned `host` already created:

```js
const compiled = CracktroVoxels.compile({
  scene: { camera: { position: [2, 2, 4] }, objects: [] },
  volumes: [{
    id: "joint", size: [8, 8, 8], cellSize: .2,
    palette: { support: { color: "#71ebcf" }, link: { color: "#ffaa6a", emission: .1 } },
    source: { type: "cells", cells: [[3, 3, 3, "support"], [3, 4, 3, "link"]] },
    bind: { "rotation.y": "--turn" }, render: { quality: "medium", ao: true },
  }],
}, { host });
return { el, graph: { signals: { turn: ".1 * sin(t)" },
  scene3D: { ...compiled.scene, options: compiled.options } } };
```

## Clickable subjects

Use `CracktroVoxels.subjects` to put a real, named button over a character
or object. Give the button and canvas the same positioned container. If the
canvas host has `role="img"` or `aria-hidden`, put the button **beside** the
host in a positioned wrapper matching the displayed canvas instead.

```js
const button = h("button", { type: "button", id: "drummer-portrait",
  hidden: true, "aria-label": "View the drummer's uniform" });
el.append(button); // Here the canvas host fills el.
const pass = CracktroVoxels.subjects([{
  button, centre: [0, .68, .15], size: [.8, 1.48, .6],
}]);
const compiled = CracktroVoxels.compile({ scene, volumes }, { host, pass });
return { el, graph: { scene3D: { ...compiled.scene, options: compiled.options } } };
```

For a sourced image, set `display: historical` and `element: drummer-portrait`
on its attribution citation. The runtime opens the same image dialog from
the button or the thumbnail. Other uses can attach a normal `click` listener.
Hover and keyboard focus add a glow, even on a paused frame. Enter and Space
activate the button. Keep an HTML alternative for fallback views.

`centre` is a world XYZ point or a function returning one. `size` is the
positive XYZ extent of a tight, axis-aligned box in world units. The pass
projects its corners on each draw, clips the rounded hit area to the viewport
and hides it offscreen or on disposal. This is not per-cell picking or a
depth test: use `visible: () => ...` to exclude concealed or unrevealed
subjects. Read the same state as the scene update, not a separate clock.
With other native passes, use `passes: [pass, labels]` instead of `pass`.
For box instances without volumes, pass the same options directly to
`graph.scene3D.options`.

## Voxel particles

For a brief blood spill, draw small box instances in the same depth buffer
as the volume. `CracktroVoxels.bloodSpill(progress, seed, emit)` samples
ten drops in local figure units above a ground plane at Y = 0. Pass a
stable seed in [0, 1) for the burst angle and a normalized
[graph cue](animation-graph.md#let-the-presenter-set-the-pace) for progress.
The sampler emits nothing at or outside the endpoints.

```js
// Inside a reviewed scene update, after resetting the instance layer:
const progress = sample.values["--reveal-1"] ?? 0;
CracktroVoxels.bloodSpill(progress, .37, (x, y, z, width, height, landed) => {
  brush.box(x, y, z, width, height, width, landed ? stain : red);
});
```

`brush` is the deck's box writer positioned at the impact, not the moving
formation. Drops flatten on landing and shrink away without volume edits,
timers or retained particles. Budget ten instances per simultaneous loss.

## Sources

`size` is XYZ, 1–1024 per axis. The volume is centered on its local origin.
Cells start at the minimum corner. `cellSize` is the positive world length
before the node's scale. Use normal TRS, `visible`, or `parent` (an existing
scene id). Never scale through zero. Bind axes, visibility and opacity to
`--graph-outputs`. Only a one-channel `decorative: true` volume may use
ambient motion. Evidence and its ancestors must stay free of ambient
transforms, including scene defaults. Never drift labels, axes or measurements.

Use 1–255 named palette roles, assigned indices in declaration order;
zero is empty. Colors are `#rrggbb`, optional emission is 0–1.
`channels` is `["material"]` or `["material","story"]`.

- `cells`: up to 65,536 `[x,y,z,roleOrIndex]` tuples, adding a final story
  byte for two channels. Do not duplicate coordinates.
- `dense`: supply `size`, `format: "R8UI"` or `"RG8UI"` and a transferable
  `data: Uint8Array`. X fastest, then Y, then Z, channels interleaved.
  Give it a dedicated buffer. Preparation transfers ownership to the worker;
  do not reuse the detached array. Empty material requires a zero story byte.
- `asset`: `url: "./assets/frame.vox"` on the deck's HTTP(S) origin.
  Single MagicaVoxel model, SIZE and XYZI, up to 256 per axis; file Z becomes
  up, file Y becomes negative Z. Declare `[fileX,fileZ,fileY]` and author
  palette roles matching file indices. Scene graphs and embedded colors are
  not imported.
- `generator`: a [registered GPU program](#gpu-generation-and-edits), a
  nonnegative 32-bit integer `seed` and optionally `params` and `bricks`.

Pass trusted [native options](cracktro3d.md#custom-glsl-and-native-passes)
as second argument, never scene JSON. `compile` → scene with geometry-free nodes,
`options`, `passes`, `bindings`, `estimates`, `prepare`, immutable `diagnostics`.
Adapter awaits worker packing before canvas creation. Manual → `await compiled.prepare()`
before renderer construction. Pack all sources before entry; no partial streaming.
Revisit/context restore → rebuild GPU checkpoint from retained buffers, reapply snapshot.
Never supply shaders, code or worker paths through data or participant input.

## Storage and budgets

The worker encodes each 8³ brick in an `R32UI` 3D page table: 0 means
empty, 1–255 means a uniform material without story data, bit 31 marks a
mixed page, bit 30 selects the atlas, and the low 30 bits give the tile
slot. The eight Z slices form a 4-by-2 grid in a 32×16 `R8UI` or `RG8UI`
tile. Integer textures use nearest sampling. Identical immutable tiles
share a slot after byte comparison. An override takes a private slot.
One `R8UI` macrocell covers 4³ bricks; a positive flag can outlive a
removal, never the reverse.

`budget` is bytes per volume (default 32 MiB). Count a four-byte page per
8³ cells, one byte per 4³ pages, 1 KiB for the palette and 512 or 1,024
bytes per unique mixed brick plus row padding. Empty and uniform materials
need no tile, but a complete sampler needs at least one tile. Add the
patch, writer and second-atlas reserves below. `estimates` gives the
preparation limits including `maxMixed` before padding and device caps.
The compiler rejects impossible declarations, preparation checks packed
occupancy and setup checks the padded shape against `MAX_TEXTURE_SIZE`
and `MAX_3D_TEXTURE_SIZE` before allocating voxel textures. If it doesn't
fit, reduce the grid, candidate set or reserve; no cells are silently dropped.
The budget excludes CPU checkpoint buffers and the shared canvas.

## Animate the view first

Use `bind` for [animation graph](animation-graph.md) outputs. Missing channels
use authored defaults, not previous frames. These keys accept static `render`
values or `--channel` bindings:

| Key | Meaning |
|---|---|
| `reveal` | 0–1, show story bytes up to `floor(255 * reveal)`. Zero is the anchor layer. Default 1. |
| `clipX/Y/Z`, `sliceX/Y/Z` | Lower and upper fractions of each axis, rounded to cell boundaries. Default whole model. |
| `dissolve` | 0–1, stable hash of cell coordinates, never frame noise. |
| `emphasis`, `highlight` | Emphasize a palette index, or warm a matching story byte. Zero disables either. |
| `fog` | 0–1 per world unit, capped at 80% haze. |

Each predicate above also accepts a range. For example,
`bind: { sliceY: { channel: "--reveal-1", from: 1, to: .5 } }` maps the
clamped 0–1 graph output to a descending cut. `highlight` and `emphasis` round to integer IDs.
Transform bindings, `visible` and `opacity` take plain channel names.

Bind `opacity` on the transform for deterministic screen coverage. Discarded
pixels leave the depth buffer untouched; this is not glass. Use story
channels for `reveal` and `highlight`. Slices, highlights, dissolve and
camera changes never upload voxel data. The [viaduct](voxels/examples/deck.js)
uses StepRise, not elapsed frames, to join the piers. Reverse the step to
return to the exact first view.

## Accepted snapshot patches

Reserve `maxPatches` on each mutable volume (default 0). Budget one extra
tile per reserved override, even when the initial brick is uniform or shared.
Pass `snapshot: () => latest` in the second argument to `compile`. `latest`
is the current visit's accepted state, not a queued simulator request:

```js
const data = new Uint8Array(512); // one material channel
data[3 + 8*2 + 64*5] = 1;
latest = { revision: 17, bricks: [{ volume: "city", coord: [4, 2, 9], data }] };
```

Send an **absolute overlay on the prepared checkpoint**, never frame deltas.
List each overridden brick coordinate once, in bricks not cells. Replace full
X-fastest 8³ bricks (1,024 interleaved bytes with story); zero-pad partial edges.
Omitted bricks revert to the checkpoint.

Change the nonnegative integer revision when data changes; identical revisions
skip transfers even for new snapshot objects. Back may decrease the revision.
Clear on leave. Read directly (`snapshot.bricks` or `snapshot.voxels`), under
`snapshot.state.voxels`, or under `snapshot.state.bricks`; `compile` also applies
patches in its native pass `before` hook, so custom `{ ...compiled.options, update }`
overrides still upload voxel brick patches without manually chaining
`compiled.options.update`. Convert accepted CracktroSim JSON arrays to typed
buffers once, outside `tick`.

## GPU generation and edits

The built-in `city` is an illustrative, seeded set of lots. Assign the first
three palette roles to structure, roof and over-limit. Example:

```js
source: { type: "generator", program: "city", seed: 42,
  params: { pitch: 16, width: 10, height: 48, risk: .75 } }
```

`pitch` and `width` are positive cell counts, `width <= pitch`. The maximum
height defaults to the Y extent. `risk` (default .85) is the fraction of that
maximum above which a tower uses role 3. The [height study](voxels/examples/deck.js)
marks the same 36-cell threshold with an ordinary translucent mesh. Optional
`source.bricks` lists candidate XYZ **brick** coordinates. Omit it to generate
all pages. Outside the list is empty. Every candidate reserves a mixed tile,
even when the shader writes zeros: there is no GPU readback to classify it.

Sample existing cells → `editable: true`, positive `maxPatches`. Send `edit` instead of `data`:

```js
latest = { revision: 18, bricks: [
  { volume: "city", coord: [4, 2, 9], edit: { from: 1, to: 3 } },
] };
```

Default `replace` changes matching material indices; preserve story byte unless
`story` supplied. Derive edits from **checkpoint**, never previous render.
Submit accepted snapshots, not frame commands. Recompute from graph time + seed
or replay fixed steps from checkpoint before accepting.

Only editable volumes allocate two atlases. Both retain the immutable
checkpoint. Reserve two ranges of `maxPatches` per atlas so a failed update
cannot overwrite a live tile, even if overrides change order. One instanced
quad draw per destination owner reads only the opposite texture. Only after
both draws succeed do new page descriptors become visible. Budget a 32-byte
job buffer per candidate or maximum edit batch, whichever is larger.

### Trusted GLSL

In a **reviewed, same-origin deck module**, register a fixed `.glsl` URL
before compiling. Never build that URL or shader text from JSON, a room, a
simulator, a client or query parameters. Data can only select registered
names and finite scalar values. Registration rejects strings, cross-origin
URLs and duplicate names. No dynamic JavaScript, external modules or redirects.

```js
CracktroVoxels.register("strata", new URL("./strata.glsl", import.meta.url), { top: 8 });
```

`strata.glsl` is a function, not a full shader. No version directive.
`params.xyzw` follows the declaration order of up to four defaults;
`gridSize` is `ivec3`. Return material in bits 0–7 and optional story in
8–15. Return zero for empty. Only emit declared indices.

```glsl
uint voxelAt(ivec3 cell, uint seedValue) {
  if (cell.y >= int(params.x)) return 0u;
  return 1u | (uint(cell.y) << 8);
}
```

Select it with `source: { type: "generator", program: "strata", seed: 0 }`.
For a custom edit, set `edit: { program: "myEdit", seed: 42, params: {} }`
on the editable volume. Its function may read `existing()` for the packed
checkpoint cell. Snapshot `edit` values override only declared defaults.
Keep functions pure, finite and bounded.

## Rendering and quality

One proxy box per visible volume runs before ordinary meshes. Perspective
and orthographic rays start on the near plane, including from inside the
box. [Bounded grid traversal](cracktro3d/references.md#voxel-traversal)
skips empty macrocells and pages, then walks cells within a mixed page.
The first visible cell supplies the face normal, transformed for nonuniform
scale, and writes its projected depth, **not the box depth**. Misses discard.
Draw opaque meshes before transparent meshes as usual.

The only style, `illustrative`, uses the shared directional light,
face-dependent ambient fill and palette color/emission. `ao` samples four
neighbors; `shadows` traces a second ray for up to 48 steps. Both default
off. `render.quality` changes the **shared 3D framebuffer**, not the HTML,
grid, data or traversal accuracy:

| Tier | Long side of the 3D buffer | Optional lighting |
|---|---:|---|
| `low` | Up to 320 px | Neither; use for broad silhouettes only |
| `medium` | Up to 1,280 px | AO |
| `high` | Host size | AO, hard shadows |

`auto` (default) chooses once at compile time from `navigator.deviceMemory`:
up to 2 GiB selects low, up to 4 selects medium, otherwise high (including
no hint). It never follows frame timing. The largest requested size wins
across volumes, subject to any tighter [adapter cap](cracktro3d.md).
Check fine details at the chosen tier. A 1080p slide with a 320×180 buffer
is **not** a native 1080p render.

Unchanged frames do no cell or resident-brick traversal on the CPU.
Reuse snapshots; don't build tuples in `tick` or poll diagnostics per frame.
There is no normal-rendering `readPixels`. [Benchmark both paths](perf.md#voxel-comparison)
on the presentation device; the size of the projected box and the length of
empty and mixed runs matter as much as the cell count. Prefer instances for
small sets of distinct cubes. There is no automatic backend crossover.

## Diagnostics and debugging

Read `compiled.diagnostics` after the first draw. It returns frozen snapshots
in volume order; entries are undefined until GPU setup. `atlas` includes
`width`, `height`, `bytes` (all copies) and `totalBytes` (including tables
and writer buffer). `pageSize` is in bricks. `virtual`, `empty`, `uniform`
and `mixed` count pages; `resident` counts referenced slots, `deduplicated`
counts shared references saved. Generated candidates count as mixed.
`initialBytes` describes setup uploads, `dirty` and `uploadedBytes` the
latest render, and `generated` all generated or edited tiles since setup.
`limits`, `tier`, `ao` and `shadows` report effective settings.

Set `render.debug` on the volume. `off` is the default.

| View | Reading |
|---|---|
| `material`, `story` | Material ID in red, or grayscale story byte |
| `macro` | First conservatively occupied 32³ region, including empty cells in it |
| `page` | First resident page: blue uniform, amber mixed |
| `owner` | First page: teal for primary, coral for alternate |
| `steps` | Red increases with primary traversal steps, saturating at 64 |
| `lod` | Blue: the single resolution |
| `bounds` | Magenta on exhausted primary rays, gray on hits |

The primary bound is 3,072 steps (three axes of at most 1,024 cells).
Any debug view marks exhaustion in magenta. Lower `render.stepLimit`
only in debug mode to make the boundary easy to exercise.

## Accessibility, export and limits

Show HTML conclusion every hold. Name host. Provide non-color cue and HTML
controls outside `aria-hidden` canvas. Missing `data-rendered` → fallback copy
(forced colors, context loss, unavailable WebGL2). Chain `enter`, `tick`, `leave`,
`still` with stepper. Match reduced-motion/export endpoints.
Await matching accepted state before capture. Verify Back, seek, revisit, final still
and PDF with [running recipes](cracktro3d-recipes.md).

Use only for bounded opaque presentations. No physics, collisions, fluids,
general volume rendering, multiplayer, persistent editing, mesh voxelization,
streaming, octrees, CPU mesh generation or independent clock.
