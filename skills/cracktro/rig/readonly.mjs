import { CopilotClient } from "@microsoft/copilot-sdk";
import { basename } from "node:path";

// Override Rig 0.1.12's approveAll only in this launcher process.
const createSession = CopilotClient.prototype.createSession;
if (typeof createSession !== "function") throw new Error("Unsupported Copilot SDK session API");
const reasoningEffort = basename(process.argv[2] ?? "") === "ready.ts" ? "low" : "high";

CopilotClient.prototype.createSession = function (options) {
  return createSession.call(this, {
    ...options,
    inference: { ...options.inference, reasoningEffort },
    tools: { availableTools: [], excludedTools: ["builtin:*", "mcp:*", "custom:*"] },
    permissions: { onRequest: () => ({ kind: "denied-by-rules" }) },
  });
};
