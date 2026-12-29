### Models and MCP follow different paths {#providers-and-mcp}

#### Summary

In this gh-aw example, Pi reads labels.yml locally. To explain the two “Submit” matches, it asks the model through the Agent Workflow Firewall (AWF) inference proxy using copilot/auto. To propose a reply, it calls add_comment through the compiler-managed Model Context Protocol (MCP) gateway. Native MCP can’t connect to arbitrary servers in this sandbox. Provider and GitHub credentials stay outside. Standalone Pi can register model providers and MCP servers separately. Neither a model answer nor a recorded request proves a comment was posted.

#### Keywords

headless Pi, gh-aw, copilot/auto, AWF inference proxy, MCP gateway, add_comment, local read, provider credentials, sandbox, safe outputs

#### Captions

- Did Pi need the MCP gateway to find both Submit labels?
- No. The read tool opened labels.yml locally. To explain the match, Pi sends a model request through the Agent Workflow Firewall’s inference proxy.
- Does choosing copilot/auto also tell Pi where to send the reply?
- No. That selects inference. To propose a reply, Pi calls add_comment through the MCP gateway that gh-aw configures.
- Could Pi connect to another server and post the comment itself?
- Not through native MCP here. Only the managed gateway is available. Provider and GitHub credentials stay outside Pi’s sandbox. A separate job checks the proposal.

#### Steps

- Follow copilot/auto across the sandbox boundary to the AWF inference proxy. The local read stays put.
- Follow add_comment to the managed MCP gateway. Both routes are visible. Back retraces each request without moving the credentials.

#### Reading

[
  {"type":"text","text":"Which requests cross Pi’s sandbox boundary? In this illustrative gh-aw workflow, the provider and GitHub credentials remain outside. The issue asks why an edit was ambiguous, not for a patch."},
  {"type":"table","caption":"One local read and two different outbound requests","columns":["Operation","Where it goes","What it does"],"rows":[["read(\"labels.yml\")","Local file inside Pi’s sandbox","The login and signup fields both say Submit. The read itself needs no MCP server."],["copilot/auto","Agent Workflow Firewall (AWF) inference proxy","Pi asks why the edit failed. The model can explain why the value alone is ambiguous and suggest a tool call."],["add_comment","Compiler-managed Model Context Protocol (MCP) gateway","Pi proposes “Both labels say Submit.” The safe-output tool records a request. A separate job checks whether to post it. No post or patch is shown."]]},
  {"type":"text","text":"Standalone Pi can use models.json for a supported model API or pi.registerProvider() for custom authentication or discovery. An extension can separately call pi.registerMcpServer() for the session. In this gh-aw sandbox, native MCP connects only to the managed gateway. Direct exposure declares a tool to the model; it does not authorize a direct server connection."}
]

#### Visualization

slide-type: diagram
techniques: flow-diagram
composition: single
animation: staged-transition
devices: direct-labels, predict-reveal, reference-line

#### Bibliography

- ref: pi-source
  role: implementation
  claim: Pi’s default read operations access the local filesystem.
  locator: lines 71-80
  note: packages/coding-agent/src/core/tools/read.ts
- ref: pi-source
  role: implementation
  claim: Standalone Pi supports models.json for compatible APIs and pi.registerProvider() for integrations such as custom authentication or discovery.
  locator: lines 3-21
  note: packages/coding-agent/docs/custom-provider.md
- ref: pi-source
  role: implementation
  claim: A Pi extension can register an MCP server for the current session.
  locator: lines 287-291
  note: packages/coding-agent/docs/mcp.md
- ref: pi-source
  role: implementation
  claim: Direct exposure makes a server tool available to the model like a built-in tool.
  locator: lines 218-227
  note: packages/coding-agent/docs/mcp.md
- ref: gh-aw-source
  role: implementation
  claim: AWF stands for Agent Workflow Firewall and is the default agent sandbox.
  locator: lines 11-36
  note: docs/src/content/docs/reference/sandbox.md
- ref: gh-aw-source
  role: implementation
  claim: copilot/auto delegates model selection to the gateway. The AWF inference proxy enforces configured turn and credit limits.
  locator: lines 17-37
  note: docs/src/content/docs/reference/engines/pi.md
- ref: gh-aw-source
  role: implementation
  claim: Native MCP connects only to the compiler-managed gateway. Provider and GitHub credentials stay outside the sandbox. Safe-output instructions use native MCP by default.
  locator: lines 25-27
  note: docs/src/content/docs/reference/engines/pi.md
- ref: gh-aw-source
  role: implementation
  claim: The MCP exposure setting does not add servers or credentials.
  locator: lines 159-162
  note: docs/src/content/docs/reference/engines/pi.md
- ref: gh-aw-source
  role: implementation
  claim: The add-comment safe output supports a triggering issue target and uses add_comment in the structured request.
  locator: lines 190-216
  note: .github/aw/safe-outputs-content.md
- ref: gh-aw-source
  role: implementation
  claim: A safe-output call acknowledges recording, not execution success.
  locator: line 35
  note: .github/aw/safe-outputs.md
- ref: gh-aw-source
  role: implementation
  claim: Separate permission-controlled jobs execute permitted requests.
  locator: lines 8-12
  note: docs/src/content/docs/reference/safe-outputs.md

#### Evidence

verified: d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb 2026-12-29
docs: references/pi.json
docs: references/gh-aw.json

#### Rank

total: 59.1
scores: thesis 3, arc 2, focus 1, encoding 1, evidence 2, voice 2, memorability 1
fingerprint: bfda30694d07
review: 51d9f381-4e83-4faf-b432-ed9e729274c0
rubric: 3
ranked: 2026-12-29
why: Two prose cards and four exposure labels bury the service paths and place both hooks after call, blurring pre-execution interception.
fix: Parallel paths: connect distinct services and bracket MCP execution with tool_call and tool_result. Title: Providers reach models; MCP exposes tools.
