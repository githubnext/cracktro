### Pi: The edit that didn't happen {#how-pi-works}

#### Summary

Pi is a coding-agent harness around a model, not the model: the model proposes tool calls, while Pi builds requests, runs the tools and keeps the session.

#### Keywords

Pi, coding agent, agent harness, model, tool calls, context, session

#### Captions

- When an AI edits my code, is the model itself doing the work?
- Not quite. Pi is a coding-agent harness around a model, not the model. The model proposes; Pi builds requests, runs tools and keeps the session. Next, a hypothetical edit that fails.

#### Reading

[
  {"type":"text","text":"Title slide with one takeaway: Pi is a coding-agent harness around a model, not the model. Two white records sit side by side. The Model record proposes and returns text or a tool call. The Pi harness record executes, building requests and running tools. A violet return arrow points back toward the model: the tool result returns to the model's next request. The closing question asks what happens when an edit fails; no outcome is shown."},
  {"type":"text","text":"Sources: Pi README.md lines 13-21 describe Pi as a minimal, extensible agent harness. packages/agent/src/agent-loop.ts lines 250-315 show the assistant response, tool execution and tool results added to context. The Pi source snapshot is d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb, accessed 2026-12-29."}
]

#### Visualization

slide-type: title
techniques: custom:harness-records
composition: juxtaposed
animation: none
devices: direct-labels

#### Bibliography

- ref: pi-source
  role: implementation
  claim: Pi is described as a minimal, extensible agent harness that skips sub-agents and plan mode among its defaults.
  locator: lines 13-21
  note: README.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: The agent loop sends a model request, executes the tool calls in the response and adds their results to context for the next turn.
  locator: lines 250-315
  note: packages/agent/src/agent-loop.ts in the pinned source snapshot.

#### Evidence

verified: d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb 2026-12-29
docs: references/pi.json

#### Rank

total: 63.6
scores: thesis 2, arc 3, focus 2, encoding 1, evidence 2, voice 2, memorability 1
fingerprint: d5000565df9e
review: 51d9f381-4e83-4faf-b432-ed9e729274c0
rubric: 3
ranked: 2026-12-29
why: Proposes and Executes distinguish the owners, but two competing cards and a detached violet arrow never show the promised failed edit. Only narration calls it hypothetical.
fix: Direct labels: connect a hypothetical rejected edit to a closed result loop. Title: The model requests an edit; Pi runs the tool.
