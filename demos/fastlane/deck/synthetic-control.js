window.CracktroDeck.slide({
  id: "synthetic-control",
  scope: true,
  css: `
    .sc-slide { display:grid; grid-template-rows:auto auto 1fr auto; gap:18px; padding:58px 100px 48px; color:var(--threshold-ink); }
    .sc-kicker { margin:0 0 8px; color:var(--threshold-signal); font:700 20px/1.2 var(--sans); text-transform:uppercase; letter-spacing:.09em; }
    .sc-slide h1 { margin:0; font:700 56px/1.08 var(--display); }
    .sc-sub { margin:10px 0 0; color:var(--threshold-muted); font:500 23px/1.3 var(--sans); }
    .sc-rule { padding:15px 20px; border-left:5px solid var(--threshold-signal); background:var(--threshold-panel); font:500 22px/1.35 var(--sans); }
    .sc-body { display:grid; grid-template-columns: 1fr 1.65fr; gap:34px; min-height:0; }
    .sc-controls { display:flex; flex-direction:column; gap:16px; padding:20px; border:2px solid var(--threshold-signal); }
    .sc-controls h2, .sc-board h2 { margin:0; font:700 28px/1.15 var(--display); }
    .sc-controls p { margin:0; color:var(--threshold-muted); font:500 19px/1.3 var(--sans); }
    .sc-controls label { display:grid; gap:6px; font:700 20px/1.2 var(--sans); }
    .sc-controls select { width:100%; min-height:52px; padding:7px 10px; border:2px solid var(--threshold-signal); border-radius:0; background:var(--threshold-paper); color:var(--threshold-ink); font:500 21px/1.2 var(--sans); }
    .sc-controls select:focus-visible { outline:4px solid var(--threshold-caution); outline-offset:3px; }
    .sc-board { display:grid; grid-template-rows:auto auto repeat(2,1fr) auto; gap:8px; min-height:0; }
    .sc-row { display:grid; grid-template-columns: 1fr 1.25fr; gap:20px; align-items:center; padding:12px 16px; border:1px solid var(--threshold-muted); font:500 20px/1.25 var(--sans); }
    .sc-row strong { display:block; font:700 23px/1.2 var(--sans); }
    .sc-row small { display:block; margin-top:4px; font:500 18px/1.2 var(--sans); color:var(--threshold-muted); }
    .sc-mandatory { border-left:7px solid var(--threshold-signal); background:var(--threshold-panel); }
    .sc-result { border-left:7px solid var(--threshold-caution); padding-left:13px; }
    .sc-result b { display:block; font:700 21px/1.2 var(--sans); }
    .sc-total { padding:12px 16px; background:var(--threshold-panel); font:700 22px/1.3 var(--sans); }
    .slide.active .sc-chart-mark { animation:sc-policy-enter 460ms ease-out both; }
    .slide.active .sc-row:nth-of-type(3) .sc-chart-mark { animation-delay:80ms; }
    .slide.active .sc-row:nth-of-type(4) .sc-chart-mark { animation-delay:160ms; }
    .slide.active .sc-total.sc-chart-mark { animation-delay:240ms; }
    :is(html.motion-off,.cr-still,.still,.motion-off) .slide.active .sc-chart-mark,
    .slide.active:is(.cr-still,.still,.motion-off) .sc-chart-mark {
      animation:none;
    }
    @media (prefers-reduced-motion:reduce) {
      .slide.active .sc-chart-mark { animation:none; }
    }
    @keyframes sc-policy-enter {
      from { opacity:.35; transform:translateX(10px); }
      to { opacity:1; transform:translateX(0); }
    }
    .sc-foot { margin:0; padding-top:12px; border-top:1px solid var(--threshold-muted); color:var(--threshold-muted); font:500 19px/1.3 var(--sans); }
  `,
  build({ h }) {
    const option = (value, label) => h("option", { value }, label);
    const evidence = h("select", {},
      option("alpha", "Complete · Alpha first"),
      option("beta", "Complete · Beta first"),
      option("missing", "Missing"),
      option("ambiguous", "Ambiguous")
    );
    const budget = h("select", {},
      option("2", "2 toy units"), option("4", "4 toy units"),
      option("7", "7 toy units"), option("9", "9 toy units")
    );
    budget.value = "7";
    const alpha = h("div", { class: "sc-result sc-chart-mark", "data-cr-chart-mark": "" });
    const beta = h("div", { class: "sc-result sc-chart-mark", "data-cr-chart-mark": "" });
    const total = h("div", { class: "sc-total sc-chart-mark", "data-cr-chart-mark": "" });
    const pulse = mark => {
      if (!window.CracktroDeck.reducedMotion() &&
          !mark.closest(".cr-still,.still,.motion-off") &&
          typeof mark.animate === "function") {
        mark.animate(
          [{ opacity: .35, transform: "translateX(10px)" }, { opacity: 1, transform: "translateX(0)" }],
          { duration: 460, easing: "ease-out", fill: "both" }
        );
      }
    };
    const update = (animate = false) => {
      const limit = Number(budget.value);
      const fallback = evidence.value === "missing" || evidence.value === "ambiguous";
      const tests = evidence.value === "beta"
        ? [{ name: "Beta", cost: 2, el: beta }, { name: "Alpha", cost: 3, el: alpha }]
        : [{ name: "Alpha", cost: 3, el: alpha }, { name: "Beta", cost: 2, el: beta }];
      let used = 4;
      for (const test of tests) {
        const runs = fallback || used + test.cost <= limit;
        if (runs) used += test.cost;
        test.el.textContent = `${runs ? "RUN" : "DEFER"} · ${fallback ? `${evidence.value} evidence → run all eligible` : runs ? "next in signal order; fits remaining budget" : "does not fit remaining budget"}`;
        if (animate) pulse(test.el);
      }
      const overrun = Math.max(0, used - limit);
      total.textContent = `Toy execution: ${used} / ${limit} units · ${overrun ? `OVERRUN ${overrun} units` : "within budget"}${limit < 4 ? " · mandatory rail exceeds budget" : ""}`;
      if (animate) pulse(total);
    };
    evidence.addEventListener("change", () => update(true));
    budget.addEventListener("change", () => update(true));
    update();
    return {
      group: "prototype",
      notes: "What: An illustrative synthetic policy toy routes mandatory and optional tests using invented costs, budget and categorical signals.\nWhy: Missing or ambiguous evidence runs every eligible test; complete evidence permits ordered optional deferral, while mandatory work always runs and overruns are reported.\nWhen: Explore only as a proposed policy illustration, not a production gh-aw implementation, measured data, prediction, benchmark or safety claim.",
      el: h("section", { class: "slide sc-slide" },
        h("header", {},
          h("p", { class: "sc-kicker" }, "Prototype · SYNTHETIC policy toy"),
          h("h1", {}, "A budget cannot veto the must-run rail"),
          h("p", { class: "sc-sub" }, "Invented tests, units and categorical signals · no repository data or live prediction")
        ),
        h("div", { class: "sc-rule" }, h("strong", {}, "Rule: "), "Mandatory checks always run. Missing or ambiguous evidence runs all eligible tests. With complete evidence, try optional tests in signal order; run each only if it fits the remaining toy budget."),
        h("div", { class: "sc-body" },
          h("div", { class: "sc-controls" },
            h("h2", {}, "Set the toy conditions"),
            h("p", {}, "Change either control by keyboard or touch. Initial state already shows the rule."),
            h("label", {}, "Synthetic evidence", evidence),
            h("label", {}, "Synthetic execution budget", budget),
            h("p", {}, "Complete signals only choose the order; they are not failure probabilities.")
          ),
          h("div", { class: "sc-board", "data-cr-chart": "synthetic-policy-output", "aria-label": "Synthetic policy decision board", "aria-live": "polite", "aria-atomic": "true" },
            h("h2", {}, "Decision board · toy units"),
            h("div", { class: "sc-row sc-mandatory" }, h("div", {}, h("strong", {}, "Must-run rail"), h("small", {}, "Contract checks · 4 toy units")), h("div", { class: "sc-result sc-chart-mark", "data-cr-chart-mark": "" }, h("b", {}, "RUN · mandatory"), "Runs even if over budget")),
            h("div", { class: "sc-row" }, h("div", {}, h("strong", {}, "Optional Alpha"), h("small", {}, "3 toy units · eligible")), alpha),
            h("div", { class: "sc-row" }, h("div", {}, h("strong", {}, "Optional Beta"), h("small", {}, "2 toy units · eligible")), beta),
            total
          )
        ),
        h("p", { class: "sc-foot" }, "ILLUSTRATIVE ONLY · Not a production gh-aw implementation, benchmark, measured savings, or evidence of safety. Fallback can exceed the toy budget.")
      ),
    };
  },
});
