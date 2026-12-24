import { CopilotClient } from "@microsoft/copilot-sdk";
import { basename } from "node:path";
import { readGuide, toolName } from "./rig/guides.mjs";

// Override Rig's approveAll only in this launcher process.
const createSession = CopilotClient.prototype.createSession;
if (typeof createSession !== "function") throw new Error("Unsupported Copilot SDK session API");
const probe = basename(process.argv[2] ?? "") === "ready.ts";

function loggedGuide(input) {
  const text = readGuide(input);
  console.error(`Rig guide: ${input.topic ?? "grep"}`);
  return text;
}

CopilotClient.prototype.createSession = function (options) {
  const reader = options.tools?.definitions?.find(tool => tool.name === toolName && tool.handler === readGuide);
  const tools = !probe && reader
    ? { definitions: [{ ...reader, handler: loggedGuide }], availableTools: [`custom:${toolName}`], excludedTools: ["builtin:*", "mcp:*"] }
    : { availableTools: [], excludedTools: ["builtin:*", "mcp:*", "custom:*"] };
  return createSession.call(this, {
    ...options,
    inference: { ...options.inference, reasoningEffort: probe ? "low" : "high" },
    tools,
    permissions: { onRequest: () => ({ kind: "denied-by-rules" }) },
  });
};
