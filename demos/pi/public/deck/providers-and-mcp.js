window.CracktroDeck.slide({
  id: "providers-and-mcp",
  scope: true,
  css: `
    .pi-providers-mcp { gap: 22px; }
    .pi-providers-mcp .paths { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; }
    .pi-providers-mcp .path { padding: 22px 26px; border: 2px solid var(--pi-rule); border-radius: 10px; background: var(--surface); }
    .pi-providers-mcp .path h3 { margin: 0 0 15px; font: 700 33px/1.15 var(--sans); }
    .pi-providers-mcp .path p { margin: 10px 0; font: 400 26px/1.25 var(--sans); }
    .pi-providers-mcp .path strong { color: var(--pi-return); }
    .pi-providers-mcp .path code { font: 600 23px/1.25 var(--mono); }
    .pi-providers-mcp .path .path-label { color: var(--pi-secondary); font: 700 20px/1.2 var(--sans); letter-spacing: .03em; }
    .pi-providers-mcp .exposure { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 20px; margin-top: 15px; }
    .pi-providers-mcp .exposure div { font: 400 22px/1.25 var(--sans); }
    .pi-providers-mcp .lifecycle { padding: 17px 24px; border-left: 6px solid var(--pi-return); background: var(--surface); font: 400 25px/1.3 var(--sans); }
    .pi-providers-mcp .lifecycle strong { color: var(--pi-return); }
    .pi-providers-mcp .foot { color: var(--pi-secondary); font: 400 22px/1.25 var(--sans); }
  `,
  build: ({ h }) => ({
    group: "extensibility",
    notes: "What: Model providers connect Pi to model services; MCP servers provide tools through stdio or streamable HTTP.\nWhy: A supported model API usually needs models.json; advanced authentication, discovery or streaming can need a provider extension. MCP exposure controls how tools reach the model, not isolation.\nWhen: Choose a model integration for inference; add an MCP server for tools. MCP calls still pass through tool_call and tool_result hooks; legacy SSE is unsupported.",
    el: h("section", { class: "slide pi-slide pi-providers-mcp" },
      h("h2", {}, "Models and MCP follow different paths"),
      h("div", { class: "paths", role: "group", "aria-label": "Model provider and MCP tool server comparison" },
        h("div", { class: "path" },
          h("div", { class: "path-label" }, "MODEL SERVICE"),
          h("h3", {}, "Choose the model path"),
          h("p", {}, h("strong", {}, "Supported API"), " → configure models in ", h("code", {}, "models.json"), "."),
          h("p", {}, h("strong", {}, "Advanced integration"), " → extension calls ", h("code", {}, "pi.registerProvider()"), " for custom auth, discovery or streaming."),
          h("p", {}, "Provider → model selection → model service")),
        h("div", { class: "path" },
          h("div", { class: "path-label" }, "TOOL SERVER"),
          h("h3", {}, "Choose tool exposure"),
          h("p", {}, "Model Context Protocol (MCP): stdio or streamable HTTP."),
          h("div", { class: "exposure" },
            h("div", {}, h("strong", {}, "codemode · default"), h("br"), "Callable in scripts; not declared."),
            h("div", {}, h("strong", {}, "deferred"), h("br"), "Search loads a match."),
            h("div", {}, h("strong", {}, "direct"), h("br"), "Normally declared; also in codemode."),
            h("div", {}, h("strong", {}, "hidden"), h("br"), "Registered, unreachable.")))),
      h("div", { class: "lifecycle" },
        h("strong", {}, "MCP lifecycle: "), "configure or ", h("code", {}, "pi.registerMcpServer()"), " → connect → expose tools → call → ",
        h("strong", {}, "tool_call / tool_result hooks")),
      h("p", { class: "foot" }, "Extension registration is session-scoped. MCP is not an isolation boundary; legacy SSE transport is unsupported.")),
  }),
});
