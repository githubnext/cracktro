import { writeFileSync } from "node:fs";
import { CracktroSim } from "../sim.mjs";

export function renderCatalog() {
  const sections = Object.entries(CracktroSim.statistics.catalog).map(([id, entry]) => {
    const { purpose, inputs, outputs, next, limits, assumptions, limitations, deterministic, replay, example } = entry;
    const { model } = CracktroSim[id](example);
    return `## ${id}

${purpose}

\`CracktroSim.${id}(config)\` · \`--with ${model.slice(0, -3)}\` · [worker](../engine/${model})

- Inputs: ${inputs.join(", ")}
- Outputs: ${outputs.join(", ")}
- Compose with: ${next.map(name => `[${name}](#${name.toLowerCase()})`).join(", ") || "—"}
- Limits: ${Object.entries(limits).map(([key, value]) => `${key}: ${value}`).join(", ")}
- Seed deterministic: ${deterministic} · replay: ${replay}
- Assumptions: ${assumptions.join("; ")}
- Limitations: ${limitations.join("; ")}

\`\`\`json
${JSON.stringify(example, null, 2)}
\`\`\``;
  });
  return `---
keywords: statistical workers, monteCarlo, inference, bayes, regression, causal, population
---

# Statistical worker catalog

Generated from \`CracktroSim.statistics.catalog\`. Regenerate from the skill directory
with \`node sim/catalog.mjs\`. Each JSON block is a runnable \`config\`; see the
[composition guide](../simulator-statistics.md#statistics-lab) and [review lab](review/index.html).

Run \`node "$SKILL_DIR/scaffold.mjs" --dir talk --with statistics\` for all six
workers or select individual modules below. Load only \`sim.js\` after \`runtime.js\`.
Pass the factory result and a seed to \`CracktroSim.attach\` in a slide module.

Use \`CracktroSim.statistics.dataFrom(state, target)\` to pass observations.
For fixed regression holdouts, spread \`statistics.splitFrom(state, validationCount, testCount, seed)\`
into the fit configuration. For power, pass \`statistics.powerFrom(pilotState, experimentName, size)\`
to \`CracktroSim.inference\`. These helpers accept completed snapshots' \`state\`, not live workers.

${sections.join("\n\n")}
`;
}

if (import.meta.main) writeFileSync(new URL("catalog.md", import.meta.url), renderCatalog());
