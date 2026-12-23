import { writeFileSync } from "node:fs";
import { isMain } from "../is-main.mjs";
import { operations } from "../engine/shader-graph.js";
import { presets } from "../engine/shader-presets.js";

export function renderCatalog() {
  const type = n => n === 1 ? "float" : `vec${n}`;
  const recipes = Object.entries(presets).map(([name, { params }]) => {
    const fields = Object.entries(params).map(([key, [value, min, max]]) =>
      `\`${key}: ${JSON.stringify(value)}\` (${min}–${max})`);
    return `| \`${name}\` | ${fields.join(", ")} |`;
  });
  const sockets = Object.entries(operations).map(([name, [inputs, output]]) =>
    `| \`${name}(${inputs.map(type).join(", ")})\` | ${type(output)} |`);
  return `---
keywords: shader catalog, operations, presets, GLSL, shader graph
---

# Shader catalog

Generated from the engine registries with \`node shaders/catalog.mjs\` in the skill directory.
See [recipes and units](../shaders.md#recipes). Ranges are inclusive per component.
Hex colors are RGB; the listed dark defaults adapt to light bands unless overridden.

| Preset | Defaults (range) |
| --- | --- |
${recipes.join("\n")}

## Operations

Use [ordered inputs](../shaders.md#compose-a-field). No implicit conversions.

| Operation | Result |
| --- | --- |
${sockets.join("\n")}
`;
}

if (isMain(import.meta.url)) writeFileSync(new URL("./catalog.md", import.meta.url), renderCatalog());
