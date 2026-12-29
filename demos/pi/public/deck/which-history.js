window.CracktroDeck.slide({
  id: "which-history",
  scope: true,
  css: `
    .history-tree { display: block; width: 100%; font: 600 40px var(--sans); fill: var(--pi-ink); }
    .history-tag { font: 500 27px var(--mono); fill: var(--pi-secondary); }
    .history-stack { display: grid; align-items: center; height: 416px; }
    .history-stack > * { grid-area: 1 / 1; }
    .history-row {
      padding: 22px 28px; border: 2px solid var(--pi-rule); border-radius: 10px;
      background: var(--surface); font: 600 38px/1.2 var(--sans);
    }
    .history-packet {
      display: grid; gap: 22px; opacity: var(--reveal-1, 0);
      transform: translateX(calc(-72px * (1 - var(--reveal-1, 0))));
    }
    .history-older, .history-summary { grid-area: 1 / 1; display: grid; gap: 22px; }
    .history-older .history-row {
      opacity: calc(1 - 2 * var(--reveal-2, 0));
      transform: translateY(calc(58px * var(--reveal-2, 0)));
    }
    .history-older .history-row:last-child { transform: translateY(calc(-58px * var(--reveal-2, 0))); }
    .history-summary {
      align-self: center; gap: 8px; opacity: calc(2 * var(--reveal-2, 0) - 1);
      border-color: var(--pi-return); background: var(--pi-paper);
    }
    .history-summary .pi-label { color: var(--pi-return); }
    .history-recent { transform: translateY(calc(-38px * var(--reveal-2, 0))); }
  `,
  build: ({ h, s, svgLabel, stepper }) => {
    const request = "Rename Submit";
    const result = "Edit rejected";
    const recent = "Login only";
    const label = svgLabel();
    const node = (x, y, name, tag) => s("g", {},
      s("circle", { cx: x, cy: y, r: 13, fill: "var(--surface)", stroke: "currentColor", "stroke-width": 5 }),
      label(x + 34, y + 12, name),
      tag && label(x + 34, y + 52, tag, { class: "history-tag" }));
    const trace = d => s("path", {
      d, pathLength: 1, stroke: "var(--pi-return)", "stroke-width": 9,
      "stroke-dasharray": 1, "stroke-dashoffset": 1, "data-cr-chart-mark": "",
    });
    const branch = trace("M24 244V36");
    const append = trace("M24 244V380");
    const saved = node(24, 380, "Summary saved");
    saved.setAttribute("opacity", "0");
    const tree = s("svg", { class: "history-tree", viewBox: "0 0 716 416", role: "img" },
      s("g", { fill: "none", stroke: "var(--pi-rule)", "stroke-width": 4 },
        s("path", { d: "M24 36V244" }),
        s("path", { d: "M24 128Q24 184 80 184H340Q384 184 384 228V244", "stroke-dasharray": "10 8" }),
        branch, append),
      node(24, 36, request), node(24, 128, result),
      node(24, 244, recent, "active branch"), node(384, 244, "Signup only", "other branch"),
      saved);
    const question = h("h3", {}, "Both follow-ups are saved. Does the model see both?");
    const older = h("div", { class: "history-older" },
      h("div", { class: "history-row" }, request), h("div", { class: "history-row" }, result));
    const summary = h("div", { class: "history-row history-summary" },
      h("span", { class: "pi-label" }, "Summary"), "The rename was rejected.");
    const packet = h("div", { class: "history-packet" }, older, summary,
      h("div", { class: "history-row history-recent" }, recent));
    const notes = [
      "The current entry is “Login only”.",
      "Pi follows the current entry back to the root. “Signup only” stays out of the request.",
      "After compaction, a summary replaces older messages here. The originals stay saved.",
    ];
    const note = h("p", { class: "pi-note" });
    const el = h("section", { class: "slide pi-slide" },
      h("h2", {}, "The active branch carries history"),
      h("div", { class: "pi-records", "data-cr-chart": "session-history" },
        h("div", { class: "pi-record" },
          h("span", { class: "pi-label" }, "Saved session · example"), tree,
          h("p", { class: "pi-note" }, "Pi stores the tree in a JSON Lines (JSONL) file. Each entry links to its parent.")),
        h("div", { class: "pi-record" },
          h("span", { class: "pi-label" }, "History in the next model request"),
          h("div", { class: "history-stack" }, question, packet), note)));
    return {
      el, group: "control",
      notes: "What: In this hypothetical session, the model gets history from the active branch, not the whole JSONL tree.\nWhy: Compaction saves a summary and uses it in place of older messages without deleting them.\nWhen: After steering, ask which follow-up reaches the next request before tracing the branch.",
      ...stepper(2, {
        el, describe: notes.slice(1),
        onStep(i) {
          question.hidden = i !== 0;
          packet.setAttribute("aria-hidden", String(i === 0));
          older.setAttribute("aria-hidden", String(i === 2));
          summary.setAttribute("aria-hidden", String(i !== 2));
          saved.setAttribute("aria-hidden", String(i !== 2));
          tree.setAttribute("aria-label", "Rename Submit leads to Edit rejected, then branches to Login only (active) and Signup only (inactive)." +
            (i === 2 ? " Pi appends a summary to the active branch and retains the original entries." : ""));
          note.textContent = notes[i];
        },
      }),
      graph: {
        operators: { history: { op: "StepRise", params: { count: 2 } } },
        tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
          reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 800, value: 1 }],
        } },
        stepMs: 800, stillMs: 0,
        render({ values }) {
          branch.setAttribute("stroke-dashoffset", String(1 - values["--reveal-1"]));
          append.setAttribute("stroke-dashoffset", String(1 - values["--reveal-2"]));
          saved.setAttribute("opacity", String(values["--reveal-2"]));
        },
      },
    };
  },
});
