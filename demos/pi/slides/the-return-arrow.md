### The tool result returns to the model {#the-return-arrow}

#### Summary

Pi returns a tool result to the conversation and requests another model response, without a new user prompt. The model may answer in text or request another tool; no retry or success is promised. The violet return path ends at the next model request, not at the file. The example is hypothetical.

#### Keywords

tool result, next model request, agent loop, no new user prompt, return path, hypothetical example

#### Captions

- What does Pi do with the rejected result?
- Pi adds the result to the conversation and requests another model response, with no new user prompt. The model may reply in text or request another tool; no retry is promised.

#### Reading

[
  {"type":"text","text":"Two-record diagram. Left record: File, unchanged. Both lines still read Submit, and no arrow points to this record."},
  {"type":"text","text":"Right record: Conversation, hypothetical example. A tool-result card reads: Edit rejected: two matches (example). A violet arrow runs down from that card to a card labelled Next model request. The card says there is no new user prompt, and the model may reply in text or request another tool."},
  {"type":"text","text":"The violet arrow ends at the next model request. It does not point back to the file."}
]

#### Visualization

slide-type: diagram
techniques: custom:return-arrow-trace
composition: juxtaposed
animation: none
devices: direct-labels

#### Bibliography

- ref: pi-source
  role: implementation
  claim: Tool results are added to the context, and the agent loop then streams another assistant response unless a tool batch sets terminate.
  locator: lines 250-315
  note: packages/agent/src/agent-loop.ts in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: If tool results or queued messages require another model request, Pi starts another turn; otherwise the run ends.
  locator: lines 9-23
  note: packages/coding-agent/docs/how-pi-works.md in the pinned source snapshot.

#### Evidence

verified: d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb 2026-12-29
docs: references/pi.json

#### Rank

total: 78.8
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 2, voice 3, memorability 1
fingerprint: 473474a5e567
review: 51d9f381-4e83-4faf-b432-ed9e729274c0
rubric: 3
ranked: 2026-12-29
why: Narration adds that no retry is promised. The violet arrow bypasses the file but nested cards explain rather than trace the loop, omitting the terminating-batch exception.
fix: Path tracing: loop the result into the request around fixed Submit lines with a termination exit. Title: A rejected edit can feed the next model request.
