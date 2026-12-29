### Choose what your host waits for {#embed-and-rpc}

#### Summary

The illustrative “Submit” issue needs one headless invocation. With no engine.driver, gh-aw pipes the prompt to Pi’s CLI and collects JSONL events. Two alternative drivers give a harness more control: embed Pi in process for direct TypeScript calls, or drive a subprocess with JSONL commands. For an accepted run the SDK awaits completion, including retries. RPC can acknowledge a prompt before the run finishes. The gh-aw RPC driver skips the wait if the prompt was handled without a run or Pi has already settled. None of these signals proves that GitHub posted a comment.

#### Keywords

gh-aw, engine.driver, CLI, --print, --mode json, SDK, pi_agent_core_driver.cjs, RPC, pi_rpc_driver.cjs, JSONL, subprocess, createAgentSession, MCP, SessionManager, agent_end, agent_settled, handled, waitForIdle

#### Captions

- Which host asks Pi why matching “Submit” failed?
- Our example uses the ordinary gh-aw command. Plain print gives final text. JSON mode gives us events as Pi reads the two labels.
- What if I need direct access to that session?
- Choose the SDK driver instead. It embeds Pi, subscribes to events and awaits the prompt. For an accepted run, that includes automatic retries.
- Can I control Pi from a separate process?
- Yes. The RPC driver sends JSONL commands to a headless child. A “started” response means Pi accepted the prompt, not that it finished.
- So should I always wait for another event?
- No. A handled prompt starts no run. If Pi already settled, skip the wait too. Otherwise the driver waits for idle before stopping the child.
- Would that tell us the reply reached GitHub?
- No. Changing the host doesn’t grant permission to post. We still need the result from the separate job that checks the request.

#### Steps

- Compare the default CLI with the in-process SDK alternative. The highlighted span covers the accepted run through any automatic retries. The driver then disposes the session.
- Compare the RPC subprocess. Two short spans mark alternative acknowledgements. For started work that has not settled, the dashed span continues to idle. A handled prompt starts no run, so its span stops early.

#### Reading

[
  {"type":"text","text":"One illustrative issue, three alternatives, not three stages. Read the login and signup labels, explain why “Submit” alone was ambiguous and propose a reply without editing files. The spans compare what the host waits for, not measured durations."},
  {"type":"table","caption":"Choose one way for gh-aw to run Pi","columns":["Host","When to choose it","What the host waits for"],"rows":[["CLI · no engine.driver (this example)","One invocation with an event log. gh-aw pipes user.txt to pi --print --mode json (abridged) and adds system instructions separately.","Pi emits a session header and JSONL events, then exits. Plain pi --print alone gives final assistant text instead. The gh-aw log also includes stderr."],["SDK · engine.driver: pi_agent_core_driver.cjs","Direct TypeScript access to Pi’s full coding-agent session inside the driver process.","Create the session, subscribe, bind extensions and await session.prompt(prompt). An accepted run includes automatic retries. Check for failure and dispose in finally."],["RPC · engine.driver: pi_rpc_driver.cjs","Control a headless subprocess through a language-independent JSONL protocol.","The driver registers onEvent before start, calls getState, then sends the prompt. It calls waitForIdle only if the disposition is not handled and it has not seen agent_settled. It checks for failure, unsubscribes and stops the child."]]},
  {"type":"text","text":"A successful RPC prompt response can mean accepted, queued or handled. In the started example Pi may still be reading the labels. A handled prompt starts no run. agent_end ends one low-level run; retries or queued work may follow. agent_settled means Pi will not continue automatically. Listen before prompting so a fast completion cannot slip by."},
  {"type":"text","text":"Standalone Pi’s software development kit (SDK) runs in Node.js or Bun. createAgentSession uses persistent sessions by default. SessionManager.inMemory() avoids session files. The standalone SDK does not automatically load the CLI’s MCP, codemode or tool-search extensions. The gh-aw SDK driver supplies all three factories, binds extensions and uses in-memory storage when neither durable nor ordinary session storage is enabled."},
  {"type":"text","text":"For a standalone remote procedure call (RPC) client, send one JSON object per line on stdin and continuously read stdout. Honor backpressure. Match responses by unique command ID, not order; session events generally lack that ID. Reply to extension dialogs with their request ID. Timed dialogs can resolve automatically. Notifications need no reply."},
  {"type":"text","text":"The gh-aw CLI and RPC launches explicitly load managed extensions too. Native MCP connects only to the managed gateway here. A process boundary alone is not a security guarantee. No host choice grants GitHub writes, proves success or publishes the proposed reply. Check the separate safe-output job."}
]

