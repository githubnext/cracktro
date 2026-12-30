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
    .trade-evidence .cr-content { grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr); }
    .trade-evidence .trade-choice, .trade-evidence .trade-reveal {
      padding: 20px; border: 1px solid var(--rule); border-radius: 16px;
      background: #102735; min-width: 0;
    }
    .trade-evidence h2 { font-size: 30px; letter-spacing: -.03em; }
    .trade-evidence .trade-options { display: grid; gap: 8px; margin: 12px 0; }
    .trade-evidence .trade-options button { font-size: 19px; text-align: left; }
    .trade-evidence .trade-feedback { color: var(--signal); font-size: 19px; min-height: 3em; }
    .trade-evidence .trade-reveal { display: flex; flex-direction: column; gap: 12px; }
    .trade-evidence .trade-reveal h3 { color: var(--cargo); font-size: 20px; }
    .trade-evidence .trade-reveal p { font-size: 19px; line-height: 1.3; }
    .trade-evidence .trade-muted { color: var(--muted); }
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
    const contrast = h("div", { "aria-live": "polite" });
    const limits = h("div", { "aria-live": "polite" });
    const buttons = choices.map(item => h("button", {
      type: "button", "data-comparison": item.id,
      "aria-pressed": String(item === selected), "aria-controls": "trade-feedback",
    }, item.label));
    function render() {
      feedback.textContent = step ? selected.feedback : "Choose a comparison, then advance to inspect it.";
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

    const el = h("section", { class: "slide containerization trade-evidence" },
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
          contrast, limits)),
      h("footer", { class: "cr-source" },
        h("a", { class: "cr-evidence", href: "https://doi.org/10.1016/j.jinteco.2015.09.001" }, "Bernhofen, El-Sahli & Kneller (2016), Journal of International Economics 98, pp. 36–50 · DOI"),
        " · Bilateral product trade, 1962–1990 · ",
        h("a", { class: "cr-evidence", href: "./refresh/evidence.md" }, "Evidence and acquisition limits")));
    render();
    const steps = CracktroDeck.stepper(2, {
      el,
      describe: ["Reveal the published comparison.", "Reveal the identifying assumption and reproduction limits."],
      onStep(value) { step = value; render(); },
    });
    return {
      el, group: "journey",
      notes: "What: Compare possible controls, then inspect the paper's adoption-timing and product-suitability design.\nWhy: A descriptive pattern is not automatically a causal estimate; the contrast depends on an identifying assumption.\nWhen: Choose a comparison and advance twice. The published estimate is not independently reproduced here.",
      ...steps,
    };
  },
});
