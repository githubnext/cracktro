window.CracktroDeck.slide({
  id: "whose-permissions",
  scope: true,
  css: `
    .pi-whose-frame {
      display: grid; gap: 28px; padding: 36px 40px; border: 4px solid var(--pi-ink);
      border-radius: 12px; background: var(--surface);
    }
    .pi-whose-frame .pi-label { display: block; margin-bottom: 12px; }
    .pi-whose-pi {
      display: grid; gap: 24px; padding: 28px 32px; border: 2px solid var(--pi-rule);
      border-radius: 10px; background: var(--pi-paper);
    }
    .pi-whose-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; }
    .pi-whose-card {
      min-width: 0; display: grid; align-content: start; gap: 12px; padding: 26px 28px;
      border: 2px solid var(--pi-rule); border-radius: 10px; background: var(--surface);
    }
    .pi-whose-name { font: 600 40px/1.2 var(--sans); color: var(--pi-ink); }
    .pi-whose-text { font: 400 30px/1.3 var(--sans); color: var(--pi-secondary); }
  `,
  build: ({ h }) => {
    const card = (name, text) =>
      h("div", { class: "pi-whose-card" },
        h("span", { class: "pi-whose-name" }, name),
        h("p", { class: "pi-whose-text" }, text));
    return {
      group: "control",
      notes: "What: Pi has no built-in permission system, and it runs with the launching process's permissions.\nWhy: Skills, extensions and MCP servers add capability, not isolation; extensions execute in the Pi process.\nWhen: End of the control band, after which-history and before the finale.",
      el: h("section", { class: "slide pi-slide" },
        h("h2", {}, "Customizing Pi adds no boundary"),
        h("div", { class: "pi-whose-frame", role: "group", "aria-label": "Permission boundary map" },
          h("div", {},
            h("span", { class: "pi-label" }, "Outside Pi · launching process permissions"),
            h("p", { class: "pi-whose-text" }, "Launching user, operating system, container or sandbox. Any isolation is set here.")),
          h("div", { class: "pi-whose-pi" },
            h("span", { class: "pi-label" }, "Pi · no built-in filesystem, process, or network boundary"),
            h("div", { class: "pi-whose-cards" },
              card("Skills", "On-demand instructions, loaded when a task matches"),
              card("Extensions", "Executable TypeScript, running in the Pi process"),
              card("Model Context Protocol (MCP)", "Connects stdio or HTTP servers")))),
        h("p", { class: "pi-note" }, "Context files load without a project-trust step.")),
    };
  },
});
