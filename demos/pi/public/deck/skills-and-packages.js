window.CracktroDeck.slide({
  id: "skills-and-packages",
  scope: true,
  css: `
    .pi-resources { gap: 24px; }
    .pi-resources .resource-head, .pi-resources .resource-row {
      display: grid; grid-template-columns: 220px 1fr 1fr; gap: 24px; align-items: start;
    }
    .pi-resources .resource-head { padding: 0 24px; }
    .pi-resources .resource-head span { font: 700 22px/1.2 var(--sans); color: var(--pi-secondary); }
    .pi-resources .resource-row {
      padding: 22px 24px; border: 2px solid var(--pi-rule); border-radius: 10px; background: var(--surface);
    }
    .pi-resources .resource-name { font: 700 34px/1.15 var(--sans); }
    .pi-resources .resource-cell { font: 400 28px/1.25 var(--sans); }
    .pi-resources .resource-cell strong { color: var(--pi-return); font-weight: 700; }
    .pi-resources .resource-package {
      display: grid; grid-template-columns: 220px 1fr; gap: 24px; padding: 22px 24px;
      border-left: 6px solid var(--pi-return); background: var(--surface);
    }
    .pi-resources .resource-foot { font: 400 25px/1.25 var(--sans); color: var(--pi-secondary); }
  `,
  build: ({ h }) => {
    const row = (name, selection, result) => h("div", { class: "resource-row" },
      h("div", { class: "resource-name" }, name),
      h("div", { class: "resource-cell" }, ...selection),
      h("div", { class: "resource-cell" }, ...result));
    return {
      group: "extensibility",
      notes: "What: Skills advertise metadata and supply on-demand instructions; prompt templates expand slash commands into text. Packages distribute both alongside extensions and themes.\nWhy: Selection is different from execution: a model may miss a skill, while extensions are executable code.\nWhen: Choose a skill for task-specific guidance, a template for a reusable prompt, and a package to share resources; review project resources before granting trust.",
      el: h("section", { class: "slide pi-slide pi-resources" },
        h("h2", {}, "Package resources; select instructions"),
        h("div", { class: "resource-head" },
          h("span", {}, "RESOURCE"), h("span", {}, "SELECT"), h("span", {}, "WHAT ENTERS THE RUN")),
        h("div", { role: "group", "aria-label": "Comparison of skill and prompt template selection" },
          row("Skill",
            [h("strong", {}, "Startup:"), " name, description + path advertised to the model."],
            ["Model may read ", h("strong", {}, "SKILL.md"), " on demand; ", h("strong", {}, "/skill:name"), " explicitly expands it."]),
          row("Prompt template",
            [h("strong", {}, "/command"), " selects a reusable Markdown template; arguments can be substituted."],
            ["Expanded into prompt text ", h("strong", {}, "before"), " agent processing."])),
        h("div", { class: "resource-package" },
          h("div", { class: "resource-name" }, "Package"),
          h("div", { class: "resource-cell" }, "Distributes extensions, skills, prompts + themes via conventional directories or ", h("strong", {}, "package.json → pi"), " paths.")),
        h("p", { class: "resource-foot" }, "Skills and templates are instruction text; extensions are executable code. Project resource trust is not a sandbox: tools retain the Pi process’s OS permissions.")),
    };
  },
});
