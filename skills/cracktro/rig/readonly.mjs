import { CopilotClient } from "@microsoft/copilot-sdk";
import { basename } from "node:path";
import { keywordToolName, listKeywords, readGuide, toolName } from "./rig/guides.mjs";

// Override Rig's approveAll only in this launcher process.
const createSession = CopilotClient.prototype.createSession;
if (typeof createSession !== "function") throw new Error("Unsupported Copilot SDK session API");
const program = basename(process.argv[2] ?? "");
const probe = program === "ready.ts";
const stage = program.replace(/\.ts$/, "");
const reasoningEffort = probe ? "low" : "high";
const started = performance.now();
const sessions = new Map();
if (["pitches", "synthesis", "paper", "branding", "draft", "design", "challenge", "review", "repair", "story"].includes(stage)) {
  process.once("exit", exitCode => {
    console.error(`Rig stage: ${JSON.stringify({ stage, elapsedMs: Math.round(performance.now() - started),
      exitCode, targetEffort: reasoningEffort, sessionAttempts: Object.fromEntries(sessions) })}`);
  });
}

const handlers = new Map([[toolName, readGuide], [keywordToolName, listKeywords]]);

CopilotClient.prototype.createSession = function (options) {
  const model = typeof options.model === "string" && /^[\w./-]{1,100}$/.test(options.model) ? options.model : "unknown";
  sessions.set(model, (sessions.get(model) ?? 0) + 1);
  const definitions = [];
  for (const [name, handler] of handlers) {
    const tool = options.tools?.definitions?.find(item => item.name === name && item.handler === handler);
    if (!probe && tool) definitions.push({ ...tool, handler(input) {
      const text = handler(input);
      console.error(`Rig guide: ${name === keywordToolName ? "keywords" : input.topic ?? "grep"}`);
      return text;
    } });
  }
  const tools = definitions.length
    ? { definitions, availableTools: definitions.map(tool => `custom:${tool.name}`), excludedTools: ["builtin:*", "mcp:*"] }
    : { availableTools: [], excludedTools: ["builtin:*", "mcp:*", "custom:*"] };
  return createSession.call(this, {
    ...options,
    inference: { ...options.inference, reasoningEffort },
    tools,
    permissions: { onRequest: () => ({ kind: "denied-by-rules" }) },
  });
};
