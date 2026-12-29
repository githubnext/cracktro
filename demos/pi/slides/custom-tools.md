### A valid request can match twice {#custom-tools}

#### Summary

Pi validates a custom tool’s arguments against JSON Schema, not TypeBox refinements. The tool must check its own constraints in execute. In this illustrative lookup, “Submit” is a valid string but matches both labels. Adding the login field makes the match unique.

#### Keywords

custom tools, registerTool, TypeBox, JSON Schema, refinements, execute, lookup_label, Submit, isError, cancellation, structuredContent, outputSchema, file mutation queue

#### Captions

- Could our extension register a tool to find one label without editing the file?
- Yes. Imagine using pi.registerTool to define lookup_label. It requires text and accepts an optional field. Omit text and Pi rejects the request before execute runs.
- What if I send just “Submit”? That’s a string.
- It passes the schema, but both labels match. Our tool checks for a unique match in execute and returns isError true when it finds two.
- What if I also name the login field?
- Only login matches both arguments. The tool can return that field without changing anything.
- Could we rely on a TypeBox refinement instead?
- No. Pi validates JSON Schema but doesn’t run Type.Refine. Check those constraints in execute.

#### Steps

- What if the request contains only the text Submit? Is a valid request enough to pick one field?
- What if the request names the login field as well as the text Submit?

#### Reading

[
  {"type":"text","text":"An extension can register a custom tool with pi.registerTool. Give it a name, a human-readable label, a description for the model, TypeBox parameters and an execute callback. Pi validates JSON Schema but does not run Type.Refine. Check refinements in execute."},
  {"type":"text","text":"In this what-if simulation, the imaginary lookup_label tool requires a text string and accepts an optional field string. Both login and signup say Submit. The tool requires a unique match. No agent runs and no file is read or changed."},
  {"type":"table","caption":"Who rejects the request?","columns":["Arguments sent","Pi checks the schema","The tool checks for one match in execute"],"rows":[["Neither argument, or only field: login","Missing required text","Not called"],["Only text: Submit","Valid","Both labels match. The tool returns isError: true."],["text: Submit and field: login","Valid","Only login matches. The tool returns the login field."]]},
  {"type":"text","text":"Toggle Send text and Send field independently to change the request. Next adds text and then the field. Back restores the preceding example."},
  {"type":"text","text":"The execute callback receives toolCallId, params, signal, onUpdate and ctx. Honor cancellation and use onUpdate for progress. Return content and details, or signal an error by throwing or returning isError: true. For structured data, declare outputSchema and return matching structuredContent; the model still receives content. Tools that mutate files should queue the entire read-modify-write window on the resolved target path."}
]

#### Visualization

slide-type: diagram
techniques: custom:live-simulation, custom:contract-flow
composition: juxtaposed
animation: custom:live-simulation
devices: predict-reveal, direct-labels, highlight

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

verified: 3fe4971658c616aee3d0871aee8b1abb39a0646b 2026-12-29
bibliography: bfce85d6ade4
docs: demos/pi/references/pi.json

#### Rank

total: 77.3
scores: thesis 3, arc 3, focus 2, encoding 1, evidence 3, voice 3, memorability 1
fingerprint: 4c1b8b3fe09e
review: 8d30055f-5aa6-4624-9548-ab35961c3508
rubric: 3
ranked: 2026-12-29
why: The example separates schema validity from uniqueness, but static swaps of text in two generic panels leave only the unique result on screen, erasing the double match.
fix: Predict-reveal: send Submit through a schema gate, draw branches to both labels, then retract the signup branch when login arrives. Title: Pi checks the string; your tool checks uniqueness.
