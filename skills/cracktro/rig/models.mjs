import { writeFileSync } from "node:fs";
import { levels, roles } from "../story/model-routing.mjs";

const tasks = ["Layout scout", "Story pitcher", "Story architect", "Slide producer", "Metaphor scout",
  "Theme designer", "Editor", "Evidence researcher"];

export function modelKey(role) {
  return `CRACKTRO_RIG_${role.toUpperCase().replaceAll(" ", "_")}`;
}

export function modelEnvironment(models, pins = {}) {
  const lines = [];
  for (const role of tasks) {
    const [hint] = roles[role];
    const effort = hint.split("/")[1];
    const { models: preferred, fallback = [] } = levels[hint];
    const key = modelKey(role);
    const supported = id => models.some(model => model.id === id && model.policy?.state !== "disabled" &&
      model.capabilities?.supports?.reasoningEffort !== false && model.supportedReasoningEfforts?.includes(effort));
    const available = preferred.filter(supported);
    let selected = [...available, ...fallback.filter(supported)];
    if (pins[key] !== undefined) {
      selected = pins[key].split(",");
      if (!selected.every(supported)) throw new Error(`Unavailable or incompatible ${key} override (${effort})`);
    }
    if (!selected.length) {
      lines.push(`# BLOCKED: no compatible ${hint} model for ${role} (${key})`);
      continue;
    }
    if (role === "Editor" && pins[key] === undefined) selected = available.length ? available : selected.slice(0, 1);
    if (role !== "Story pitcher") selected = [...new Set(selected)].slice(0,
      role === "Slide producer" || role === "Editor" ? 2 : 1);
    if (!selected.every(id => /^[a-zA-Z0-9._/-]+$/.test(id))) throw new Error(`Invalid model ID for ${role}`);
    lines.push(`# ${role}: ${hint}`, `export ${key}=${selected.join(",")}`);
  }
  if (!lines.some(line => line.startsWith("export "))) throw new Error("No compatible Rig models advertised");
  return lines.join("\n") + "\n";
}

if (import.meta.main) {
  if (process.env.GH_AW_COPILOT_SDK_MULTI_PROVIDER_JSON) {
    throw new Error("Rig provider configuration overrides role models; use the host's pinned routing");
  }
  const { CopilotClient, RuntimeConnection } = await import("@microsoft/copilot-sdk");
  const { copilotTcpConnection } = await import("rig");
  const uri = process.env.COPILOT_SDK_URI;
  const runtime = uri ? copilotTcpConnection(uri, process.env.COPILOT_CONNECTION_TOKEN)
    : RuntimeConnection.forSpawnedStdio();
  const client = new CopilotClient({ mode: "coding-agent", runtime });
  try {
    await client.start();
    const env = modelEnvironment(await client.listModels(), process.env);
    writeFileSync(new URL("../env.sh", import.meta.url), env, { mode: 0o600, flag: "wx" });
    process.stdout.write(env);
  } finally {
    const errors = await client.stop();
    if (errors.length) throw new AggregateError(errors, "Model discovery shutdown failed");
  }
}
