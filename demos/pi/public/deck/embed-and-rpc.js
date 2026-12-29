window.CracktroDeck.slide({
  id: "embed-and-rpc",
  scope: true,
  css: `
    .pi-embed-rpc { gap: 20px; }
    .pi-embed-rpc .routes { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; }
    .pi-embed-rpc .route { padding: 22px 26px; border: 2px solid var(--pi-rule); border-radius: 10px; background: var(--surface); }
    .pi-embed-rpc .label { color: var(--pi-secondary); font: 700 20px/1.2 var(--sans); letter-spacing: .03em; }
    .pi-embed-rpc h3 { margin: 8px 0 16px; font: 700 34px/1.15 var(--sans); }
    .pi-embed-rpc .flow { color: var(--pi-return); font: 700 27px/1.3 var(--sans); }
    .pi-embed-rpc .route p { margin: 15px 0 0; font: 400 25px/1.3 var(--sans); }
    .pi-embed-rpc code { font: 600 22px/1.3 var(--mono); }
    .pi-embed-rpc .lifecycle { padding: 18px 24px; border-left: 6px solid var(--pi-return); background: var(--surface); font: 400 25px/1.35 var(--sans); }
    .pi-embed-rpc .lifecycle strong { color: var(--pi-return); }
    .pi-embed-rpc .foot { color: var(--pi-secondary); font: 400 21px/1.25 var(--sans); }
  `,
  build: ({ h }) => ({
    group: "extensibility",
    notes: "What: Embed Pi in-process with its SDK or communicate with a Pi subprocess using RPC JSONL records.\nWhy: SDK sessions persist by default, while RPC clients must correlate command responses and handle events and extension UI dialogs. Neither interface guarantees isolation or successful execution.\nWhen: Use the SDK for direct TypeScript integration; use RPC for a language-independent subprocess. Subscribe before prompting; a handled RPC prompt starts no run, so do not wait for agent_settled.",
    el: h("section", { class: "slide pi-slide pi-embed-rpc" },
      h("h2", {}, "Choose the boundary you own"),
      h("div", { class: "routes", role: "group", "aria-label": "In-process SDK and subprocess RPC data flows" },
        h("div", { class: "route" },
          h("div", { class: "label" }, "SDK · IN PROCESS"),
          h("h3", {}, "Host ↔ Pi session"),
          h("div", { class: "flow" }, "Create → subscribe → prompt → dispose"),
          h("p", {}, h("code", {}, "createAgentSession()"), " → ", h("code", {}, "session.subscribe()"), " → ", h("code", {}, "await session.prompt()"), " → ", h("code", {}, "session.dispose()")),
          h("p", {}, "Persistent by default; use ", h("code", {}, "SessionManager.inMemory()"), " for no session files."),
          h("p", {}, "Built-in MCP, codemode and tool-search extensions are not auto-loaded.")),
        h("div", { class: "route" },
          h("div", { class: "label" }, "RPC · SUBPROCESS"),
          h("h3", {}, "Client ↔ Pi process"),
          h("div", { class: "flow" }, "stdin commands → Pi → stdout records"),
          h("p", {}, "JSONL: correlate command responses by ID; session events generally have no command ID."),
          h("p", {}, "Extension UI dialogs expect a matching client response; notifications do not."),
          h("p", {}, "Read stdout continuously and honor stream backpressure."))),
      h("div", { class: "lifecycle" },
        h("strong", {}, "RPC lifecycle: "), "prompt response = accepted, queued or handled ≠ run complete. ",
        h("code", {}, "agent_end"), " ends one run; ", h("code", {}, "agent_settled"), " means no automatic continuation."),
      h("p", { class: "foot" }, "A handled prompt starts no run: do not wait for agent_settled. Neither path promises isolation or successful execution.")),
  }),
});
