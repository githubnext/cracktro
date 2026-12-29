### Count calls, not log lines {#steer-the-run}

#### Summary

Pi reports a read of labels.yml both as a tool execution and as a result for the model. In gh-aw’s Unified Agent Session (UAS), the same toolCallId within one agent and conversation ties those observations to one call. A hypothetical error changes the outcome, not the count, and supplies no labels. The proposed reply uses the original successful read, not a retry: both labels say “Submit”. The unified agentic session is an audit record, not resumable Pi history. The read can’t prove a reply reached GitHub.

#### Keywords

headless Pi, gh-aw, Unified Agent Session, UAS, toolCallId, toolResult, isError, JSONL, audit, safe outputs

#### Captions

- Pi finished reading the labels. Now I see a toolResult. Did it read the file twice?
- Check the call ID. Within this agent and conversation, r1 identifies the same read. The result goes back to the model.
- What does gh-aw keep in the Unified Agent Session, or UAS?
- One start and one completion. What if the read fails? Pi sets isError to true, so the completion says success is false. Pi gets no labels.
- Then how can we propose a reply about both labels?
- That error was a what-if. Go back to the original successful read, not a retry. Both labels say “Submit”.
- Could I use that record to pick up where Pi left off?
- No. It’s an audit trail, not Pi’s conversation history. And to check whether the reply went out, look for the comment handler’s result.

#### Steps

- What if Pi also sends toolResult with the same toolCallId? Does the UAS count another read?
- What if the read fails? Could Pi still tell whether both labels say “Submit”?

#### Reading

[
  {"type":"text","text":"How many times did Pi read labels.yml? This illustrative trace selects records from one agent and conversation. No agent runs. Pi’s JSON mode writes events one per line. The agent artifact keeps pi-streaming.jsonl as native evidence and agent-session.jsonl as gh-aw’s normalized Unified Agent Session (UAS) events."},
  {"type":"table","caption":"Match the read by toolCallId within this agent and conversation","columns":["Pi observation","toolCallId","UAS interpretation"],"rows":[["tool_execution_start","r1","tool.execution_start: args becomes data.input, including the path labels.yml."],["tool_execution_end","r1","tool.execution_complete: result becomes data.output. Both labels say Submit in the successful example."],["Message with role toolResult","r1","The same result goes back to the model. No second completion or second read."]]},
  {"type":"text","text":"Include toolResult to go from two selected records to three. The count stays at one read call. What if the read fails? Select “Simulate read error” to change isError from false to true and UAS data.success from true to false. That hypothetical failure supplies no labels. The example assumes ordered records and no other error signals. Back reverses the steps."},
  {"type":"text","text":"For the proposed reply, return to the original successful read, not a retry. Both login and signup say “Submit”, so the value alone cannot identify the login field."},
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

verified: 3fe4971658c616aee3d0871aee8b1abb39a0646b 2026-12-29
bibliography: edf765effc73
docs: demos/pi/references/gh-aw.json
docs: demos/pi/references/pi.json

#### Rank

total: 66.7
scores: thesis 3, arc 2, focus 1, encoding 1, evidence 3, voice 3, memorability 1
fingerprint: 1e12ea79219d
review: 8d30055f-5aa6-4624-9548-ab35961c3508
rubric: 3
ranked: 2026-12-29
why: The repeated r1 makes the count checkable, but the ledger uses static row and status swaps. The failed read stays selected while the bold footer announces success, splitting attention between scenarios.
fix: Use a progressive reveal: draw three event paths converging on one r1 call, flip its outcome without adding a call, then restore the original success. Title: Three Pi records describe one read.
