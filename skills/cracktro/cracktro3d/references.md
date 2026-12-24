---
keywords: Cracktro3D, references, research, rendering, WebGL, architecture
---

# Cracktro3D source register

Reviewed 2026-12-22–23 UTC. The five pinned READMEs below informed the
initial design. The expanded review checks those decisions against the
implementation, teaching material and alternatives; it does not imply that
every reference preceded the code. See the [guide](../cracktro3d.md),
[engine](../engine/cracktro3d.js) and [Cracktro bibliography](../../../docs/references.md).

**Reuse boundary for every entry:** ideas and API behavior only. No third-party
code, shaders, models, text or assets are bundled. License labels describe
upstream code, not blanket permission to copy documentation, examples or
artwork. Standards are normative references; books, manuals and papers remain
their authors' work. Recheck terms and attribution before any reuse.

## Storytelling evidence

These are design precedents, not evidence that a 3D slide always teaches better.

- Conlen et al., [Cinematic Techniques in Narrative Visualization](https://doi.org/10.48550/arXiv.2301.03109)
  (2023, arXiv:2301.03109). A corpus of cinematic devices, not a causal test.
- Kim et al., [Understanding the Impact of Spatial Immersion in Web Data Stories](https://arxiv.org/abs/2411.18049v2)
  (2025 revision). Distinguish interest and persuasion from understanding.
- Yang et al., [Understanding 3D Data Videos: From Screens to Virtual Reality](https://doi.org/10.1109/PacificVis56936.2023.00029)
  (IEEE PacificVis 2023, 197–206). Experience ratings and understanding are different outcomes.
- Wang et al., [CineFolio: Cinematography-guided camera planning for immersive narrative visualization](https://doi.org/10.1016/j.visinf.2025.100259)
  (Visual Informatics 9(3), 100259, 2025). Planning viewpoints and camera transitions.
- Heer and Robertson, [Animated Transitions in Statistical Data Graphics](https://doi.org/10.1109/TVCG.2007.70539)
  (IEEE TVCG 13(6), 1240–1247, 2007). Staging and correspondence in statistical graphics.
- Bruckner and Gröller, [Exploded Views for Volume Data](https://doi.org/10.1109/TVCG.2006.140)
  (IEEE TVCG 12(5), 1077–1084, 2006). Separate occluding structures.
- Li et al., [Interactive Cutaway Illustrations of Complex 3D Models](https://doi.org/10.1145/1276377.1276416)
  (ACM TOG 26(3), article 31, 2007). Expose a target while preserving surrounding context.
- Treves and Skarlatidou, [What path and how fast? The effect of flight time and path on user spatial understanding in map tour animations](https://doi.org/10.1080/15230406.2016.1275812)
  (Cartography and Geographic Information Science 45(2), 128–139, 2018). Map tours, not a universal timing rule.
- Segel and Heer, [Narrative Visualization: Telling Stories with Data](https://doi.org/10.1109/TVCG.2010.179)
  (IEEE TVCG 16(6), 1139–1148, 2010). Author-directed sequencing and audience exploration.

Official authoring precedents: Microsoft [PowerPoint Morph](https://support.microsoft.com/en-gb/powerpoint/training/use-the-morph-transition-in-powerpoint?nochrome=true)
and [3D models](https://support.microsoft.com/en-au/office/graphics-visuals/get-creative-with-3d-models);
Apple [Keynote Magic Move](https://support.apple.com/guide/keynote/add-transitions-tanff5ae749e/mac)
and [3D objects](https://support.apple.com/en-us/guide/keynote/tane2b2f4354/mac);
Autodesk Fusion [Explode the assembly](https://help.autodesk.com/cloudhelp/ENU/Fusion-Animate/files/GUID-CCBE4164-214A-4931-B7FB-DA4DC1F3B40B.htm).

## Architecture: initial sources

| Project and pinned passage | Decision informed |
|---|---|
| **OGL**, `oframe/ogl` README: [design goals, lines 25–31](https://github.com/oframe/ogl/blob/385ce65c352c70734a36dc98c787fdd1d30ddb3b/README.md#L25-L31), [renderer, transform, program and mesh example, lines 98–150](https://github.com/oframe/ogl/blob/385ce65c352c70734a36dc98c787fdd1d30ddb3b/README.md#L98-L150), [extras, line 236](https://github.com/oframe/ogl/blob/385ce65c352c70734a36dc98c787fdd1d30ddb3b/README.md#L236) | Keep the browser context visible. Expose matrices and programs directly; leave special effects in deck code. |
| **Three.js**, `mrdoob/three.js` README: [scene, camera, mesh and render example, lines 32–58](https://github.com/mrdoob/three.js/blob/21a2e131ee587adabae92578eedb819ff181b151/README.md#L32-L58) | Familiar names and composition via `Scene.add`. A mesh combines geometry and material. Do not adopt a renderer-owned loop. |
| **A-Frame**, `aframevr/aframe` README: [architecture, lines 58–72](https://github.com/aframevr/aframe/blob/022bcc5f6eef09ff60d3f2110604c78cae0cd5b1/README.md#L58-L72), [declarative primitives, lines 99–117](https://github.com/aframevr/aframe/blob/022bcc5f6eef09ff60d3f2110604c78cae0cd5b1/README.md#L99-L117) | Readable primitive names and local transform properties, but JSON-shaped objects instead of custom elements or an ECS. |
| **PicoGL.js**, `tsherif/picogl.js` README: [resource and draw-call example, lines 8–52](https://github.com/tsherif/picogl.js/blob/151ef6d64a8fa1e5a85b96fc6339f3657ee4e4ba/README.md#L8-L52), [separate passes, lines 102–118](https://github.com/tsherif/picogl.js/blob/151ef6d64a8fa1e5a85b96fc6339f3657ee4e4ba/README.md#L102-L118) | Prepare vertex arrays, buffers and programs once; expose native handles to passes without wrapping framebuffer or texture APIs. |
| **TWGL**, `greggman/twgl.js` README: [program, buffers, uniforms and draw, lines 22–62](https://github.com/greggman/twgl.js/blob/64f57ba4e91a5691e9f1e497f4e96fc10513ff97/README.md#L22-L62) | Localize repetitive attribute setup and uniform lookups; keep actual GL calls inspectable. |

## Rendering decisions: expanded review

| Source and locator | Application, simplification and cost |
|---|---|
| **Primary architecture:** [OGL](https://github.com/oframe/ogl) (Unlicense), [examples](https://oframe.github.io/ogl/examples/); [core](https://github.com/oframe/ogl/tree/385ce65c352c70734a36dc98c787fdd1d30ddb3b/src/core) (`Renderer`, `Transform`, `Camera`, `Geometry`, `Program`, `RenderTarget`), [math](https://github.com/oframe/ogl/tree/385ce65c352c70734a36dc98c787fdd1d30ddb3b/src/math) (`Mat4`), [extras](https://github.com/oframe/ogl/tree/385ce65c352c70734a36dc98c787fdd1d30ddb3b/src/extras) (`InstancedMesh`) | Keep local/world matrices, native handles and a visible draw boundary. Two classes suffice: groups, cameras and meshes are records. Parent-first traversal recomputes all matrices per changed sample rather than maintaining dirty subtrees. Render targets belong to passes. |
| [PicoGL.js](https://github.com/tsherif/picogl.js) (MIT), [draw example](https://tsherif.github.io/picogl.js/), [VertexArray](https://tsherif.github.io/picogl.js/docs/VertexArray.html), [UniformBuffer](https://tsherif.github.io/picogl.js/docs/UniformBuffer.html); [TWGL](https://github.com/greggman/twgl.js) (MIT), [overview](https://twgljs.org/), [buffer and program helpers](https://twgljs.org/docs/module-twgl.html) | Prepare one VAO per mesh, share geometry buffers and programs, cache locations. Fixed attribute locations and individual uniforms mean more calls than uniform blocks but no layout packer or general reflection layer. |
| [regl](https://github.com/regl-project/regl) (MIT), [resources and commands](https://regl-project.github.io/regl/), [API](https://github.com/regl-project/regl/blob/gh-pages/API.md); [t3d.js](https://github.com/uinosoft/t3d.js) (BSD-3-Clause), [customizable rendering](https://uinosoft.github.io/t3d.js/docs/) | Isolate a reviewed pass with explicit draw-state resets. Extra state writes avoid querying the driver. No generated JavaScript, command compiler or render pipeline; passes own their extra bindings and cleanup. |
| [Three.js](https://github.com/mrdoob/three.js) (MIT), [API](https://threejs.org/docs/), [examples index](https://threejs.org/examples/), [Scene Graph](https://threejs.org/manual/pages/scenegraph.html); [X3DOM](https://github.com/x3dom/x3dom), [author manual](https://doc.x3dom.org/), [Transform](https://doc.x3dom.org/author/Grouping/Transform.html) | Nest local transforms and inherit visibility. One parent per node and XYZ Euler rotation keep the data readable; use an extra group for a pivot. No DOM synchronization or general scene interchange. Three.js manual links here use the current `manual/pages/` location instead of the former `manual/en/`. |
| [A-Frame](https://github.com/aframevr/aframe) (MIT), [docs](https://aframe.io/docs/), [components](https://aframe.io/docs/1.8.0/core/component.html); [PlayCanvas](https://github.com/playcanvas/engine) (MIT), [engine](https://developer.playcanvas.com/user-manual/engine/) vs [web components](https://developer.playcanvas.com/user-manual/web-components/) | Keep the declarative slide adapter separate from manual rendering. Resolve primitive names at construction; no custom-element lifecycle, ECS or per-frame parsing. Changes to topology require preparation. |
| [React Three Fiber](https://github.com/pmndrs/react-three-fiber) (MIT), [docs](https://r3f.docs.pmnd.rs/), [objects](https://r3f.docs.pmnd.rs/api/objects), [scaling performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance); [Drei](https://github.com/pmndrs/drei) (MIT), [Bounds](https://pmndrs.github.io/drei/staging/bounds), [Html](https://pmndrs.github.io/drei/misc/html) | Named geometry and materials, explicit framing and `project()` for local HTML labels. Reuse resources without reconciliation; authors handle occlusion and placement instead of paying for layout or picking. |

## Voxel traversal

[CracktroVoxels](../voxels.md) uses the [WebGL 2.0 specification](https://registry.khronos.org/webgl/specs/latest/2.0/)
for integer textures, framebuffer writes, instancing and fragment depth.
Amanatides and Woo, [*A Fast Voxel Traversal Algorithm for Ray Tracing*](https://www.eecs.yorku.ca/~amana/research/)
(1987), inform the incremental cell-plane walk. Equal crossings advance
together. Empty regions advance to their far plane.

For comparison, Laine and Karras, [*Efficient Sparse Voxel Octrees*](https://research.nvidia.com/publication/2010-02_efficient-sparse-voxel-octrees)
(2010), and Crassin et al., [*GigaVoxels*](https://www-sop.inria.fr/reves/Basilic/2009/CNLE09/CNLE09.pdf)
(2009), address larger hierarchies and streaming. A presentation here
instead prepares a finite page table and a single resolution before entry.

## Native WebGL and mathematics

| Source and locator | Application, simplification and cost |
|---|---|
| **Primary implementation:** Gregg Tavares, [WebGL2 Fundamentals](https://webgl2fundamentals.org/) ([repository](https://github.com/gfxfundamentals/webgl2-fundamentals), BSD-3-Clause), [pipeline](https://webgl2fundamentals.org/webgl/lessons/webgl-fundamentals.html), [scene graph](https://webgl2fundamentals.org/webgl/lessons/webgl-scene-graph.html), [instancing](https://webgl2fundamentals.org/webgl/lessons/webgl-instanced-drawing.html), [textures](https://webgl2fundamentals.org/webgl/lessons/webgl-3d-textures.html); [WebGL Fundamentals](https://webglfundamentals.org/) | Vertex attributes feed a shared mesh. One instanced draw trades 76 bytes per instance (four matrix columns and RGB) for fewer submissions. Use native WebGL2, not WebGL1 extension emulation; no texture loader. |
| [Perspective](https://webgl2fundamentals.org/webgl/lessons/webgl-3d-perspective.html), [orthographic](https://webgl2fundamentals.org/webgl/lessons/webgl-3d-orthographic.html), [camera](https://webgl2fundamentals.org/webgl/lessons/webgl-3d-camera.html), [directional light](https://webgl2fundamentals.org/webgl/lessons/webgl-3d-lighting-directional.html); [glMatrix](https://github.com/toji/gl-matrix) ([overview](https://glmatrix.net/), MIT) | Reuse column-major float arrays; compute look-at and projection directly. Inverse-transpose normals preserve lighting under nonuniform scale at a vertex cost. Only one direction plus ambient fill, no lighting system. |
| Khronos [registry](https://registry.khronos.org/webgl/), [WebGL 2.0](https://registry.khronos.org/webgl/specs/latest/2.0/) ([IDL source](https://github.com/KhronosGroup/WebGL/blob/main/specs/latest/2.0/index.html)); MDN [WebGL](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API), [WebGL2RenderingContext](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext), [bufferSubData](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext/bufferSubData) | Divisors and indexed/array instanced draws are native. Upload changed instance prefixes and versioned position/normal buffers; fixed capacity and topology avoid per-frame reallocation. |
| Pharr, Jakob & Humphreys, [*Physically Based Rendering*](https://www.pbr-book.org/), [4th ed. §5.2](https://pbr-book.org/4ed/Cameras_and_Film/Projective_Camera_Models); [Scratchapixel](https://www.scratchapixel.com/), [projection matrices](https://www.scratchapixel.com/lessons/3d-basic-rendering/perspective-and-orthographic-projection-matrix/projection-matrix-introduction.html); Joey de Vries, [LearnOpenGL](https://learnopengl.com/), [instancing](https://learnopengl.com/Advanced-OpenGL/Instancing) | Compare projective cameras and repeated draws. Use perspective for replication and orthographic scale for counts, not lens simulation or desktop GL APIs. |

## Shaders and procedural surfaces

| Source and locator | Application, simplification and cost |
|---|---|
| **Primary shader guide:** Patricio Gonzalez Vivo & Jen Lowe, [*The Book of Shaders*](https://thebookofshaders.com/), [uniforms](https://thebookofshaders.com/03/), [shaping](https://thebookofshaders.com/05/), [color](https://thebookofshaders.com/06/), [shapes](https://thebookofshaders.com/07/), [patterns](https://thebookofshaders.com/09/), [noise](https://thebookofshaders.com/11/) ([repository](https://github.com/patriciogonzalezvivo/thebookofshaders), README reserves rights) | [Interference](examples/deck/interference.js) maps distance to crest height, height to color and `smoothstep` to the label fade. Two analytic sources and a sampled phase, no noise texture or shader clock. |
| Khronos [GLSL ES 3.00](https://registry.khronos.org/OpenGL/specs/es/3.0/GLSL_ES_Specification_3.00.pdf), §§4.3.5, 4.3.8 and PDF pages 97, 102, 112; [docs.gl ES 3](https://docs.gl/el3/) entries [smoothstep](https://docs.gl/el3/smoothstep), [dFdx](https://docs.gl/el3/dFdx) | Use explicit locations and reset named floats on each draw. Surface derivatives compute normals without streaming them from the CPU, at the cost of fragment work. |
| Three.js [ShaderMaterial](https://threejs.org/docs/pages/ShaderMaterial.html) vs [RawShaderMaterial](https://threejs.org/docs/pages/RawShaderMaterial.html); [Shadertoy](https://www.shadertoy.com/) interface via [WebGL2 Fundamentals](https://webgl2fundamentals.org/webgl/lessons/webgl-shadertoy.html) | Use complete reviewed shader pairs, not injected declarations. Pass graph values rather than `iTime`. Shadertoy itself denied access; no individual shader consulted or reused. Licenses vary per work. |
| [LYGIA](https://github.com/patriciogonzalezvivo/lygia) ([site](https://lygia.xyz/); Prosperity/Patron terms, not a permissive default); [glslify](https://github.com/glslify/glslify) (README: MIT) | Organize the example into small local functions. No shader imports, runtime includes, dependency resolution or bundling. |
| Mark Finch, [GPU Gems ch. 1, Effective Water Simulation](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models); NVIDIA [contributors](https://developer.nvidia.com/gpugems/gpugems/contributors), [vol. 2](https://developer.nvidia.com/gpugems/gpugems2), [vol. 3](https://developer.nvidia.com/gpugems/gpugems3) | Summed waves illustrate superposition. The example displaces a fixed indexed grid and reuses it for line strips; no physical water model, extra render target or post-processing. Volumes 2–3 are background indexes only. |
| Inigo Quilez, [articles](https://iquilezles.org/articles/), [3D](https://iquilezles.org/articles/distfunctions/) and [2D](https://iquilezles.org/articles/distfunctions2d/) distance functions | Compare implicit shapes with explicit geometry. The example uses radial distances, not an SDF library or per-pixel ray marcher. No formulas or shader snippets ported. |

## Scientific visualization, performance and animation

| Source and locator | Application, simplification and cost |
|---|---|
| [MathBox](https://github.com/unconed/mathbox) (MIT), [gallery](https://mathbox.org/), [area and surface primitives](https://github.com/unconed/mathbox/blob/master/docs/primitives.md); [Manim Community](https://github.com/ManimCommunity/manim) (MIT), [manual](https://docs.manim.community/), [Quickstart](https://docs.manim.community/en/stable/tutorials/quickstart.html) | Compare a sampled domain with its visual marks. One indexed surface plus cross-sections; replication builds one copy per step. The deck, not a math DSL or video timeline, supplies staging. |
| [deck.gl](https://github.com/visgl/deck.gl) (MIT), [layers](https://deck.gl/), [performance](https://deck.gl/docs/developer-guide/performance); [luma.gl](https://github.com/visgl/luma.gl) ([toolkit](https://luma.gl/), [MIT](https://github.com/visgl/luma.gl/blob/master/LICENSE)); [Observable Plot](https://github.com/observablehq/plot) (ISC), [site](https://observablehq.com/plot/), [marks](https://observablehq.github.io/plot/features/marks) | [Backlog](examples/deck/backlog.js) maps accepted worker counts to two instance batches. No layer manager, aggregation or duplicate model; rebuilding attributes costs work proportional to the visible population. |
| MDN [WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices), [context restoration](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/webglcontextrestored_event); Three.js [cleanup](https://threejs.org/manual/pages/cleanup.html), [on demand](https://threejs.org/manual/pages/rendering-on-demand.html), [multiple scenes](https://threejs.org/manual/pages/multiple-scenes.html), [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) | Delete resources on leave, reconstruct after loss, skip unchanged inputs. One canvas per active illustration instead of a shared scissor atlas trades re-entry compilation for simple ownership. Preserving pixels for export costs framebuffer memory. |
| MDN [OffscreenCanvas](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas); [Spector.js](https://github.com/BabylonJS/Spector.js) ([inspector](https://spector.babylonjs.com/), MIT) | Alternatives, not installed or benchmark tools. Leave sampling and simulation in existing workers; GL stays on the main thread for DOM capture. Use Chrome pixel readback in tests, not in the render loop. |
| [Rocket](https://github.com/rocket/rocket) (Zlib); Blender [Geometry Nodes](https://docs.blender.org/manual/en/latest/modeling/geometry_nodes/) ([instances](https://docs.blender.org/manual/en/latest/modeling/geometry_nodes/instances.html)) and [Shader Nodes](https://docs.blender.org/manual/en/latest/render/shader_nodes/) ([inputs and outputs](https://docs.blender.org/manual/en/latest/render/shader_nodes/introduction.html)) | Track synchronization is inherited from Cracktro. Compose reusable marks and numeric parameters, resolving bindings once rather than adding a second node system or editor. |

### Historical context, not implementation sources

Publication metadata checked through [Crossref](https://api.crossref.org/works/10.1145/37401.37407);
the citations do not imply a full-text review.

- John Lasseter, [Principles of traditional animation applied to 3D computer animation](https://doi.org/10.1145/37401.37407), SIGGRAPH 1987, pp. 35–44. Staging is the useful comparison: [replicas](examples/deck/replicas.js) moves the camera only to reveal a relationship.
- Ken Perlin, [An image synthesizer](https://doi.org/10.1145/325334.325247), SIGGRAPH 1985, pp. 287–296, and [Improving noise](https://doi.org/10.1145/566570.566636), SIGGRAPH 2002, pp. 681–682. See also the author's [texture notes](https://mrl.cs.nyu.edu/~perlin/doc/oscar.html) and [reference page](https://mrl.cs.nyu.edu/~perlin/noise/). Neither noise algorithm is needed here.
- John C. Hart, [Sphere tracing: a geometric method for the antialiased ray tracing of implicit surfaces](https://doi.org/10.1007/s003710050084), *The Visual Computer* 12 (1996), pp. 527–545. Alternative to rasterization, deliberately deferred.
- [Visualizing the Fourth Dimension](https://4d.hypercomplex.org/) was suggested but the host did not resolve. No claims or implementation decisions rely on it.

## Cracktro integration references

The baseline is [`githubnext/cracktro` at b33b011329da351c3afdf2240d9c03c91be65c7a](https://github.com/githubnext/cracktro/tree/b33b011329da351c3afdf2240d9c03c91be65c7a/skills/cracktro).
Paths below are relative to `skills/cracktro/` at that revision unless
marked repository root. Line numbers refer to the baseline, not the new files.
For current sampling use [animation graph v2](../animation-graph.md) and
[`engine/animation.js`](../engine/animation.js), not the historical module below.

| Area | Specific sources | What was reused or constrained |
|---|---|---|
| Timing and lifecycle | `mechanics-lifecycle.md` (Hooks, Export and capture, Hidden slides), `animation-graph.md` (Choose the smallest clock, Optional drawing, Let the presenter set the pace); `engine/runtime.d.ts:170–205,238–254`; `engine/runtime.js` [stepper](https://github.com/githubnext/cracktro/blob/b33b011329da351c3afdf2240d9c03c91be65c7a/skills/cracktro/engine/runtime.js#L631-L660), [attachLoop](https://github.com/githubnext/cracktro/blob/b33b011329da351c3afdf2240d9c03c91be65c7a/skills/cracktro/engine/runtime.js#L6133-L6198), `restyle:8249–8266`, current-slide tick at `13444` | Enter/restart/leave, reduced motion, scheme invalidation and final sampled tick before still. |
| Lazy delivery | [engine/runtime.js:6254–6336](https://github.com/githubnext/cracktro/blob/b33b011329da351c3afdf2240d9c03c91be65c7a/skills/cracktro/engine/runtime.js#L6254-L6336), `engine/lazy-engine.test.mjs`, `scaffold.mjs:191–266`, `scaffold.test.mjs:1186–1270`, `build/lint.js:18–22`, `setup-build.md` (engine files), `deck-files.md` (Files and ownership), root `.github/scripts/runtime-bundle.mjs` (`RUNTIME_FILES`) | Fixed script allowlist, shared loads, stale entry cancellation, optional engine detection and release inventory. |
| Graph and worker | [engine/loop.js:65–206](https://github.com/githubnext/cracktro/blob/b33b011329da351c3afdf2240d9c03c91be65c7a/skills/cracktro/engine/loop.js#L65-L206), `engine/protocol.js:21–51`, `engine/applier.js:89–175`, `engine/worker/index.js:4–67`, `engine/worker/runtime.js:16–110` | Shared or transferred float buffers are recycled. Consume immutable `SlideFrame.values`, not worker messages or CSS readback. |
| Operators and score | `engine/operators/index.js:1–28`, [StepRise.js:1–28](https://github.com/githubnext/cracktro/blob/b33b011329da351c3afdf2240d9c03c91be65c7a/skills/cracktro/engine/operators/StepRise.js#L1-L28), `engine/operators/PointCloud.js:5–65`, `engine/worker/tracks.js:1–51`, `engine/worker/expression.js:1–49`, `starter/deck/feature-animation-graph.js` | Use the existing step slots, key interpolation and expression parser. No new operators or clocks. |
| Rendering | [engine/shaders.js:1–108](https://github.com/githubnext/cracktro/blob/b33b011329da351c3afdf2240d9c03c91be65c7a/skills/cracktro/engine/shaders.js#L1-L108), `shaders.md` (host, source and lifecycle); `engine/graph.js:180–183,1457–1458,2042–2044,2170–2188,2603`; `engine/treemap.js:1–18` | Reviewed same-origin source, preserved drawing buffer, accessible alternative, context lifetime, buffer updates and classic-script/Node export pattern. |
| Slide precedents | [graph-slide.md](../graph-slide.md#loading), [feature-shaders.js](../starter/deck/feature-shaders.js) (entry, abort, forced colors and still), [feature-orbital-loom.js](../starter/deck/feature-orbital-loom.js) (PointCloud, cycle and still sample) | Delay even context creation until entry; keep the HTML explanation independent of the canvas. Release on leave rather than retaining adjacent viewers. |
| Simulation | `simulator.md` (Setup, Faithful or illustrative), `simulator-slides.md:1–88`, [engine/sim.js:1819–1854](https://github.com/githubnext/cracktro/blob/b33b011329da351c3afdf2240d9c03c91be65c7a/skills/cracktro/engine/sim.js#L1819-L1854), `:1908–1953,2358–2441`, `sim.mjs` (`nodeWorker`, `stateAt`), `engine/sim.test.mjs` (model files), `images/examples/deck/dispatch.js` | Use `attach`, `onFrame`, worker backpressure, run and checkpoint matching. Never assume an RPC reply is a snapshot. |
| Queue example | [sim/work-queue.js:1–81](https://github.com/githubnext/cracktro/blob/b33b011329da351c3afdf2240d9c03c91be65c7a/skills/cracktro/sim/work-queue.js#L1-L81) | Existing discrete-event M/M/c worker, not a port. Illustrative inputs: seed 7, arrivals 3/s, three workers at 0.5/s each, event steps 40, 100 and 180. The waves are an original procedural illustration, not measured data. |
| Capture and PDF | [engine/runtime.js:12129–12166](https://github.com/githubnext/cracktro/blob/b33b011329da351c3afdf2240d9c03c91be65c7a/skills/cracktro/engine/runtime.js#L12129-L12166), `:12276–12415`, `engine/pdf.js:95–103,236–243`, `engine/runtime.browser.test.mjs:2256–2320` | Settle steps, preserve canvas pixels for DOM snapshots, exercise the actual share-dialog PDF path. |
| Demos and browser verification | `kinetic/examples/index.html`, `kinetic/examples/deck.js`, `sim/examples/index.html`, `kinetic/kinetic.browser.test.mjs` (`open`, `attach`), `engine/shaders.browser.test.mjs:44–109`, `engine/shaders.browser.fixture.js`, `engine/bibliography.browser.test.mjs` | Standalone deck layout, same-origin external fixture scripts, headless Chrome, pixel readback and graceful fallback tests. |
| Measurement and checks | `perf.md` (Run, Check applied graph frames, What it measures), `perf/perf.mjs` (`serve`, `launch`, budgets), `perf/graph-fps.mjs` (`graphRates`, `check`), `verify/shoot.mjs` (`captureSlides`, `launchBrowser`), `a11y.md` (Run the browser scan), `a11y/scan.js`; root `CONTRIBUTING.md`, `.github/scripts/test.sh`, `.github/scripts/dom-lint/check.sh` | Existing frame and revisit budgets, reduced-motion screenshots, axe scan, runtime type check, test and source-policy checks. |
| Repository policy | Root [AGENTS.md](../../../AGENTS.md), [CONTRIBUTING.md](../../../CONTRIBUTING.md), [docs/references.md](../../../docs/references.md) | Reviewed file-only extensions, no data-driven loading, focused regressions and separation of adopted precedents from background reading. |
