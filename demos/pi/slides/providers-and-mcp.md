### Models and MCP follow different paths {#providers-and-mcp}

#### Summary

Model providers connect Pi to model services; MCP servers expose tools, not models. For a service using a supported model API, prefer models.json. A provider extension can register via pi.registerProvider() for custom authentication, model discovery or streaming. MCP connects over stdio or streamable HTTP, not legacy SSE. Its default codemode exposure makes server tools callable from scripts without declaring them to the model; deferred uses tool_search, direct normally declares tools and also permits codemode, and hidden makes them unreachable. An extension can register an MCP server for the current session with pi.registerMcpServer(). MCP tool calls pass through the tool_call and tool_result hooks, including permission gates. MCP itself is not an isolation guarantee.

#### Keywords

model provider, models.json, registerProvider, MCP, Model Context Protocol, registerMcpServer, stdio, streamable HTTP, codemode, deferred, direct, hidden, tool hooks

#### Captions

- Are a model provider and an MCP server the same integration?
- No. A provider connects Pi to a model service; an MCP server supplies tools over stdio or streamable HTTP.
- Which model integration should I choose?
- Prefer models.json for a supported API. An extension using pi.registerProvider can handle custom authentication, discovery or streaming.
- How do server tools reach the model?
- By default codemode scripts can call them without declaring them. Deferred uses tool search; direct normally declares them; hidden leaves them unreachable.
- Can an extension add a server, and do permission hooks still apply?
- Yes. pi.registerMcpServer adds one for the session, and calls pass through tool_call and tool_result. MCP does not itself provide isolation; legacy SSE is unsupported.

#### Reading

[
  {"type":"text","text":"Two separate paths: the model service path uses models.json for supported APIs or an extension calling pi.registerProvider for advanced authentication, discovery or streaming. The provider connects model selection to the model service."},
  {"type":"text","text":"The tool server path connects to a Model Context Protocol server over stdio or streamable HTTP. Default codemode exposure allows scripts to call tools without declaring them to the model. Deferred exposure uses tool_search to load a match; direct normally declares tools and also permits codemode; hidden leaves tools registered but unreachable."},
  {"type":"text","text":"MCP lifecycle: configure a server or register one for the current session with pi.registerMcpServer, connect, expose tools, then call them through Pi's tool_call and tool_result hooks. MCP is not an isolation guarantee; legacy SSE transport is unsupported."}
]

#### Visualization

slide-type: diagram
techniques: custom:parallel-paths
composition: juxtaposed
animation: none
devices: direct-labels

#### Bibliography

- ref: pi-source
  role: implementation
  claim: Use models.json for models behind a supported API; providers support dynamic discovery, login flows and custom streaming. Registration from an extension factory makes providers available to startup model selection.
  locator: lines 3-28
  note: packages/coding-agent/docs/custom-provider.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: For a compatible endpoint, prefer models.json when no executable extension behavior is needed; use an extension for runtime discovery or custom authentication.
  locator: lines 51-80
  note: packages/coding-agent/docs/custom-provider.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: MCP servers connect over stdio or streamable HTTP.
  locator: lines 1-3
  note: packages/coding-agent/docs/mcp.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Legacy SSE transport is not supported.
  locator: lines 64-66
  note: packages/coding-agent/docs/mcp.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Codemode is the default exposure; deferred, direct and hidden control whether and how tools reach the model.
  locator: lines 218-227
  note: packages/coding-agent/docs/mcp.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Direct tools with unsupported parameter names fall back to codemode.
  locator: lines 233
  note: packages/coding-agent/docs/mcp.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: MCP calls pass through Pi's tool pipeline and extension tool_call and tool_result handlers; extensions can register servers for the current session.
  locator: lines 279-291
  note: packages/coding-agent/docs/mcp.md in the pinned source snapshot.

#### Evidence

verified: d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb 2026-12-29
docs: references/pi.json

#### Rank

total: 59.1
scores: thesis 3, arc 2, focus 1, encoding 1, evidence 2, voice 2, memorability 1
fingerprint: bfda30694d07
review: 51d9f381-4e83-4faf-b432-ed9e729274c0
rubric: 3
ranked: 2026-12-29
why: Two prose cards and four exposure labels bury the service paths and place both hooks after call, blurring pre-execution interception.
fix: Parallel paths: connect distinct services and bracket MCP execution with tool_call and tool_result. Title: Providers reach models; MCP exposes tools.
