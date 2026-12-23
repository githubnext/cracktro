# Author a slide shader

For decorative shimmer or vertex displacement during holds, use the
[ambient frame adapter](ambient.md#apply-one-sample). Keep `u_time` on the
score and gate procedural ambient offsets with `u_strength`.

Use a fragment shader only for pixel-level effects (flow, glow, texture) that
help read a state change. Simulation, controls, labels and outcomes stay in
HTML/SVG, and the slide must tell the same story with WebGL off, without
colour, and as a still frame. Pad text inside rounded panels so clipping the
effect never clips labels.

## Files and uniforms

- Fragment source is GLSL ES 1.00 in a reviewed deck file, e.g.
  `shaders/backdrop.frag`: `precision mediump float;` (check support before
  requiring `highp`), output to `gl_FragColor`. Never build shader source or
  paths from participant input.
- In `deck/<slide-id>.js`, import `../shaders.js` on entry (the scaffold copies
  it when referenced or with `--with shaders`), then
  `loadShaderLayer(host, "./shaders/backdrop.frag", { signal })`. The URL is
  relative to the **deck page**, not the slide module; serve over HTTP(S),
  same-origin, no redirects.
- Host: positioned, sized independently of the canvas. The canvas sits behind
  readable content, is pointer-transparent and hidden from assistive tech;
  also hide it in forced colors.
- `layer.draw(seconds, uniforms)` sets `u_time` (seconds) and `u_resolution`
  (drawing-buffer pixels, long edge capped at 1024). Normalize
  `gl_FragCoord.xy` by `u_resolution`; flip Y to align with a top-left SVG.
- Custom uniforms: floats or 2–4-float vectors. Pass theme colours and bounded
  values; keep per-pixel work small; redraw static scenes only when inputs
  change.

## Entry, exit, and capture

1. `enter()`: clean up any prior visit, capture `CracktroDeck.now()`, start
   loading with a fresh `AbortController`. Check the signal after the module
   import and after `loadShaderLayer`; dispose a layer that arrives after the
   visit was cancelled.
2. Keep the fallback mounted throughout. The loader returns `null` without
   WebGL and rejects on fetch/compile failure. Ignore cancelled loads; on
   unexpected failure dispose any acquired layer and report the error.
3. Animate from the [slide clock](mechanics-lifecycle.md#transitions-and-slide-lifecycle)
   (ms → s), not an independent loop. With `CracktroDeck.reducedMotion()`,
   show a deterministic frame. `still()` waits for pending setup before the
   final frame, only if the same visit is still current.
4. `leave()`: abort the load, dispose the layer, clear the visit's references.
   Re-entry must work even if the previous load never finished.

## Verify the result

- In the served deck, check initial, active and final frames; labels fit; same
  story with WebGL unavailable and in forced colors; reduced motion; static
  capture.
- Leave during a slow fragment fetch and after render: the fetch aborts and the
  canvas is removed. Return: exactly one canvas.

Reference: the starter's [factory burst slide](starter/deck/feature-shaders.js),
[GLSL fragment](engine/assets/shaders/factory-burst.frag) and
[browser lifecycle test](engine/shaders.browser.test.mjs). The
[F* model](starter/deck/FeatureShaders.fst) proves tile placement, uniform
packing/decoding, state thresholds and queue invariants (not GPU
floating-point or pixels). When changing modeled logic, update and recheck it
with the JavaScript and GLSL:

```bash
FSTAR_EXE=/path/to/fstar.exe node --test skills/cracktro/starter/deck/feature-shaders.fstar.test.mjs
```

Without F*, the proof check is skipped; the source drift check still runs.
