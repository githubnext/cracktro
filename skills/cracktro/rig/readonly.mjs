import { CopilotClient } from "@microsoft/copilot-sdk";
import { basename } from "node:path";
import { keywordToolName, listKeywords, readGuide, toolName } from "./rig/guides.mjs";

// Override Rig's approveAll only in this launcher process.
const createSession = CopilotClient.prototype.createSession;
if (typeof createSession !== "function") throw new Error("Unsupported Copilot SDK session API");
const probe = basename(process.argv[2] ?? "") === "ready.ts";

const handlers = new Map([[toolName, readGuide], [keywordToolName, listKeywords]]);

CopilotClient.prototype.createSession = function (options) {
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
    inference: { ...options.inference, reasoningEffort: probe ? "low" : "high" },
    tools,
    permissions: { onRequest: () => ({ kind: "denied-by-rules" }) },
  });
};
