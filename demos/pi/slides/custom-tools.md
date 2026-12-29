### A custom tool is a contract {#custom-tools}

#### Summary

An extension registers a named tool with a human-readable label, model-facing description and TypeBox parameter schema. Pi validates arguments as JSON Schema, but TypeBox refinements do not run; check those constraints in execute. The execute callback receives toolCallId, params, signal, onUpdate and ctx. Honor cancellation and return content and details; signal errors by throwing or returning isError: true. For structured data, declare outputSchema and return matching structuredContent. File mutations should queue the entire read-modify-write window on the resolved target path.

#### Keywords

custom tools, registerTool, TypeBox, JSON Schema, refinements, execute, cancellation, structuredContent, outputSchema, file mutation queue

#### Captions

- How does a harness builder add a tool?
- Call pi.registerTool with a name, label, description, TypeBox parameters and an execute callback. The code shown is schematic, not a run.
- What happens before the callback?
- Pi validates arguments as JSON Schema, but Type.Refine refinements do not run. Check those constraints in execute.
- What must execution handle and return?
- Honor the abort signal; onUpdate can send progress. Return content and details, or signal failure by throwing or returning isError true.
- How do structured results and file writes fit?
- Declare outputSchema and return matching structuredContent for data. For file mutations, queue the entire read-modify-write window on the resolved target path.

#### Reading

[
  {"type":"text","text":"A schematic registration defines a tool name, label, description, TypeBox parameters and execute callback with toolCallId, params, signal, onUpdate and ctx. It is not runnable code."},
  {"type":"text","text":"The diagram flows from model tool request to JSON Schema validation, execute, and result. Type.Refine refinements do not run during validation, so execute must check them. Honor signal cancellation; onUpdate can send progress."},
  {"type":"text","text":"Results contain content and details. Throw or return isError true to signal failure. For data, declare outputSchema and return matching structuredContent; the model still receives content. Queue the entire file read-modify-write window on the resolved target path."}
]

#### Visualization

slide-type: diagram
techniques: custom:contract-flow
composition: sequential
animation: none
devices: direct-labels

#### Bibliography

- ref: pi-source
  role: implementation
  claim: Tool definitions have a name, human-readable label, model-facing description and TypeBox parameters.
  locator: lines 623-635
  note: packages/coding-agent/src/core/extensions/types.ts in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: The execute callback receives toolCallId, params, signal, onUpdate and ctx.
  locator: lines 704-711
  note: packages/coding-agent/src/core/extensions/types.ts in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Pi validates tool arguments as JSON Schema; Type.Refine refinements are not run and must be checked in execute.
  locator: lines 172-176
  note: packages/coding-agent/docs/extensions.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Custom tools that mutate files should queue the entire read-modify-write window on the resolved target path.
  locator: lines 2221-2227
  note: packages/coding-agent/docs/extensions.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: pi.registerTool registers a definition with a name, label, description and parameters.
  locator: lines 2262-2270
  note: packages/coding-agent/docs/extensions.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Execute checks cancellation and can send progress through onUpdate; partial and final results require content and details. Errors can be thrown or returned with isError true.
  locator: lines 2280-2316
  note: packages/coding-agent/docs/extensions.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Declare outputSchema and return matching structuredContent for data; the model still receives content.
  locator: line 2332
  note: packages/coding-agent/docs/extensions.md in the pinned source snapshot.

#### Evidence

verified: d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb 2026-12-29
docs: references/pi.json

#### Rank

total: 60.6
scores: thesis 2, arc 2, focus 1, encoding 2, evidence 3, voice 1, memorability 1
fingerprint: f57cd6929c15
review: 51d9f381-4e83-4faf-b432-ed9e729274c0
rubric: 3
ranked: 2026-12-29
why: The schematic label is honest but my_tool, four stacked boxes and two footnotes compete. Captions mostly repeat them.
fix: Annotated walkthrough: follow a hypothetical argument through schema validation and a rejecting execute guard. Title: Pi checks the schema; your tool checks refinements.
