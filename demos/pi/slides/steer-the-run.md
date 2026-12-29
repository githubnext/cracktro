### Count calls, not log lines {#steer-the-run}

#### Summary

Pi reports a read of labels.yml both as a tool execution and as a result for the model. In gh-aw’s Unified Agent Session (UAS), the same toolCallId within one agent and conversation ties those observations to one call. Change the read to an error and the completion changes, not the count. The unified agentic session is an audit record, not resumable Pi history. The read can’t prove a reply reached GitHub.

#### Keywords

headless Pi, gh-aw, Unified Agent Session, UAS, toolCallId, toolResult, isError, JSONL, audit, safe outputs

#### Captions

- Pi finished reading the labels. Now I see a toolResult. Did it read the file twice?
- Check the call ID. Within this agent and conversation, r1 identifies the same read. The result goes back to the model.
- What does gh-aw keep in the Unified Agent Session, or UAS?
- One start and one completion. Try making the read fail. Pi sets isError to true, so the completion says success is false.
- Could I use that record to pick up where Pi left off?
- No. It’s an audit trail, not Pi’s conversation history. And to check whether the reply went out, look for the comment handler’s result.

#### Steps

- Include the toolResult message. All three observations carry r1, so gh-aw keeps one completion.
- Simulate a failed read. Pi’s isError becomes true and UAS data.success becomes false. Back restores the successful read.

#### Reading

[
  {"type":"text","text":"How many times did Pi read labels.yml? This illustrative trace selects records from one agent and conversation. No agent runs. Pi’s JSON mode writes events one per line. The agent artifact keeps pi-streaming.jsonl as native evidence and agent-session.jsonl as gh-aw’s normalized Unified Agent Session (UAS) events."},
  {"type":"table","caption":"Match the read by toolCallId within this agent and conversation","columns":["Pi observation","toolCallId","UAS interpretation"],"rows":[["tool_execution_start","r1","tool.execution_start: args becomes data.input, including the path labels.yml."],["tool_execution_end","r1","tool.execution_complete: result becomes data.output. Both labels say Submit in the successful example."],["Message with role toolResult","r1","The same result goes back to the model. No second completion or second read."]]},
  {"type":"text","text":"Include toolResult to go from two selected records to three. The count stays at one read call. Simulate read error to change isError from false to true: data.success changes from true to false. The example assumes ordered records and no other error signals. Back reverses the steps."},
  {"type":"text","text":"The conclusion job combines agent events with other workflow evidence, including safe outputs. Find the unified agentic session in usage/aw_session.jsonl or, where supported, the separate uas.jsonl artifact. Use gh aw audit to inspect the run. This isn’t a checkpoint for resuming Pi. A read or a safe_output.request does not prove a post: check the comment handler’s safe_output.execution status and staged flag."}
]

#### Visualization

slide-type: diagram
techniques: custom:live-simulation, custom:event-ledger
composition: juxtaposed
animation: custom:live-simulation
devices: predict-reveal, direct-labels, highlight

#### Bibliography

- ref: pi-source
  role: implementation
  claim: Pi emits tool_execution_start with the call ID, tool name and arguments.
  locator: lines 551-559
  note: packages/agent/src/agent-loop.ts
- ref: pi-source
  role: implementation
  claim: tool_execution_end and the toolResult message share the finalized call ID and error flag.
  locator: lines 922-945
  note: packages/agent/src/agent-loop.ts
- ref: pi-source
  role: implementation
  claim: JSON print mode serializes each subscribed event to stdout on its own line.
  locator: lines 85-89
  note: packages/coding-agent/src/modes/print-mode.ts
- ref: gh-aw-source
  role: implementation
  claim: The adapter reconciles starts and result messages by ID rather than emitting duplicate completions.
  locator: lines 288-331
  note: actions/setup/js/pi_session.cjs
- ref: gh-aw-source
  role: implementation
  claim: Execution arguments supply input, the end result supplies output and explicit isError true sets success false. The example excludes other error signals.
  locator: lines 539-562
  note: actions/setup/js/pi_session.cjs
- ref: gh-aw-source
  role: implementation
  claim: Scope toolCallId correlation by agent and conversation and check the tool identity and arguments.
  locator: line 195
  note: docs/src/content/docs/specs/unified-agent-session-specification.md
- ref: gh-aw-source
  role: implementation
  claim: Pi streaming execution starts and ends map to distinct canonical lifecycle events, retaining IDs.
  locator: lines 2280-2296
  note: docs/src/content/docs/specs/unified-agent-session-specification.md
- ref: gh-aw-source
  role: implementation
  claim: Safe-output requests are not execution results. The session records the handler outcome with status and staged.
  locator: lines 1142-1143
  note: docs/src/content/docs/specs/unified-agent-session-specification.md
- ref: gh-aw-source
  role: implementation
  claim: The agent artifact contains native pi-streaming.jsonl and normalized agent-session.jsonl. Conclusion publishes the essential event projection.
  locator: lines 59-63
  note: docs/src/content/docs/reference/engines/pi.md
- ref: gh-aw-source
  role: implementation
  claim: The conclusion job provides aw_session.jsonl in the usage ZIP for audit and, where supported, a separate uas.jsonl.
  locator: lines 362-364
  note: docs/src/content/docs/reference/artifacts.md

#### Evidence

verified: d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb 2026-12-29
docs: references/pi.json
docs: references/gh-aw.json

#### Rank

total: 59.1
scores: thesis 1, arc 3, focus 2, encoding 1, evidence 3, voice 1, memorability 1
fingerprint: b9852ba8f5cf
review: 51d9f381-4e83-4faf-b432-ed9e729274c0
rubric: 3
ranked: 2026-12-29
why: The intervention choices answer the control question, but equal shortcut cards bury timing in prose. A dashed Alt+Enter border barely signals waiting; captions repeat the cards.
fix: Timeline: deliver Enter after tools, hold Alt+Enter to task end, return queued text on Escape. Title: Choose when your intervention takes effect.
