window.CracktroDeck.slide({
  id: "which-history",
  scope: true,
  css: `
    .pi-which-tree, .pi-which-tree ul { list-style: none; margin: 0; padding: 0; }
    .pi-which-tree ul { margin-left: 24px; padding-left: 32px; border-left: 2px solid var(--pi-rule); }
    .pi-which-tree li { padding: 6px 0; }
    .pi-which-node, .pi-which-summary {
      display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px 24px;
      padding: 10px 20px; border: 2px solid var(--pi-rule); border-radius: 10px; background: var(--surface);
    }
    .pi-which-name { font: 600 38px/1.2 var(--sans); color: var(--pi-ink); }
    .pi-which-tag { font: 500 26px/1.2 var(--mono); color: var(--pi-secondary); }
    .pi-which-node--older .pi-which-name { color: var(--pi-secondary); font-weight: 400; }
    .pi-which-node--active { border: 3px solid var(--pi-ink); }
    .pi-which-node--dashed { border-style: dashed; }
    .pi-which-stack { display: grid; gap: 16px; align-content: start; }
    .pi-which-summary { display: grid; gap: 8px; border: 3px solid var(--pi-ink); background: var(--pi-paper); }
    .pi-which-summary p { font: 400 32px/1.3 var(--sans); color: var(--pi-secondary); }
  `,
  build: ({ h }) => {
    const entry = (name, tag, cls, children = []) =>
      h("li", {},
        h("div", { class: `pi-which-node ${cls}` },
          h("span", { class: "pi-which-name" }, name),
          h("span", { class: "pi-which-tag" }, tag)),
        ...(children.length ? [h("ul", {}, ...children)] : []));
    const row = (name, tag, cls) =>
      h("div", { class: `pi-which-node ${cls}` },
        h("span", { class: "pi-which-name" }, name),
        h("span", { class: "pi-which-tag" }, tag));
    const older = "pi-which-node--older";
    const tree = h("ul", { class: "pi-which-tree", "aria-label": "Saved session tree" },
      entry("Request 1", "older · summarized", older, [
        entry("Answer 1", "older · summarized", older, [
          entry("Request 2", "older · summarized", older, [
            entry("Answer 2", "older · summarized", older, [
              entry("Request 3", "active branch", "pi-which-node--active", [
                entry("Answer 3", "active · current entry", "pi-which-node--active"),
              ]),
            ]),
          ]),
          entry("Other follow-up", "inactive · not sent", "pi-which-node--dashed"),
        ]),
      ]));
    const context = h("div", { class: "pi-which-stack", "aria-label": "Model context for the next request" },
      h("div", { class: "pi-which-summary" },
        h("span", { class: "pi-which-name" }, "Summary"),
        h("span", { class: "pi-which-tag" }, "older · summarized"),
        h("p", {}, "Stands in for older active-branch messages in later requests.")),
      row("Request 3", "recent · verbatim", ""),
      row("Answer 3", "recent · verbatim", ""),
      row("Next request", "added next", "pi-which-node--dashed"));
    return {
      group: "control",
      notes: "What: Sessions are persistent JSONL trees, and the active branch supplies the model's conversation history.\nWhy: Compaction summarizes older context for later requests while the original tree entries stay saved.\nWhen: Middle of the control band, after steer-the-run and before whose-permissions.",
      el: h("section", { class: "slide pi-slide" },
        h("h2", {}, "The active branch carries history"),
        h("div", { class: "pi-records" },
          h("div", { class: "pi-record" },
            h("span", { class: "pi-label" }, "Saved session tree · JSON Lines (JSONL)"),
            tree),
          h("div", { class: "pi-record" },
            h("span", { class: "pi-label" }, "Model context · next request"),
            context,
            h("p", { class: "pi-note" }, "Older entries stay in the saved tree; only this summary stands in for them here.")))),
    };
  },
});
