window.CracktroDeck.slide({
  id: "proposed-portfolio",
  scope: true,
  graph: {
    signals: {
      r1: { duration: 520, bezier: [0, 0, .58, 1] },
      r2: { delay: 100, duration: 520, bezier: [0, 0, .58, 1] },
      r3: { delay: 200, duration: 520, bezier: [0, 0, .58, 1] },
      r4: { delay: 300, duration: 520, bezier: [0, 0, .58, 1] },
      r5: { delay: 400, duration: 520, bezier: [0, 0, .58, 1] },
      r6: { delay: 500, duration: 520, bezier: [0, 0, .58, 1] },
      evidence: { duration: 420, bezier: [0, 0, .58, 1] },
      policy: { delay: 620, duration: 620, bezier: [.2, .75, .25, 1] },
    },
  },
  css: `
    .pp-slide { display:grid; grid-template-rows:auto 1fr auto; gap:20px; padding:68px 100px 58px; color:var(--threshold-ink); }
    .pp-kicker { margin:0 0 10px; color:var(--threshold-signal); font:700 21px/1.2 var(--sans); text-transform:uppercase; letter-spacing:.09em; }
    .pp-slide h1 { margin:0; font:700 57px/1.08 var(--display); }
    .pp-sub { margin:12px 0 0; color:var(--threshold-muted); font:500 24px/1.3 var(--sans); }
    .pp-body { display:grid; grid-template-columns: 1.8fr 1fr; gap:32px; min-height:0; align-items:stretch; }
    .pp-list { display:grid; grid-template-rows:auto repeat(6,1fr); min-height:0; }
    .pp-columns, .pp-row { display:grid; grid-template-columns: 1fr 1.16fr; column-gap:18px; align-items:center; }
    .pp-columns { padding:0 12px 10px; color:var(--threshold-signal); font:700 17px/1.2 var(--sans); text-transform:uppercase; letter-spacing:.08em; }
    .pp-row { border-top:1px solid var(--threshold-muted); padding:8px 12px; }
    .pp-row strong { display:block; font:700 24px/1.15 var(--sans); }
    .pp-row small { display:block; margin-top:4px; font:500 18px/1.2 var(--sans); }
    .pp-row p { margin:0; font:500 22px/1.25 var(--sans); color:var(--threshold-muted); }
    .slide.active .pp-row { opacity:calc(.35 + .65 * var(--pp-r, 1)); transform:translateX(calc(-14px * (1 - var(--pp-r, 1)))); }
    .slide.active .pp-row:nth-of-type(2) { --pp-r:var(--r1, 1); }
    .slide.active .pp-row:nth-of-type(3) { --pp-r:var(--r2, 1); }
    .slide.active .pp-row:nth-of-type(4) { --pp-r:var(--r3, 1); }
    .slide.active .pp-row:nth-of-type(5) { --pp-r:var(--r4, 1); }
    .slide.active .pp-row:nth-of-type(6) { --pp-r:var(--r5, 1); }
    .slide.active .pp-row:nth-of-type(7) { --pp-r:var(--r6, 1); }
    .slide.active .pp-row p { opacity:calc(.35 + .65 * var(--evidence, 1)); transform:translateX(calc(16px * (1 - var(--evidence, 1)))); }
    .slide.active .pp-policy { opacity:calc(.35 + .65 * var(--policy, 1)); transform:translateX(calc(22px * (1 - var(--policy, 1)))); }
    :is(html.motion-off,.cr-still,.still,.motion-off) .slide.active .pp-row,
    :is(html.motion-off,.cr-still,.still,.motion-off) .slide.active .pp-row p,
    :is(html.motion-off,.cr-still,.still,.motion-off) .slide.active .pp-policy,
    .slide.active:is(.cr-still,.still,.motion-off) .pp-row,
    .slide.active:is(.cr-still,.still,.motion-off) .pp-row p,
    .slide.active:is(.cr-still,.still,.motion-off) .pp-policy {
      opacity:1; transform:none;
    }
    @media (prefers-reduced-motion:reduce) {
      .slide.active .pp-row,
      .slide.active .pp-row p,
      .slide.active .pp-policy { opacity:1; transform:none; }
    }
    .pp-slide a { color:var(--threshold-signal); }
    .pp-policy { display:flex; flex-direction:column; justify-content:center; gap:15px; border-left:3px solid var(--threshold-signal); padding:18px 24px; background:var(--threshold-panel); }
    .pp-policy h2 { margin:0; font:700 29px/1.15 var(--display); }
    .pp-policy p { margin:0; font:500 21px/1.3 var(--sans); }
    .pp-rule { border-top:1px solid var(--threshold-muted); padding-top:14px; }
    .pp-rule strong { display:block; margin-bottom:5px; color:var(--threshold-caution); font:700 20px/1.2 var(--sans); }
    .pp-foot { border-top:1px solid var(--threshold-muted); padding-top:15px; margin:0; color:var(--threshold-muted); font:500 20px/1.3 var(--sans); }
    .pp-foot strong { color:var(--threshold-ink); }
  `,
  build({ h, hbib }) {
    const row = (name, ref, credit, evidence) => h("div", { class: "pp-row", role: "row" },
      h("div", { role: "cell" }, h("strong", {}, name), h("small", {}, hbib(ref, credit))),
      h("p", { role: "cell" }, evidence)
    );
    return {
      group: "prototype",
      notes: "What: Six research-inspired candidate families need different evidence, feeding a proposed common interface and policy.\nWhy: These separate studies are not a benchmark or a validated universal selector; some full texts were inaccessible and no results were independently reproduced.\nWhen: Keep mandatory tests running and fall back to all eligible tests when evidence is missing or ambiguous; assess local paired evidence next.",
      el: h("section", { class: "slide pp-slide" },
        h("header", {},
          h("p", { class: "pp-kicker" }, "Prototype · proposal, not implementation"),
          h("h1", {}, "Different signals, one evidence interface"),
          h("p", { class: "pp-sub" }, "Six candidate families from separate studies—not a benchmark or a universal selector.")
        ),
        h("div", { class: "pp-body" },
          h("div", { class: "pp-list", role: "table", "aria-label": "Candidate predictor families and the evidence each needs" },
            h("div", { class: "pp-columns", role: "row" }, h("span", { role: "columnheader" }, "Candidate · source"), h("span", { role: "columnheader" }, "Evidence needed")),
            row("Git co-evolution", "predictive-test-optimization", "Jungwirth et al. · 2026", "Git co-change history; no historical test failures for training"),
            row("Statistical association", "data-driven-test-selection", "Microsoft · 2021", "Changed files and past suite outcomes"),
            row("Failure prediction", "targeted-test-selection-ci", "T-TS · 2025", "Changes, tests and historical outcome labels"),
            row("Test correlation", "fastlane-test-minimization", "FastLane · 2019", "Test outcome co-occurrence"),
            row("Dependency impact", "dynamic-file-dependencies", "Ekstazi · 2015", "Runtime dependency instrumentation"),
            row("Economic selection", "testing-less-without-sacrificing-quality", "THEO · 2015", "Run costs and regression-impact assumptions")
          ),
          h("aside", { class: "pp-policy", "aria-label": "Proposed common selection policy" },
            h("h2", {}, "Proposed policy boundary"),
            h("p", {}, "Aggregate available evidence through one interface, then apply a selection policy."),
            h("div", { class: "pp-rule" }, h("strong", {}, "MANDATORY TEST RAIL"), h("p", {}, "Required checks always run, regardless of prediction.")),
            h("div", { class: "pp-rule" }, h("strong", {}, "CONSERVATIVE FALLBACK"), h("p", {}, "Missing or ambiguous evidence? Run all eligible tests."))
          )
        ),
        h("p", { class: "pp-foot" }, h("strong", {}, "Research ≠ validation: "), "No production gh-aw implementation evaluated. Studies differ; some full texts were unavailable and results were not independently reproduced.")
      ),
    };
  },
});