---
keywords: shader research, references, design notes, rendering, sources
---

# Shader design notes

Reviewed against `githubnext/cracktro` main `2158b36b` (including
[Cracktro3D #574](https://github.com/githubnext/cracktro/pull/574)).
The [layer](../engine/shaders.js) keeps the original triangle, same-origin
fetch policy, capture buffer and explicit disposal. [Cracktro3D](../cracktro3d.md)
owns geometry, matrices, native passes, state reset and per-context program
cache. Both reuse the same linker, reflected uniforms and sampled lifecycle.
The [worker](../engine/worker/runtime.js) samples time; the [operator registry](../engine/operators/index.js)
inspired trusted definitions, not a second expression parser. [CracktroSim](../simulator-slides.md)
owns observations. No feedback, clock, numerical solver or worker in the shader layer.

These are design references, not imports. All JS, GLSL and example art here
are original. No source, snippets, assets, CDN requests or licenses from the
referenced projects are bundled. Verify separate rights before reusing any
third-party code, especially individual gallery works and library modules.

| Verified source and insight | Decision, limit and cost |
| --- | --- |
| González Vivo & Lowe, *The Book of Shaders*: [uniforms](https://thebookofshaders.com/03/), [shaping](https://thebookofshaders.com/05/), [shapes](https://thebookofshaders.com/07/), [patterns](https://thebookofshaders.com/09/). Normalize pixel coordinates, shape scalar distances and repeat in space. Chapter 3 compares Shadertoy input names. | Keep `u_time` and `u_resolution`, not a gallery environment. One distance or periodic stripe calculation rather than many drawn objects. Normalized circles stretch on non-square hosts; prefer a square or correct aspect explicitly. |
| [Blender shader nodes](https://docs.blender.org/manual/en/latest/render/shader_nodes/), [Three.js TSL](https://github.com/mrdoob/three.js/wiki/Three.js-Shading-Language), [Babylon node materials](https://doc.babylonjs.com/features/featuresDeepDive/materials/node_material) and [editor](https://nme.babylonjs.com/): typed connections and reusable blocks. | Fixed-width positional sockets, no implicit casts, editor or control flow. Compile once per preparation. One temporary per node per stage; shared subgraphs do not expand exponentially. Hard limits protect compile time, not a promise that every GPU can link every graph. |
| [LYGIA](https://github.com/patriciogonzalezvivo/lygia) and [glslify](https://github.com/glslify/glslify): small functions compose better than monolithic sources. | A trusted operation can emit a helper once. No includes, build transform or copied implementations. Only the preset route fetches the five-recipe registry; grouping them avoids five requests. |
| [OGL](https://github.com/oframe/ogl), [PicoGL](https://tsherif.github.io/picogl.js/), [TWGL](https://twgljs.org/): separate programs, resources and draws; discover uniform setters. [ShaderMaterial](https://threejs.org/docs/pages/ShaderMaterial.html) vs [RawShaderMaterial](https://threejs.org/docs/pages/RawShaderMaterial.html): distinguish managed and raw stages. | Share linking and reflection, not scene management. One setup-time reflection cost. Generate only managed stages; never rewrite native sources. Accept small float arrays; native passes own samplers, additional attributes and GPU storage. |
| [WebGL2 Fundamentals](https://webgl2fundamentals.org/webgl/lessons/webgl-shaders-and-glsl.html), Khronos [WebGL2](https://registry.khronos.org/webgl/specs/latest/2.0/) and [GLSL ES 3.00](https://registry.khronos.org/OpenGL/specs/es/3.0/GLSL_ES_Specification_3.00.pdf), MDN [active uniforms](https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/getActiveUniform) and [best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices), [Spector.js](https://github.com/BabylonJS/Spector.js): stage interfaces, live resources and diagnostic visibility. | Separate 100/300 headers, cached locations, eager deletion, generated-line map and opt-in source inspection. No transpiler, per-frame reflection, production readback or embedded inspector. Preserved buffers cost memory but allow late PDF capture; cap resolution. |
| [MathBox](https://github.com/unconed/mathbox) separates data and coordinates. GPU Gems [water](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models) and [terrain](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-1-generating-complex-procedural-terrains-using-gpu) distinguish surface detail from geometry. | The analytic map and relief use the same two smooth hills. Displace a fixed indexed grid, color by unscaled height and derive normals in the fragment. No volume generation or physical claim. More tessellation costs vertex time; isolines are illustrative, not measurements. |
| [Noise](https://thebookofshaders.com/11/) and [fBm](https://thebookofshaders.com/13/), Ken Perlin [1985](https://doi.org/10.1145/325334.325247) and [2002](https://doi.org/10.1145/566570.566636), GPU Gems 2 [improved noise](https://developer.nvidia.com/gpugems/gpugems2/part-iii-high-quality-rendering/chapter-26-implementing-improved-perlin-noise); Hart [sphere tracing](https://doi.org/10.1007/s003710050084). | Deliberately **not** implemented. Extra octaves and iterative intersection work scale per pixel. No noise-as-observation, ray marcher or unbounded loop in graphs. Use a reviewed native shader with its own budget. |

Verification limits: Perlin titles/authors were checked via Crossref DOI
metadata, not ACM full text. Quilez's supplied article URLs returned 404
and Shadertoy blocked direct access. No unverified article, palette formula
or gallery shader is used as implementation evidence. Use the linked
uniform and shape chapters for the conventions actually adopted.
