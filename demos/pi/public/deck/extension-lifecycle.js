window.CracktroDeck.slide({
  id: "extension-lifecycle",
  scope: true,
  css: `
    .pi-lifecycle { gap: 24px; }
    .pi-lifecycle .pi-lifecycle-setup {
      display: flex; align-items: baseline; gap: 30px; padding: 20px 28px;
      border-left: 6px solid var(--pi-return); background: var(--surface);
    }
    .pi-lifecycle .pi-lifecycle-code { font: 600 32px/1.2 var(--mono); white-space: nowrap; }
    .pi-lifecycle .pi-lifecycle-detail { color: var(--pi-secondary); font: 400 28px/1.25 var(--sans); }
    .pi-lifecycle .pi-lifecycle-track { display: flex; align-items: stretch; gap: 12px; }
    .pi-lifecycle .pi-lifecycle-stage {
      flex: 1 1 0; min-width: 0; padding: 18px 20px; border: 2px solid var(--pi-rule);
      border-radius: 8px; background: var(--surface);
    }
    .pi-lifecycle .pi-lifecycle-stage strong { display: block; font: 700 29px/1.2 var(--sans); }
    .pi-lifecycle .pi-lifecycle-stage span { display: block; margin-top: 8px; font: 400 25px/1.2 var(--sans); color: var(--pi-secondary); }
    .pi-lifecycle .pi-lifecycle-arrow { align-self: center; color: var(--pi-return); font: 700 36px/1 var(--sans); }
    .pi-lifecycle .pi-lifecycle-otherwise { font: 600 21px/1.1 var(--sans); text-align: center; }
    .pi-lifecycle .pi-lifecycle-caption { font: 600 27px/1.2 var(--sans); color: var(--pi-secondary); }
    .pi-lifecycle .pi-lifecycle-foot { font: 400 27px/1.25 var(--sans); color: var(--pi-secondary); }
  `,
  build: ({ h }) => {
    const stage = (title, detail) => h("div", { class: "pi-lifecycle-stage" },
      h("strong", {}, title), h("span", {}, detail));
    const arrow = () => h("span", { class: "pi-lifecycle-arrow", "aria-hidden": "true" }, "→");
    return {
      group: "extensibility",
      notes: "What: A TypeScript extension factory registers handlers at startup; prompt and tool hooks run at distinct points.\nWhy: Handler order, blocking and unvalidated mutations determine what reaches execution and the model.\nWhen: In the extensibility band, after the permission boundary.",
      el: h("section", { class: "slide pi-slide pi-lifecycle" },
        h("h2", {}, "Extensions intercept the run"),
        h("div", { class: "pi-lifecycle-setup" },
          h("span", { class: "pi-lifecycle-code" }, "export default function (pi) { … }"),
          h("span", { class: "pi-lifecycle-detail" }, "TypeScript factory registers handlers with pi.on(…).")),
        h("p", { class: "pi-lifecycle-caption" }, "PROMPT PATH  ·  extension commands are handled separately"),
        h("div", { class: "pi-lifecycle-track" },
          stage("Command check", "Extension command runs; no input event"),
          h("span", { class: "pi-lifecycle-arrow pi-lifecycle-otherwise" }, "otherwise →"),
          stage("input", "Intercept, transform or handle"), arrow(),
          stage("Expand", "Skill commands + prompt templates"), arrow(),
          stage("before_agent_start", "Then the agent loop starts")),
        h("p", { class: "pi-lifecycle-caption" }, "TOOL PATH  ·  if the model requests a valid tool call"),
        h("div", { class: "pi-lifecycle-track" },
          stage("tool_call", "Block or mutate input"), arrow(),
          stage("Execute tool", "Only if not blocked or aborted"), arrow(),
          stage("tool_result", "Patch result before it is emitted"), arrow(),
          stage("Next model turn", "Can use the resulting tool message")),
        h("p", { class: "pi-lifecycle-foot" }, "Handlers: extension load order, then registration order. First blocking tool_call stops later handlers; mutated input is not revalidated."),
        h("p", { class: "pi-lifecycle-foot" }, "Resources: start at session_start or when needed; close idempotently at session_shutdown.")),
    };
  },
});
