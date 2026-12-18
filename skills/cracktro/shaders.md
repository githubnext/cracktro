# Author a slide shader

Use a fragment shader when pixel-level motion helps the audience read a state
change. Keep simulation, controls, labels, and outcomes in HTML or SVG. The
slide should tell the same story with WebGL off, without color, and in a still
frame. Use visible labels and distinct shapes for meaning; use the shader for
effects such as flow, glow, or texture. Give text padding inside rounded
panels so clipping the effect does not clip the labels.

## Files and uniforms

Keep GLSL ES 1.00 fragment source in a reviewed file in the deck, such as
`shaders/backdrop.frag`. Use `precision mediump float;` (or check support if
you require `highp`) and write the result to `gl_FragColor`. Do not assemble
shader source or paths from participant input.

In `deck/<slide-id>.js`, import `../shaders.js` on entry. The scaffold copies
the helper when it sees the reference or when passed `--with shaders`. Commit
your fragment alongside the deck. Call
`loadShaderLayer(host, "./shaders/backdrop.frag", { signal })`: the fragment
URL is relative to the **deck page**, not the slide module. Serve the deck
over HTTP(S); the fragment must be same-origin, without redirects.

- Use a positioned host whose size is independent of the canvas. Stack the
  decorative canvas behind readable content. It is pointer-transparent and
  hidden from assistive technology; hide it in forced colors, too.
- `layer.draw(seconds, uniforms)` sets `u_time` in seconds and `u_resolution`
  in drawing-buffer pixels, with the long edge capped at 1024. Normalize
  `gl_FragCoord.xy` by `u_resolution` before mapping to the slide's own
  coordinate space. Flip Y when aligning with an SVG whose origin is top left.
- Custom uniforms are floats or vectors of two to four floats. Pass theme
  colors and bounded values from the slide; keep the per-pixel work small
  and draw static scenes only when their inputs change.

## Entry, exit, and capture

1. In `enter()`, clean up any prior visit, capture `CracktroDeck.now()`, and
   start loading with a fresh `AbortController`. Check its signal after the
   module import and again after `loadShaderLayer` completes. Dispose any
   layer returned after that visit was cancelled.
2. Keep the fallback mounted throughout. The loader returns `null` without
   WebGL and rejects on fetch or compile failure. Ignore cancelled loads;
   on unexpected failure, dispose any layer you acquired and report the error.
3. Use the [slide clock](mechanics.md#transitions-and-slide-lifecycle) for animation, not an
   independent animation loop. Convert elapsed milliseconds to seconds.
   When `CracktroDeck.reducedMotion()` is true, show a deterministic frame.
   In `still()`, wait for pending setup before drawing the final frame, but
   only if the same visit is still current.
4. In `leave()`, abort the load, dispose the layer, and clear the visit's
   references. Re-entry must work even when the previous load never finished.

## Verify the result

Check the initial, active, and final frames in the served deck. Confirm that
the labels fit and the SVG or HTML tells the same story with WebGL unavailable
and in forced colors. Check reduced motion and a static capture. Leave during
a slow fragment fetch and again after it renders; the fetch should abort and
the mounted canvas should be removed. Return and confirm only one canvas is
created.

The starter's [factory burst slide](starter/deck/feature-shaders.js), its
[GLSL fragment](engine/assets/shaders/factory-burst.frag), and its
[browser lifecycle test](engine/shaders.browser.test.mjs) show this pattern.
The [F* model](starter/deck/FeatureShaders.fst) proves tile placement,
uniform packing and decoding, state thresholds, and queue invariants under
its stated assumptions. It does not prove GPU floating-point behavior or
pixel output. When changing modeled logic, update and recheck the model
alongside the JavaScript and GLSL. From the repository root:

```bash
FSTAR_EXE=/path/to/fstar.exe node --test skills/cracktro/starter/deck/feature-shaders.fstar.test.mjs
```

Without F*, the proof check is skipped; the source drift check still runs.