#### Visualization

slide-type: diagram
techniques: swimlane, timeline
composition: single
animation: staged-transition
devices: direct-labels, reference-line

#### Bibliography

- ref: gh-aw-source
  role: implementation
  claim: engine.driver selects the full coding-agent SDK driver or a headless subprocess through Pi’s RPC client.
  locator: lines 44-45
  note: docs/src/content/docs/reference/engines/pi.md
- ref: gh-aw-source
  role: implementation
  claim: The ordinary Pi arguments start with --print --mode json and select --no-session for ephemeral use.
  locator: lines 413-434
  note: pkg/workflow/pi_engine.go
- ref: gh-aw-source
  role: implementation
  claim: A configured driver replaces the CLI launch. Otherwise gh-aw pipes user.txt to Pi, appends system instructions, loads managed extensions including MCP and merges stderr into the log.
  locator: lines 577-630
  note: pkg/workflow/pi_engine.go
- ref: gh-aw-source
  role: implementation
  claim: The SDK driver supplies the MCP, codemode and tool-search factories and selects in-memory storage when session storage is disabled and no durable session applies.
  locator: lines 60-79
  note: actions/setup/js/pi_agent_core_driver.cjs
- ref: gh-aw-source
  role: implementation
  claim: The driver creates a session, subscribes, binds extensions, awaits the prompt, checks for terminal failure and disposes in finally.
  locator: lines 95-123
  note: actions/setup/js/pi_agent_core_driver.cjs
- ref: gh-aw-source
  role: implementation
  claim: The RPC driver loads managed extensions, listens before startup, checks state, prompts, waits only if not handled and not already settled, checks for failure, unsubscribes and stops the client.
  locator: lines 87-120
  note: actions/setup/js/pi_rpc_driver.cjs
- ref: gh-aw-source
  role: implementation
  claim: Native MCP connects only to the compiler-managed gateway in this workflow.
  locator: lines 25-27
  note: docs/src/content/docs/reference/engines/pi.md
- ref: gh-aw-source
  role: implementation
  claim: Separate permission-controlled jobs execute permitted safe-output requests.
  locator: lines 8-12
  note: docs/src/content/docs/reference/safe-outputs.md
- ref: pi-source
  role: implementation
  claim: Plain --print gives final text, --mode json gives JSONL events, and RPC uses a bidirectional command stream.
  locator: lines 43-53
  note: packages/coding-agent/docs/cli.md
- ref: pi-source
  role: implementation
  claim: Pi’s JSON mode writes a session header followed by events, then exits.
  locator: lines 3-19
  note: packages/coding-agent/docs/json.md
- ref: pi-source
  role: implementation
  claim: For an accepted SDK run, prompt resolves after the run finishes, including automatic retries.
  locator: lines 62-64
  note: packages/coding-agent/docs/sdk.md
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
  claim: RPC is language independent and uses stdin commands and stdout responses and events; responses repeat optional IDs, session events generally lack command IDs, and JSONL streams require careful framing and backpressure handling.
  locator: lines 3-56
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

verified: 3fe4971658c616aee3d0871aee8b1abb39a0646b 2026-12-29
bibliography: f82f15395026
docs: demos/pi/references/gh-aw.json
docs: demos/pi/references/pi.json

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: af2cfcba704e
review: 8d30055f-5aa6-4624-9548-ab35961c3508
rubric: 3
ranked: 2026-12-29
why: The split RPC lane and empty space after handled make the conditional wait visible against the full SDK span. The solid purple CLI band still draws attention away from that payoff.
fix: Swimlane highlight: shift emphasis from CLI to the gap between started and idle on the final beat. Title: RPC can acknowledge a prompt before Pi finishes.
