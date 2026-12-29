### Choose the boundary you own {#embed-and-rpc}

#### Summary

The SDK embeds Pi in a Node.js or Bun process: createAgentSession returns a session, subscribe before prompting for streamed events, await session.prompt, and dispose the session. Sessions persist by default; SessionManager.inMemory avoids session files. Unlike the CLI, SDK sessions do not automatically load the built-in MCP, codemode and tool-search extensions. RPC instead uses a language-independent subprocess and JSONL commands on stdin and responses, events and extension UI requests on stdout. Correlate responses by unique command ID, not order; session events generally lack a command ID. A successful prompt response means accepted, queued or handled, not completed. A handled prompt starts no run; otherwise agent_end ends one low-level run while agent_settled indicates no automatic continuation. Dialog UI requests expect a matching client response, whereas notifications do not; dialogs with a timeout can resolve automatically. Neither integration is an isolation or execution guarantee.

#### Keywords

SDK, RPC, embedding, createAgentSession, subscribe, prompt, dispose, SessionManager, in-memory, JSONL, subprocess, agent_end, agent_settled, extension UI

#### Captions

- Where should a harness connect to Pi?
- Use the SDK for a direct in-process TypeScript session, or RPC for a language-independent subprocess exchanging JSONL.
- What does the SDK host own?
- Create the session, subscribe before prompting, await the prompt and dispose. Sessions persist by default; SessionManager.inMemory avoids session files.
- Do those sessions include the CLI's built-in integrations?
- No. SDK sessions do not auto-load the MCP, codemode and tool-search extensions; add and configure them if needed.
- How does an RPC client follow a run?
- Send commands on stdin and read stdout continuously. Match responses by ID; a successful prompt response is not completion.
- What distinguishes the run events?
- agent_end ends one low-level run; agent_settled means Pi will not continue automatically. A handled prompt starts no run, so do not wait for settlement.
- What if an extension asks the user a question?
- Respond to dialog requests using their ID; notifications need no response. Timed dialogs can resolve automatically. Neither integration promises isolation or successful execution.

#### Reading

[
  {"type":"text","text":"Two integration paths. SDK in process: host creates a Pi session, subscribes to events, awaits a prompt and disposes. Sessions persist by default; SessionManager.inMemory avoids session files. The CLI's built-in MCP, codemode and tool-search extensions are not automatically loaded by SDK sessions."},
  {"type":"text","text":"RPC subprocess: the client sends JSONL commands on stdin and reads responses, session events and extension UI requests on stdout. Match command responses by ID; events generally lack a command ID. Dialog requests expect a response with their own ID; timed dialogs can resolve automatically, and notifications need no response. Read stdout continuously and honor stream backpressure."},
  {"type":"text","text":"RPC prompt success means accepted, queued or handled, not completion. agent_end ends one low-level run; agent_settled means no automatic continuation. A handled prompt starts no run, so do not wait for settlement. Neither integration promises isolation or successful execution."}
]

#### Visualization

slide-type: diagram
techniques: custom:parallel-paths
composition: juxtaposed
animation: none
devices: direct-labels

#### Bibliography

- ref: pi-source
  role: implementation
  claim: The SDK embeds Pi in Node.js or Bun; createAgentSession, await session.prompt and dispose manage a session, and prompt resolves when the run finishes.
  locator: lines 3-20
  note: packages/coding-agent/docs/sdk.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Sessions persist by default; SessionManager.inMemory avoids session files.
  locator: lines 36-49
  note: packages/coding-agent/docs/sdk.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Subscribe before prompting for streaming; agent_end ends one low-level run, while agent_settled indicates Pi will not continue automatically.
  locator: lines 72-94
  note: packages/coding-agent/docs/sdk.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: The CLI loads codemode, tool_search and MCP as built-in extensions; SDK sessions do not, and require explicit extension setup.
  locator: lines 114-116
  note: packages/coding-agent/docs/sdk.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: RPC uses stdin commands and stdout responses and events; responses repeat optional IDs, session events generally lack command IDs, and JSONL streams require careful framing and backpressure handling.
  locator: lines 22-56
  note: packages/coding-agent/docs/rpc.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Prompt success means accepted, queued or handled; a handled prompt starts no run. agent_end can precede further work, while agent_settled marks the end of automatic continuation.
  locator: lines 58-71
  note: packages/coding-agent/docs/rpc.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: RPC extension UI dialogs require a matching response; fire-and-forget methods do not.
  locator: lines 3-10
  note: packages/coding-agent/docs/rpc-extension-ui.md in the pinned source snapshot.

#### Evidence

verified: d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb 2026-12-29
docs: references/pi.json

#### Rank

total: 60.6
scores: thesis 2, arc 2, focus 1, encoding 1, evidence 3, voice 3, memorability 1
fingerprint: add202f54e0b
review: 51d9f381-4e83-4faf-b432-ed9e729274c0
rubric: 3
ranked: 2026-12-29
why: Twin cards duplicate SDK sequences and bury the handled-prompt exception. Neither process ownership nor event timing is drawn.
fix: Swimlanes: contrast an in-process await with JSONL crossing a process boundary, branching handled prompts away from settlement. Title: Await SDK completion; track RPC beyond acknowledgment.
