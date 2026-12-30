window.CracktroDeck.slide({
  id: "labels-and-ground-truth",
  scope: true,
  css: `
    .lg-slide { display:grid; grid-template-rows:auto 1fr auto; gap:22px; padding:56px 90px 48px; color:var(--threshold-ink); }
    .lg-kicker { margin:0 0 8px; color:var(--threshold-signal); font:700 19px/1.2 var(--sans); text-transform:uppercase; letter-spacing:.09em; }
    .lg-slide h1 { margin:0; font:700 57px/1.08 var(--display); }
    .lg-sub { margin:10px 0 0; color:var(--threshold-muted); font:500 22px/1.25 var(--sans); }
    .lg-grid { display:grid; grid-template-columns:.87fr 1.13fr; gap:42px; min-height:0; }
    .lg-panel { border-top:4px solid var(--threshold-signal); padding-top:14px; min-width:0; }
    .lg-panel:last-child { border-color:var(--threshold-caution); }
    .lg-panel h2 { margin:0 0 14px; font:700 26px/1.2 var(--sans); }
    .lg-panel p { margin:10px 0; font:500 22px/1.3 var(--sans); }
    .lg-pair { display:flex; align-items:center; gap:12px; margin:21px 0; font:700 22px/1.2 var(--sans); }
    .lg-pair span { padding:15px; background:var(--threshold-panel); border-bottom:3px solid var(--threshold-signal); }
    .lg-pair b { color:var(--threshold-signal); font-size:29px; }
    .lg-note { padding:14px 16px; background:var(--threshold-panel); border-left:4px solid var(--threshold-caution); }
    .lg-note strong { display:block; font:700 23px/1.2 var(--sans); }
    .lg-note p { font-size:20px; }
    .lg-row { border-bottom:1px solid color-mix(in srgb, var(--threshold-muted) 35%, transparent); padding:11px 0; }
    .lg-row h3 { margin:0 0 4px; font:700 22px/1.2 var(--sans); }
    .lg-row p { margin:0; font:500 20px/1.28 var(--sans); }
    .lg-slide a { color:var(--threshold-ink); text-decoration-color:var(--threshold-signal); text-underline-offset:3px; }
    .lg-footer { border-top:1px solid color-mix(in srgb, var(--threshold-muted) 40%, transparent); padding-top:12px; color:var(--threshold-muted); font:500 18px/1.25 var(--sans); }
  `,
  build({ h, hbib }) {
    return {
      group: "landscape",
      notes: "What: CoEvo trains on co-change pairs but evaluates with failure outcomes; other studies count caught failures at different units.\nWhy: Cold-start training does not validate a selector without failures, and APFD is a ranking score, not recall.\nWhen: Read the denominator and evaluation mode before comparing reported results.",
      el: h("section", { class: "slide lg-slide" },
        h("header", {},
          h("p", { class: "lg-kicker" }, "Research landscape · labels & outcomes"),
          h("h1", {}, "Train on co-change. Grade on failures."),
          h("p", { class: "lg-sub" }, "The signal that teaches a ranker is not necessarily the ground truth that evaluates it.")
        ),
        h("div", { class: "lg-grid" },
          h("section", { class: "lg-panel", "aria-label": "Training signals" },
            h("h2", {}, "01 / What trains the ranker?"),
            h("p", {}, hbib("predictive-test-optimization", "CoEvo · 2026"), " uses Git co-evolution, not historical test-failure labels."),
            h("div", { class: "lg-pair", "aria-label": "Source file changes together with test" },
              h("span", {}, "Source file changes"), h("b", { "aria-hidden": "true" }, "↔"), h("span", {}, "Test changes")),
            h("p", {}, "Co-change pairs supply training labels for ranking tests against changes."),
            h("div", { class: "lg-note" },
              h("strong", {}, "Cold-start training ≠ validation"),
              h("p", {}, "The three-project evaluation uses failure outcomes and a temporal 80 / 10 / 10 split."),
              h("p", {}, "Reported APFD 0.88 is a ranking score, not 88% recall; it assumes one equally severe fault per failing test.")
            )
          ),
          h("section", { class: "lg-panel", "aria-label": "Evaluation outcomes and denominators" },
            h("h2", {}, "02 / What grades it? Actual failures"),
            h("div", { class: "lg-row" },
              h("h3", {}, "Failing TESTS · ", hbib("targeted-test-selection-ci", "T-TS · 2025")),
              h("p", {}, "One-month live study: Table VI reports 95% failing-test recall at 15% selection. Abstract: “over 95%”; 97% is a separate offline result.")
            ),
            h("div", { class: "lg-row" },
              h("h3", {}, "Failed TEST SESSIONS · ", hbib("data-driven-test-selection", "Microsoft · 2021")),
              h("p", {}, "≈99% session recall: catches at least one failing test entity in a failed session, not all failing tests or field bugs. Study of 22 repositories.")
            ),
            h("div", { class: "lg-row" },
              h("h3", {}, "Breaking COMMITS · ", hbib("regression-test-selection-at-scale", "Google RTS · 2026")),
              h("p", {}, "Historical: top 2,000 of ≈220,000 candidates catch a failing test in 40% of breaking commits. Ten libraries, ten months; not live recall or test recall.")
            )
          )
        ),
        h("footer", { class: "lg-footer" }, "Author-reported, not independently reproduced. Different units and populations are not a leaderboard; some full texts were inaccessible. See Reading for scope and limitations.")
      ),
    };
  },
});