window.CracktroDeck.slide({
  id: "dependency-overhead",
  scope: true,
  css: `
    .do-slide { display:grid; grid-template-rows:auto minmax(0,1fr) auto; gap:17px;
      padding:46px 76px 38px; color:var(--threshold-ink); }
    .do-kicker { margin:0 0 7px; color:var(--threshold-signal); font:700 17px/1.2 var(--sans);
      text-transform:uppercase; letter-spacing:.09em; }
    .do-slide h1 { margin:0; font:700 50px/1.06 var(--display); }
    .do-sub { margin:8px 0 0; color:var(--threshold-muted); font:500 19px/1.25 var(--sans); }
    .do-rail { display:grid; grid-template-columns:1.16fr 1fr 1fr; gap:18px; min-height:0; }
    .do-stage { min-width:0; display:grid; grid-template-rows:auto 1fr; border:1px solid
      color-mix(in srgb, var(--threshold-muted) 35%, transparent); border-top:4px solid var(--threshold-signal);
      background:color-mix(in srgb, var(--threshold-signal) 4%, transparent); padding:15px 17px 13px; }
    .do-stage:nth-child(2) { border-top-color:var(--threshold-caution);
      background:color-mix(in srgb, var(--threshold-caution) 4%, transparent); }
    .do-stage:nth-child(3) { border-top-color:var(--threshold-muted);
      background:color-mix(in srgb, var(--threshold-muted) 5%, transparent); }
    .do-stage-head { display:flex; gap:12px; align-items:flex-start; margin-bottom:11px; }
    .do-step { flex:0 0 28px; width:28px; height:28px; display:grid; place-items:center; border-radius:50%;
      background:var(--threshold-signal); color:var(--threshold-panel); font:700 15px/1 var(--sans); }
    .do-stage:nth-child(2) .do-step { background:var(--threshold-caution); }
    .do-stage:nth-child(3) .do-step { background:var(--threshold-muted); }
    .do-stage h2 { margin:0; font:700 23px/1.15 var(--sans); }
    .do-scope { margin:4px 0 0; color:var(--threshold-muted); font:700 12px/1.2 var(--sans);
      letter-spacing:.07em; text-transform:uppercase; }
    .do-content { display:flex; flex-direction:column; gap:9px; min-height:0; }
    .do-line { padding:9px 10px; background:color-mix(in srgb, var(--threshold-panel) 75%, transparent);
      border-left:3px solid color-mix(in srgb, var(--threshold-signal) 75%, transparent); }
    .do-stage:nth-child(2) .do-line { border-left-color:color-mix(in srgb, var(--threshold-caution) 80%, transparent); }
    .do-stage:nth-child(3) .do-line { border-left-color:color-mix(in srgb, var(--threshold-muted) 85%, transparent); }
    .do-label { display:block; margin-bottom:3px; color:var(--threshold-muted);
      font:700 12px/1.2 var(--sans); letter-spacing:.05em; text-transform:uppercase; }
    .do-line p { margin:0; font:500 16px/1.27 var(--sans); }
    .do-number { font:700 25px/1.1 var(--display); color:var(--threshold-ink); }
    .do-line strong { font-weight:700; }
    .do-source { margin-top:auto; padding-top:2px; color:var(--threshold-muted); font:600 14px/1.2 var(--sans); }
    .do-source a { color:var(--threshold-ink); text-decoration-color:var(--threshold-signal);
      text-underline-offset:2px; }
    .do-bottom { display:grid; grid-template-columns:.94fr 1.06fr; gap:18px; align-items:stretch; }
    .do-net { padding:11px 14px; border-left:4px solid var(--threshold-caution);
      background:color-mix(in srgb, var(--threshold-caution) 7%, transparent); }
    .do-net strong { display:block; margin-bottom:3px; font:700 17px/1.2 var(--sans); }
    .do-net p { margin:0; font:500 15px/1.25 var(--sans); }
    .do-contract { padding:10px 14px; border:1px solid color-mix(in srgb, var(--threshold-signal) 55%, transparent); }
    .do-contract strong { display:block; margin-bottom:5px; font:700 14px/1.2 var(--sans);
      color:var(--threshold-signal); text-transform:uppercase; letter-spacing:.05em; }
    .do-contract p { margin:0; font:600 14px/1.26 var(--sans); }
    .do-contract span { color:var(--threshold-muted); font-weight:500; }
  `,
  build({ h, hbib }) {
    const line = (label, ...children) => h("div", { class: "do-line" },
      h("span", { class: "do-label" }, label), h("p", {}, ...children));
    const stage = (number, title, scope, ...content) =>
      h("section", { class: "do-stage", "aria-label": `${title}: ${scope}` },
        h("header", { class: "do-stage-head" },
          h("span", { class: "do-step", "aria-hidden": "true" }, number),
          h("div", {}, h("h2", {}, title), h("p", { class: "do-scope" }, scope))),
        h("div", { class: "do-content" }, ...content));
    return {
      group: "landscape",
      notes: "What: Selection systems consume resources before skipped tests can pay back, and dependency tracking can remain in the measured test run.\nWhy: Training, prediction and instrumentation belong in the net-cost account, not outside it.\nWhen: Compare the local end-to-end benefit only after reporting preparation, per-change selection and downstream test time separately.",
      el: h("section", { class: "slide do-slide" },
        h("header", {},
          h("p", { class: "do-kicker" }, "Research landscape · selection overhead"),
          h("h1", {}, "Skipped tests aren’t free to find."),
          h("p", { class: "do-sub" }, "Preparation, prediction and dependency tracking spend time before—or during—the test work they might avoid.")
        ),
        h("div", { class: "do-rail", "aria-label": "Three distinct study scopes, shown as stages in a cost ledger" },
          stage("1", "Collect + learn", "DAILY DATA · BATCH LEARNING",
            line("O365 service · daily preparation",
              "Source-data loaders and test-log analyses run daily; test logs total ",
              h("strong", {}, "1.24 TB"), "."),
            line("Commit-risk model · batch training",
              h("strong", { class: "do-number" }, "16,958 commits"),
              " (about ", h("strong", {}, "36 MB"), ") takes about ",
              h("strong", {}, "10 minutes"), " to train."),
            line("Rule learning · preparation time",
              h("strong", {}, "TestCorr: 4 hours"), " · ",
              h("strong", {}, "RunPred: 1 hour"), "."),
            h("div", { class: "do-source" },
              hbib("fastlane-test-minimization", "FastLane · PDF p. 6"))
          ),
          stage("2", "Predict", "PER-BUILD STAGE · MODEL EXECUTION",
            line("Median model / prediction overhead",
              h("strong", { class: "do-number" }, "11.6 ms")),
            line("Median build duration in the evaluation",
              h("strong", { class: "do-number" }, "441.5 seconds")),
            line("Keep the medians separate",
              "They are separate evaluation medians—not a paired per-build ratio or a guaranteed overhead fraction."),
            h("div", { class: "do-source" },
              hbib("hybridcisave", "HybridCISave · Experiment 3, Table 5"))
          ),
          stage("3", "Track + run", "DYNAMIC FILE DEPENDENCIES",
            line("Instrumentation has a runtime cost",
              "Dynamic dependency tracking can add overhead to the tests it helps select."),
            line("Short-suite counterexample",
              h("strong", { class: "do-number" }, "138%"),
              " of retest-all time in some short-suite cases."),
            line("What that percentage measures",
              "Measured suite time—not a reduction in test count. Net savings can reverse when the suite is short."),
            h("div", { class: "do-source" },
              hbib("dynamic-file-dependencies", "Ekstazi · abstract; Figure 4"))
          )
        ),
        h("footer", { class: "do-bottom" },
          h("div", { class: "do-net" },
            h("strong", {}, "Count the cost before claiming a net saving."),
            h("p", {}, "Avoided test work must outweigh data collection, training, selection and tracking overhead. These three studies are not one combined measurement.")
          ),
          h("div", { class: "do-contract" },
            h("strong", {}, "Proposed measurement contract · not implemented"),
            h("p", {}, "Report data / training overhead · per-PR selection overhead · downstream test time separately. ",
              h("span", {}, "Then compare like-for-like totals against a local baseline."))
          )
        )
      ),
    };
  },
});
