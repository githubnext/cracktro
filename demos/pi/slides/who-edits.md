### Who actually touches the file? {#who-edits}

#### Summary

The model streams text and may request a tool. Pi executes that request through a tool implementation, so the model does not edit the file directly. The default tools include read, bash, edit and write, and the set is configurable; the sequence shown is illustrative, not guaranteed.

#### Keywords

tool request, tool execution, model stream, tool implementation, Pi harness, default tools, read, bash, edit, write, who edits

#### Captions

- Who actually touches the file: the model?
- No. The model streams text and may request a tool. Pi executes that request through a tool implementation. Schematic sequence, not a recorded run.

#### Reading

[
  {"type":"text","text":"Schematic diagram with two directional lanes. The first lane runs from the model to Pi: the model streams text, or it requests a tool. The second lane runs from Pi to the named tool implementation: Pi receives the request and executes that tool. The model does not execute the tool itself; it only requests it."},
  {"type":"text","text":"A small row lists the default tools: read, bash, edit and write. The list is not exhaustive, and the tool selection is configurable. This is a schematic sequence, not a recorded run."}
]

#### Visualization

slide-type: diagram
techniques: custom:two-lane-request
composition: sequential
animation: none
devices: direct-labels

#### Bibliography

- ref: pi-source
  role: implementation
  claim: The agent loop streams the model's response, collects its tool requests and executes them through Pi's tool implementations.
  locator: lines 250-286
  note: packages/agent/src/agent-loop.ts in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: The CLI documents Pi's default built-in tools, including read, bash, edit and write, and a configurable tool selection.
  locator: lines 123-153
  note: packages/coding-agent/docs/cli.md in the pinned source snapshot.

#### Evidence

verified: d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb 2026-12-29
docs: references/pi.json
