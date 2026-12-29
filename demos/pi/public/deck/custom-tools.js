window.CracktroDeck.slide({
  id: "custom-tools",
  scope: true,
  css: `
    .pi-custom-tools { gap: 24px; }
    .pi-custom-tools .tool-layout { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; }
    .pi-custom-tools .tool-code { padding: 26px 30px; border: 2px solid var(--pi-rule); border-radius: 12px; background: var(--surface); }
    .pi-custom-tools .tool-code pre { margin: 14px 0 0; white-space: pre-wrap; font: 500 25px/1.35 var(--mono); }
    .pi-custom-tools .tool-flow { display: grid; gap: 10px; align-content: start; }
    .pi-custom-tools .tool-stage { padding: 12px 20px; border: 2px solid var(--pi-rule); border-radius: 8px; background: var(--surface); }
    .pi-custom-tools .tool-stage strong { display: block; font: 700 28px/1.2 var(--sans); }
    .pi-custom-tools .tool-stage span { display: block; margin-top: 3px; font: 400 23px/1.2 var(--sans); color: var(--pi-secondary); }
    .pi-custom-tools .tool-arrow { color: var(--pi-return); font: 700 24px/1 var(--sans); text-align: center; }
    .pi-custom-tools .tool-foot { color: var(--pi-secondary); font: 400 26px/1.25 var(--sans); }
  `,
  build: ({ h }) => {
    const stage = (title, detail) => h("div", { class: "tool-stage" },
      h("strong", {}, title), h("span", {}, detail));
    const arrow = () => h("div", { class: "tool-arrow", "aria-hidden": "true" }, "↓");
    return {
      group: "extensibility",
      notes: "What: Register a custom tool with a TypeBox parameter schema and an execute callback.\nWhy: JSON Schema validation does not run TypeBox refinements; execution must check those constraints and honor cancellation.\nWhen: After extension lifecycle, when implementing a tool for the model to request.",
      el: h("section", { class: "slide pi-slide pi-custom-tools" },
        h("h2", {}, "A custom tool is a contract"),
        h("div", { class: "tool-layout" },
          h("div", { class: "tool-code" },
            h("span", { class: "pi-label" }, "Registration · schematic, not runnable"),
            h("pre", {}, `pi.registerTool({
  name: "my_tool",
  label: "My Tool",
  description: "What this tool does",
  parameters: Type.Object({ … }),
  async execute(
    toolCallId, params, signal, onUpdate, ctx
  ) {
    // Check constraints and cancellation.
    return { content: […], details: … };
  }
});`)),
          h("div", { class: "tool-flow", "aria-label": "Request to result flow" },
            stage("1 · Request", "Model calls the named tool with arguments."), arrow(),
            stage("2 · Validate", "Pi validates JSON Schema; Type.Refine() is not run."), arrow(),
            stage("3 · Execute", "Check refinements; honor signal cancellation. onUpdate can send progress."), arrow(),
            stage("4 · Result", "Return content + details; throw or return isError: true on failure."))),
        h("p", { class: "tool-foot" }, "Data result? Declare outputSchema and return matching structuredContent; the model still receives content."),
        h("p", { class: "tool-foot" }, "Mutating a file? Queue the entire read–modify–write window with withFileMutationQueue() on the resolved target path.")),
    };
  },
});
