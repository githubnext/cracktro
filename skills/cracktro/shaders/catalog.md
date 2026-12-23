---
keywords: shader catalog, operations, presets, GLSL, shader graph
---

# Shader catalog

Generated from the engine registries with `node shaders/catalog.mjs` in the skill directory.
See [recipes and units](../shaders.md#recipes). Ranges are inclusive per component.
Hex colors are RGB; the listed dark defaults adapt to light bands unless overridden.

| Preset | Defaults (range) |
| --- | --- |
| `flow` | `color: "#54efd2"` (0–1), `background: "#0b2136"` (0–1), `density: 8` (1–32), `speed: 0.6` (0–2), `direction: [1,0]` (-1–1), `intensity: 0.55` (0–1) |
| `heatmap` | `color: "#54efd2"` (0–1), `background: "#0b2136"` (0–1), `center: [0.5,0.5]` (0–1), `density: 8` (1–32), `radius: 0.65` (0.1–1.5) |
| `pulse` | `color: "#54efd2"` (0–1), `background: "#0b2136"` (0–1), `center: [0.5,0.5]` (0–1), `speed: 0.6` (0–2), `density: 8` (1–32) |
| `surface` | `color: "#54efd2"` (0–1), `background: "#0b2136"` (0–1), `density: 8` (1–32), `elevation: 0.12` (0–0.5), `center: [0.5,0.5]` (0–1) |
| `reveal` | `color: "#54efd2"` (0–1), `threshold: 0.5` (0–1) |

## Operations

Use [ordered inputs](../shaders.md#compose-a-field). No implicit conversions.

| Operation | Result |
| --- | --- |
| `uv()` | vec2 |
| `distance(vec2, vec2)` | float |
| `dot(vec2, vec2)` | float |
| `add(float, float)` | float |
| `multiply(float, float)` | float |
| `sin(float)` | float |
| `abs(float)` | float |
| `smoothstep(float, float, float)` | float |
| `gradient(float, vec3, vec3)` | vec3 |
| `opacity(vec3, float)` | vec4 |
| `contours(float, float)` | float |
| `stripes(vec2, vec2, float, float, float)` | float |
