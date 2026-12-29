### Pi prepares the model request {#before-the-call}

#### Summary

Before the model call, Pi assembles the active conversation, system prompt, discovered context files, model settings and tool definitions into one request. The packet holds the context Pi discovers, not the whole repository, and extensions can transform context. Before a run, Pi also processes input hooks, expands explicit /skill:name commands and prompt templates, and validates the model and auth; ordinary requests do not expand a skill.

#### Keywords

request assembly, context packet, system prompt, active branch, tool definitions, model settings, before the call, Pi source

#### Captions

- What did Pi send the model before the call?
- One request: the active conversation, system prompt, discovered context files, tool definitions and model settings. Not the whole repository. Schematic illustration, not a recorded run.

#### Reading

[
  {"type":"text","text":"Schematic pipeline, read left to right: a user request enters a context packet that Pi prepares, and the packet goes to the model, the destination. This illustrates the packet's contents, not a recorded run."},
  {"type":"table","caption":"Request to model, in order","columns":["Step","Stage","Contents"],"rows":[[1,"User request","The request the user submits enters Pi."],[2,"Pi context packet","Active conversation; system instructions; relevant project context; model settings; tool definitions."],[3,"Model","Destination: receives the assembled packet."]]},
  {"type":"text","text":"The packet holds only the context Pi discovers for this request. This does not mean the whole repository is sent."}
]

#### Visualization

slide-type: diagram
techniques: custom:request-packet-pipeline
composition: sequential
animation: none
devices: direct-labels

#### Bibliography

- ref: pi-source
  role: implementation
  claim: Pi builds a model request from the active branch, system prompt, discovered context files, available tools, skill descriptions and model settings; extensions can add instructions or transform context.
  locator: lines 9-23
  note: packages/coding-agent/docs/how-pi-works.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Before a run, prompt() runs input handlers, expands skill commands and prompt templates, and validates the model and API key when not streaming.
  locator: lines 2257-2341
  note: packages/coding-agent/src/core/agent-session.ts in the pinned source snapshot.

#### Evidence

verified: d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb 2026-12-29
docs: references/pi.json

#### Rank

total: 57.6
scores: thesis 2, arc 3, focus 1, encoding 1, evidence 3, voice 1, memorability 0
fingerprint: 4739b5ffaced
review: 51d9f381-4e83-4faf-b432-ed9e729274c0
rubric: 3
ranked: 2026-12-29
why: Rewinding to the request sets up execution, but three numbered prose boxes bury the repository exclusion among inputs and put the extension hook at the destination. Captions recite the inventory.
fix: Containment: converge selected context into a request envelope through the extension hook. Title: Pi sends selected context, not the whole repository.
