window.CracktroDeck.slide({
  id: "reported-denominators",
  scope: true,
  css: `
    .rd-slide { display:grid; grid-template-rows:auto 1fr auto; gap:24px;
      padding:66px 100px 58px; color:var(--threshold-ink); }
    .rd-kicker { margin:0 0 10px; color:var(--threshold-signal); font:700 20px/1.2 var(--sans); text-transform:uppercase; letter-spacing:.09em; }
    .rd-slide h1 { margin:0; font:700 59px/1.08 var(--display); }
    .rd-sub { margin:12px 0 0; color:var(--threshold-muted); font:500 23px/1.3 var(--sans); }
    .rd-grid { display:grid; grid-template-columns:1.12fr .88fr; gap:42px; min-height:0; }
    .rd-panel { border-top:4px solid var(--threshold-signal); padding-top:16px; }
    .rd-panel h2 { margin:0 0 18px; font:700 25px/1.2 var(--sans); }
    .rd-row { display:flex; justify-content:space-between; gap:20px; align-items:baseline;
      border-bottom:1px solid color-mix(in srgb, var(--threshold-muted) 35%, transparent); padding:7px 0;
      font:500 22px/1.2 var(--sans); }
    .rd-row strong { font:700 27px/1.15 var(--sans); white-space:nowrap; }
    .rd-window { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:4px; margin:18px 0 8px; }
    .rd-window span { background:var(--threshold-panel); border-top:3px solid var(--threshold-signal);
      padding:10px 12px; font:700 20px/1.2 var(--sans); }
    .rd-window span:last-child { border-color:var(--threshold-caution); }
    .rd-small { margin:8px 0; color:var(--threshold-muted); font:500 19px/1.3 var(--sans); }
    .rd-result { padding:8px 0 15px; border-bottom:1px solid color-mix(in srgb, var(--threshold-muted) 35%, transparent); }
    .rd-result strong { color:var(--threshold-signal); font:700 46px/1.1 var(--sans); }
    .rd-result span { display:block; font:600 22px/1.25 var(--sans); }
    .rd-warning { margin-top:17px; padding:12px 16px; border-left:4px solid var(--threshold-caution);
      background:var(--threshold-panel); font:500 20px/1.3 var(--sans); }
    .rd-warning strong { color:var(--threshold-ink); }
    .rd-footer { border-top:1px solid color-mix(in srgb, var(--threshold-muted) 40%, transparent);
      padding-top:13px; color:var(--threshold-muted); font:500 19px/1.3 var(--sans); }
  `,
  build({ h }) {
    const row = (label, value) => h("div", { class: "rd-row" }, h("span", {}, label), h("strong", {}, value));
    return {
      group: "fastlane",
      notes: "What: FastLane reports one service's population, chronological split and combined result.\nWhy: The reported pass and fail counts do not reconcile with all runs; the remainder is not an identified outcome category.\nWhen: Separate test-time savings, overall accuracy and the pass baseline before considering the ROC curve.",
      el: h("section", { class: "slide rd-slide" },
        h("header", {},
          h("p", { class: "rd-kicker" }, "FastLane · measurement contract"),
          h("h1", {}, "Read the result inside its population"),
          h("p", { class: "rd-sub" }, "One O365 email/collaboration service · chronological split · not a multi-repository evaluation")
        ),
        h("div", { class: "rd-grid" },
          h("section", { class: "rd-panel", "aria-label": "Population and time window" },
            h("h2", {}, "01  /  Population & window"),
            row("Commits · Jan 2017–Feb 2018", "20,462"),
            row("Test suites / individual tests", "≈1,000 / 74,213"),
            row("Total test runs", "63,377,917"),
            h("div", { class: "rd-window" },
              h("span", {}, "TRAIN · Jan–Dec 2017"),
              h("span", {}, "TEST · Jan–Feb 2018")
            ),
            h("p", { class: "rd-small" }, "Reported setup: PDF p. 6, Table III and data setup."),
            h("div", { class: "rd-warning" },
              h("strong", {}, "Unreconciled remainder · 3,706,836"),
              h("div", {}, "Derived: 63,377,917 − (59,619,979 passed + 51,102 failed)."),
              h("div", {}, "Pass/fail counts exclude other outcomes; the remainder is not assigned to a category.")
            )
          ),
          h("section", { class: "rd-panel", "aria-label": "Reported combined result and metric distinction" },
            h("h2", {}, "02  /  Combined result"),
            h("div", { class: "rd-result" },
              h("strong", {}, "18.04%"),
              h("span", {}, "test-time saved · not deployment wall-clock")
            ),
            h("div", { class: "rd-result" },
              h("strong", {}, "99.99%"),
              h("span", {}, "overall test-outcome accuracy · includes observed outcomes of tests run")
            ),
            h("p", { class: "rd-small" }, "Both numbers reported for three techniques combined · PDF p. 9, Table VIII."),
            h("div", { class: "rd-warning" },
              h("strong", {}, "99.72% is not overall accuracy."),
              h("div", {}, "Reported test pass rate / Ppass(random) baseline · PDF p. 2 and pp. 8–9, Tables VI–VII. Its population is not reconciled with the counts at left.")
            )
          )
        ),
        h("footer", { class: "rd-footer" }, "Author-reported, not independently reproduced. One service and historical split do not establish transfer or a causal safety guarantee.")
      ),
    };
  },
});