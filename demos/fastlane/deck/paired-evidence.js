window.CracktroDeck.slide({
  id: "paired-evidence",
  scope: true,
  css: `
    .pe-slide { display:grid; grid-template-rows:auto auto 1fr auto; gap:20px; padding:62px 100px 55px; color:var(--threshold-ink); }
    .pe-kicker { margin:0 0 8px; color:var(--threshold-signal); font:700 20px/1.2 var(--sans); text-transform:uppercase; letter-spacing:.09em; }
    .pe-slide h1 { margin:0; font:700 56px/1.08 var(--display); }
    .pe-sub { margin:10px 0 0; color:var(--threshold-muted); font:500 24px/1.3 var(--sans); }
    .pe-time { display:flex; align-items:center; gap:18px; border-block:1px solid var(--threshold-muted); padding:13px 0; font:500 23px/1.25 var(--sans); }
    .pe-time strong { color:var(--threshold-signal); }
    .pe-time .pe-arrow { font-size:30px; color:var(--threshold-caution); }
    .pe-body { display:grid; grid-template-columns: 1.65fr 1fr; gap:34px; min-height:0; }
    .pe-pair { display:grid; grid-template-rows:auto 1fr 1fr; gap:12px; min-height:0; }
    .pe-anchor { background:var(--threshold-panel); border-left:5px solid var(--threshold-signal); padding:12px 20px; font:700 25px/1.2 var(--sans); }
    .pe-lane { display:grid; grid-template-columns:225px 1fr; gap:22px; align-items:center; border-top:1px solid var(--threshold-muted); padding:10px 10px 10px 20px; }
    .pe-label { color:var(--threshold-signal); font:700 20px/1.25 var(--sans); text-transform:uppercase; letter-spacing:.04em; }
    .pe-lane h2, .pe-measures h2 { margin:0 0 7px; font:700 28px/1.15 var(--display); }
    .pe-lane p, .pe-measures p { margin:0; font:500 21px/1.3 var(--sans); }
    .pe-measures { border-left:3px solid var(--threshold-caution); padding:8px 0 8px 24px; display:flex; flex-direction:column; justify-content:center; gap:16px; }
    .pe-measures strong { display:block; margin-bottom:4px; color:var(--threshold-caution); font:700 19px/1.2 var(--sans); text-transform:uppercase; letter-spacing:.04em; }
    .pe-foot { border-top:1px solid var(--threshold-muted); padding-top:14px; margin:0; font:500 20px/1.3 var(--sans); color:var(--threshold-muted); }
    .pe-foot strong { color:var(--threshold-ink); }
  `,
  build({ h }) {
    const reducedMotion = window.CracktroDeck.reducedMotion();
    const arrow = h("span", { class: "pe-arrow pe-motion", "aria-hidden": "true", "data-cr-chart-mark": "" }, "→");
    const sequence = new Animation(
      new KeyframeEffect(arrow, [{ transform: "translateX(-8px)" }, { transform: "translateX(0)" }], {
        duration: 640,
        easing: "cubic-bezier(.2,.8,.25,1)",
        fill: "both",
      }),
      document.timeline,
    );
    sequence.pause();
    if (reducedMotion) sequence.currentTime = 640;
    return {
      group: "prototype",
      graph: {
        signals: { sequence: reducedMotion ? 0 : 640 },
        render({ values }) {
          sequence.currentTime = reducedMotion ? 640 : values["--sequence"] * 640;
        },
      },
      notes: "What: Proposed matched shadow evaluation pairs a selector prediction with all-tests outcomes on the same change and test environment.\nWhy: Unlike papers cannot validate a local workflow, and shadow predictions alone do not measure actual savings.\nWhen: Train on earlier history, hold out later changes, record predictions before outcomes, and keep retest-all CI running without gating merges.",
      el: h("section", { class: "slide pe-slide" },
        h("header", {},
          h("p", { class: "pe-kicker" }, "Prototype · proposed measurement"),
          h("h1", {}, "Pair the prediction with the same change"),
          h("p", { class: "pe-sub" }, "A local shadow protocol—not collected results or an evaluated gh-aw feature.")
        ),
        h("div", { class: "pe-time", "aria-label": "Chronological train and holdout split", "data-cr-chart": "" },
          h("strong", {}, "EARLIER HISTORY"), h("span", {}, "Train selector"),
          arrow,
          h("strong", {}, "LATER HOLDOUT"), h("span", {}, "Predict before outcomes; no future leakage")
        ),
        h("div", { class: "pe-body" },
          h("div", { class: "pe-pair", "aria-label": "Matched shadow lanes" },
            h("div", { class: "pe-anchor" }, "SAME commit / PR · SAME test environment"),
            h("div", { class: "pe-lane" }, h("div", { class: "pe-label" }, "Prediction lane\nbefore outcomes"),
              h("div", {}, h("h2", {}, "Record proposed test set"), h("p", {}, "Log what the selector would run; it does not skip tests or gate merges."))),
            h("div", { class: "pe-lane" }, h("div", { class: "pe-label" }, "Observed lane\nall tests"),
              h("div", {}, h("h2", {}, "Keep retest-all CI running"), h("p", {}, "Use complete all-tests results as observed labels; compare failures to the proposed set on this same change.")))
          ),
          h("aside", { class: "pe-measures", "aria-label": "Separate evidence and cost units" },
            h("h2", {}, "Record separately"),
            h("div", {}, h("strong", {}, "Failure evidence"), h("p", {}, "Omitted-test failures per test/run; affected PRs/changes; unique or missed regressions and their severity.")),
            h("div", {}, h("strong", {}, "Actual costs"), h("p", {}, "All-tests runner minutes and critical-path / wall-clock time; selector overhead separately.")),
            h("div", {}, h("strong", {}, "Predicted gross savings"), h("p", {}, "Estimate separately—not actual savings. Skipped-test counterfactual runtime is not directly observed."))
          )
        ),
        h("p", { class: "pe-foot" }, h("strong", {}, "Why local pairs? "), "Studies with unlike populations, labels and units cannot validate this workflow. Shadowing measures observed outcomes, not a skipped execution.")
      ),
    };
  },
});
