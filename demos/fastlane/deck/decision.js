window.CracktroDeck.slide({
  id: "decision",
  scope: true,
  css: `
    .decision-slide { display:grid; grid-template-rows:auto 1fr auto; gap:34px;
      padding:78px 112px 72px; color:var(--threshold-ink); }
    .decision-head { display:flex; justify-content:space-between; align-items:end; gap:40px; }
    .decision-kicker { margin:0 0 12px; color:var(--threshold-signal); font:700 22px/1.2 var(--sans);
      letter-spacing:.09em; text-transform:uppercase; }
    .decision-slide h1 { margin:0; font:700 62px/1.08 var(--display); letter-spacing:-.02em; }
    .decision-delay { flex:none; border-left:3px solid var(--threshold-caution); padding:9px 0 9px 18px;
      color:var(--threshold-muted); font:600 24px/1.3 var(--sans); }
    .decision-options { display:grid; grid-template-columns:1fr 1fr; gap:30px; min-height:0; }
    .decision-case { display:grid; grid-template-rows:auto 1fr; gap:22px; padding:28px 32px;
      border:1px solid color-mix(in srgb, var(--threshold-muted) 34%, transparent);
      border-radius:12px; background:var(--threshold-paper); }
    .decision-case h2 { margin:0; font:700 31px/1.2 var(--display); }
    .decision-case h2 span { display:block; margin-top:7px; color:var(--threshold-muted);
      font:600 16px/1.3 var(--sans); letter-spacing:.07em; text-transform:uppercase; }
    .decision-ledger { display:grid; align-content:center; gap:18px; }
    .decision-entry { display:grid; grid-template-columns:minmax(0, .9fr) 44px minmax(0, 1.1fr);
      align-items:center; gap:12px; }
    .decision-entry .arrow { color:var(--threshold-signal); text-align:center; font:700 28px/1 var(--sans); }
    .decision-cell { min-height:70px; display:flex; flex-direction:column; justify-content:center;
      gap:5px; padding:12px 16px; border:1px solid color-mix(in srgb, var(--threshold-muted) 38%, transparent);
      border-radius:7px; color:var(--threshold-ink); font:650 20px/1.22 var(--sans); }
    .decision-cell small { color:var(--threshold-muted); font:500 15px/1.3 var(--sans); }
    .decision-result { border-color:var(--threshold-signal); }
    .decision-proposal { margin:0; color:var(--threshold-caution); font:700 14px/1.2 var(--sans);
      letter-spacing:.055em; text-transform:uppercase; }
    .decision-rail { padding:14px 16px; border-left:4px solid var(--threshold-caution);
      background:color-mix(in srgb, var(--threshold-caution) 10%, var(--threshold-paper)); }
    .decision-defer { border:1px dashed var(--threshold-caution); }
    .decision-foot { display:grid; grid-template-columns:1fr 1.25fr; gap:36px; align-items:center;
      border-top:1px solid color-mix(in srgb, var(--threshold-muted) 38%, transparent); padding-top:21px; }
    .decision-action { margin:0; color:var(--threshold-muted); font:600 22px/1.3 var(--sans); }
    .decision-question { margin:0; text-align:right; font:700 30px/1.2 var(--display); }
    @media (max-width: 900px) {
      .decision-slide { padding:52px; gap:24px; }
      .decision-slide h1 { font-size:46px; }
      .decision-options { gap:16px; }
      .decision-case { padding:20px; }
      .decision-entry { grid-template-columns:minmax(0, 1fr) 22px minmax(0, 1.15fr); gap:6px; }
      .decision-cell { font-size:16px; padding:10px; }
      .decision-foot { gap:18px; }
      .decision-question { font-size:24px; }
    }
  `,
  build({ h }) {
    return {
      group: "decision",
      notes: "What: A delayed pull request presents an execution choice: run all tests or defer some work.\nWhy: The run-all path is the comparison; a deferred test has no observed pass/fail result, and any mandatory rail is a proposed policy rather than a FastLane feature.\nWhen: Ask the audience to name one non-negotiable test, then carry forward the question of what selection actually decides.",
      el: h("section", { class: "slide decision-slide" },
        h("header", { class: "decision-head" },
          h("div", {},
            h("p", { class: "decision-kicker" }, "Decision · conceptual comparison"),
            h("h1", {}, "A delayed PR: run every suite or defer some work?")
          ),
          h("p", { class: "decision-delay" }, "The clock is already running.")
        ),
        h("div", { class: "decision-options" },
          h("section", { class: "decision-case", "aria-label": "Run all tests comparison" },
            h("h2", {}, "Run all", h("span", {}, "All-tests comparison")),
            h("div", { class: "decision-ledger" },
              h("div", { class: "decision-entry" },
                h("div", { class: "decision-cell" }, "Every test", h("small", {}, "in the suite")),
                h("span", { class: "arrow", "aria-hidden": "true" }, "→"),
                h("div", { class: "decision-cell decision-result" },
                  "Run",
                  h("small", {}, "Each test yields an observed pass or fail.")
                )
              )
            )
          ),
          h("section", { class: "decision-case", "aria-label": "Selective execution with proposed mandatory checks" },
            h("h2", {}, "Defer some work", h("span", {}, "A selector chooses what runs now")),
            h("div", { class: "decision-ledger" },
              h("p", { class: "decision-proposal" }, "Proposed safety policy · not a FastLane feature"),
              h("div", { class: "decision-entry decision-rail" },
                h("div", { class: "decision-cell" }, "Must-run rail", h("small", {}, "Non-negotiable checks")),
                h("span", { class: "arrow", "aria-hidden": "true" }, "→"),
                h("div", { class: "decision-cell decision-result" },
                  "Run outside prediction",
                  h("small", {}, "Then observe the result.")
                )
              ),
              h("div", { class: "decision-entry" },
                h("div", { class: "decision-cell" }, "Other tests", h("small", {}, "Selected to run or defer")),
                h("span", { class: "arrow", "aria-hidden": "true" }, "→"),
                h("div", { class: "decision-cell decision-defer" },
                  "If skipped: no observed pass/fail",
                  h("small", {}, "No verdict was produced for this run.")
                )
              )
            )
          )
        ),
        h("footer", { class: "decision-foot" },
          h("p", { class: "decision-action" }, "Name one test you would never defer."),
          h("p", { class: "decision-question" }, "What decision does the selector actually make?")
        )
      ),
    };
  },
});