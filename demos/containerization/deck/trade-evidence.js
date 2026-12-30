const choices = [
  {
    id: "before-after",
    label: "Same country, before vs. after",
    feedback: "Timing alone could also capture changes in trade policy or economic growth.",
  },
  {
    id: "countries",
    label: "Early vs. later adopting countries",
    feedback: "Countries adopting at different times may differ in other ways that affect trade.",
  },
  {
    id: "products",
    label: "Adoption timing × product suitability",
    feedback: "The paper combines adoption timing across countries with differences in product containerizability and usage.",
  },
];

window.CracktroDeck.slide({
  id: "trade-evidence",
  scope: true,
  css: `
    .slide.containerization.trade-evidence {
      grid-template-rows: auto minmax(0, 1fr) auto;
    }
    .trade-evidence .cr-content {
      grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr);
      grid-template-rows: minmax(0, 1fr);
    }
    .trade-evidence .trade-choice, .trade-evidence .trade-reveal {
      padding: 18px; border: 1px solid var(--rule); border-radius: 16px;
      background: #102735; min-width: 0; min-height: 0; overflow-y: auto;
    }
    .trade-evidence h2 { font-size: 28px; letter-spacing: -.03em; }
    .trade-evidence .trade-options { display: grid; gap: 8px; margin: 10px 0; }
    .trade-evidence .trade-options button { font-size: 18px; text-align: left; }
    .trade-evidence .trade-feedback { color: var(--signal); font-size: 18px; min-height: 2.6em; }
    .trade-evidence .trade-reveal { display: flex; flex-direction: column; gap: 8px; }
    .trade-evidence .trade-reveal h3 { color: var(--cargo); font-size: 18px; margin-top: 2px; }
    .trade-evidence .trade-reveal p { font-size: 16.5px; line-height: 1.26; }
    .trade-evidence .trade-muted { color: var(--muted); }
    .trade-evidence .trade-matrix {
      width: 100%; border-collapse: collapse; font-size: 13.5px; background: #0a1b27;
      border: 1px solid var(--rule); border-radius: 10px; overflow: hidden;
    }
    .trade-evidence .trade-matrix th, .trade-evidence .trade-matrix td {
      padding: 5px 7px; border-bottom: 1px solid var(--rule); text-align: left;
    }
    .trade-evidence .trade-matrix thead th { color: var(--signal); font-size: 13px; background: #071520; }
    .trade-evidence .trade-matrix tr[data-active="true"] { background: #143246; }
    .trade-evidence .trade-cell-pill {
      display: inline-block; padding: 1px 6px; border-radius: 999px; font-size: 12.5px;
      background: #173347; color: var(--paper); border: 1px solid var(--rule);
    }
    @keyframes trade-pill-rise {
      from { opacity: 0.3; transform: scale(0.86); }
      to { opacity: 1; transform: scale(1); }
    }
    @keyframes trade-panel-rise {
      from { opacity: 0.3; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0px); }
    }
    .trade-evidence .trade-cell-pill {
      display: inline-block;
      padding: 2px 7px; border-radius: 999px; font-weight: 700; font-size: 12px;
      border: 1px solid var(--rule);
    }
    .trade-evidence.active .trade-cell-pill.cr-motion {
      animation: trade-pill-rise 0.9s ease-out both paused;
    }
    .trade-evidence.active .trade-reveal > div.cr-motion:not([hidden]) {
      animation: trade-panel-rise 0.55s ease-out both paused;
    }
    .trade-evidence .trade-cell-pill[data-tone="strong"] {
      background: #0d2b3b; color: var(--signal); border-color: var(--signal);
    }
    .trade-evidence .cr-source { font-size: 16px; }
    @media (max-width: 850px) {
      .trade-evidence .cr-content { grid-template-columns: 1fr; }
      .trade-evidence .trade-choice, .trade-evidence .trade-reveal { padding: 12px; }
      .trade-evidence .trade-feedback { min-height: 0; }
    }
  `,
  build({ h }) {
    let selected = choices[0];
    let step = 0;
    const feedback = h("p", { class: "trade-feedback", id: "trade-feedback", "aria-live": "polite" });
    const contrast = h("div", { class: "cr-motion", "aria-live": "polite" });
    const limits = h("div", { class: "cr-motion", "aria-live": "polite" });
    const matrixSpec = [
      { id: "before-after", label: "Before vs. after", cells: [["Confounded", "weak"], ["Controlled", "strong"], ["Pooled", "weak"]] },
      { id: "countries", label: "Early vs. late countries", cells: [["Controlled", "strong"], ["Confounded", "weak"], ["Pooled", "weak"]] },
      { id: "products", label: "Timing × suitability", cells: [["Controlled", "strong"], ["Controlled", "strong"], ["Isolated", "strong"]] },
    ];
    const matrixRows = matrixSpec.map(row => {
      const cells = row.cells.map(([label, tone]) => {
        const pill = h("span", { class: "trade-cell-pill cr-motion", "data-tone": tone, "data-cr-chart-mark": "" }, label);
        return h("td", {}, pill);
      });
      return h("tr", { "data-design": row.id, "data-active": String(row.id === selected.id) },
        h("th", { scope: "row" }, row.label),
        ...cells);
    });
    const matrix = h("table", {
      class: "trade-matrix",
      "data-cr-chart": "",
      "aria-label": "Identification comparison across candidate designs",
    },
      h("thead", {}, h("tr", {},
        h("th", { scope: "col" }, "Candidate contrast"),
        h("th", { scope: "col" }, "Global shocks"),
        h("th", { scope: "col" }, "Country traits"),
        h("th", { scope: "col" }, "Product margin"))),
      h("tbody", {}, ...matrixRows));
    const buttons = choices.map(item => h("button", {
      type: "button", "data-comparison": item.id,
      "aria-pressed": String(item === selected), "aria-controls": "trade-feedback",
    }, item.label));
    let el = null;
    function render() {
      if (el?.dataset) el.dataset.motionBeat = String(step);
      feedback.textContent = step ? selected.feedback : "Choose a comparison, then advance to inspect it.";
      matrixRows.forEach((row, idx) => row.setAttribute("data-active", String(matrixSpec[idx].id === selected.id)));
      contrast.hidden = step < 1;
      limits.hidden = step < 2;
    }
    buttons.forEach((button, index) => button.addEventListener("click", () => {
      selected = choices[index];
      buttons.forEach((other, otherIndex) => other.setAttribute("aria-pressed", String(index === otherIndex)));
      render();
    }));

    contrast.append(
      h("h3", {}, "Published contrast"),
      h("p", {}, "Bernhofen and colleagues combine first facility adoption across countries and time with product containerizability and usage in bilateral product trade, 1962–1990."),
      h("p", { class: "trade-muted" }, "A before/after pattern alone is observational: trade might change for reasons other than containers."));
    limits.append(
      h("h3", {}, "What makes it causal?"),
      h("p", {}, "The comparison is informative if other changes do not systematically follow the same adoption-timing and product-suitability pattern. Trade reforms or other technology changes could confound it."),
      h("h3", {}, "Published estimate ≠ our reproduction"),
      h("p", {}, "The authors report a causal estimate; this deck does not reproduce or quantify it. No replication package or exact coefficient was verified. The acquired World Bank and Los Angeles TEU series are descriptive volumes, not a reproduction."));

    el = h("section", { class: "slide containerization trade-evidence" },
      h("header", {},
        h("p", { class: "cr-kicker" }, "THE EVIDENCE TEST"),
        h("h1", {}, "Which comparison isolates the box?"),
        h("p", { class: "cr-lead" }, "A synthetic network can suggest a mechanism. It cannot establish a historical trade effect.")),
      h("div", { class: "cr-content" },
        h("section", { class: "trade-choice", "aria-labelledby": "trade-prompt" },
          h("h2", { id: "trade-prompt" }, "Choose a comparison"),
          h("div", { class: "trade-options", role: "group", "aria-label": "Comparison group" }, ...buttons),
          feedback),
        h("section", { class: "trade-reveal", "data-cr-preview": "visual", "aria-label": "Evidence and limitations" },
          h("h2", {}, "From pattern to claim"),
          matrix, contrast, limits)),
      h("footer", { class: "cr-source" },
        h("a", { class: "cr-evidence", href: "https://doi.org/10.1016/j.jinteco.2015.09.001" }, "Bernhofen, El-Sahli & Kneller (2016), Journal of International Economics 98, pp. 36–50 · DOI"),
        " · Bilateral product trade, 1962–1990 · ",
        h("a", { class: "cr-evidence", href: "./refresh/evidence.md" }, "Evidence and acquisition limits")));
    render();
    const steps = CracktroDeck.stepper(2, {
      el,
      describe: ["Reveal the published comparison.", "Reveal the identifying assumption and reproduction limits."],
      onStep(value) {
        step = value;
        render();
      },
    });
    const stepEnter = steps.enter;
    return {
      ...steps,
      el, group: "journey",
      graph: {
        operators: {
          sequence: { op: "StepRise", params: { count: 2 }, context: { "--enter": "track:reveal" } },
        },
        tracks: {
          version: 1, bpm: 60, rowsPerBeat: 1000,
          tracks: { reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 950, value: 1 }] },
        },
        stepMs: 650,
        stillMs: 0,
      },
      notes: "What: Compare possible controls, then inspect the paper's adoption-timing and product-suitability design.\nWhy: A descriptive pattern is not automatically a causal estimate; the contrast depends on an identifying assumption.\nWhen: Choose a comparison and advance twice. The published estimate is not independently reproduced here.",
      enter(direction) {
        stepEnter?.(direction);
      },
    };
  },
});
