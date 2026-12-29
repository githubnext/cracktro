### The conversation changed first. {#what-changed}

#### Summary

A rejected edit leaves the file unchanged, but its tool result still enters the conversation before the next model request. The example is hypothetical: one possible retry changes only the login line, and success is not guaranteed.

#### Keywords

conversation state, tool result, next model request, no new user prompt, unique text match, retry not guaranteed, hypothetical example

#### Captions

- What did the rejected edit change?
- The file stayed unchanged; the rejected result joined the conversation. A possible retry is hypothetical: a unique text match does not prove intent.

#### Reading

[
  {"type":"text","text":"Two-record diagram. Left record: File, unchanged. Both lines still read Submit: login and signup. No arrow points to this record."},
  {"type":"text","text":"Right record: Conversation, hypothetical example. A rejection card reads Edit rejected: two matches. A violet arrow runs down from it to the line Next model request: no new user prompt."},
  {"type":"text","text":"Lower dashed branch, One possible retry, marked Hypothetical example and Retry not guaranteed. Its file record changes only the login line to Sign in; signup still reads Submit. Its conversation record shows a unique login-only edit, login Submit to Sign in."},
  {"type":"text","text":"The violet arrow ends at the next model request. It never points to the file."}
]

#### Visualization

slide-type: diagram
techniques: custom:two-records, custom:return-arrow-trace
composition: juxtaposed
animation: none
devices: direct-labels

#### Bibliography

- ref: pi-source
  role: implementation
  claim: Pi appends each tool result to the context, then streams another assistant response in the same run unless the tool batch sets terminate.
  locator: lines 250-315
  note: packages/agent/src/agent-loop.ts in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: The edit tool's oldText must match uniquely in the original file, and edits in one call must not overlap.
  locator: lines 22-25
  note: packages/coding-agent/src/core/tools/edit.ts in the pinned source snapshot.

#### Evidence

verified: d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb 2026-12-29
docs: references/pi.json

#### Rank

total: 79
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 2, memorability 1
fingerprint: e94e5b271e1d
review: 51d9f381-4e83-4faf-b432-ed9e729274c0
rubric: 3
ranked: 2026-12-29
why: Four equal cards bury the short violet return arrow. The hypothetical retry is qualified and the caption adds that uniqueness cannot prove intent.
fix: Return-arrow trace: loop the rejection beside frozen Submit lines, then branch to a dashed optional login-only diff. Title: A rejected edit changes the conversation, not the file.
