window.CracktroDeck.slide({
  id: "contracts-history",
  scope: true,
  css: `
    .ch-slide { display:grid; grid-template-rows:auto 1fr auto; gap:20px;
      padding:54px 90px 48px; color:var(--threshold-ink); }
    .ch-kicker { margin:0 0 8px; color:var(--threshold-signal); font:700 19px/1.2 var(--sans); text-transform:uppercase; letter-spacing:.09em; }
    .ch-slide h1 { margin:0; font:700 56px/1.08 var(--display); }
    .ch-sub { margin:10px 0 0; color:var(--threshold-muted); font:500 22px/1.25 var(--sans); }
    .ch-grid { display:grid; grid-template-columns:1fr 1fr; grid-template-rows:1fr 1fr; gap:20px 38px; min-height:0; }
    .ch-mode { border-top:4px solid var(--threshold-signal); padding-top:10px; min-width:0; }
    .ch-mode:nth-child(2), .ch-mode:nth-child(3) { border-color:var(--threshold-caution); }
    .ch-mode h2 { margin:0 0 6px; font:700 22px/1.2 var(--sans); }
    .ch-row { display:grid; grid-template-columns:225px 1fr; gap:15px; padding:7px 0;
      border-bottom:1px solid color-mix(in srgb, var(--threshold-muted) 30%, transparent);
      font:500 19px/1.22 var(--sans); }
    .ch-row strong { font-weight:700; }
    .ch-row a { color:var(--threshold-ink); text-decoration-color:var(--threshold-signal); text-underline-offset:3px; }
    .ch-footer { border-top:1px solid color-mix(in srgb, var(--threshold-muted) 40%, transparent);
      padding-top:12px; color:var(--threshold-muted); font:500 18px/1.25 var(--sans); }
    .ch-footer strong { color:var(--threshold-ink); }
  `,
  build({ h, hbib }) {
    const row = (ref, name, scope) => h("div", { class: "ch-row" },
      h("strong", {}, hbib(ref, name)), h("span", {}, scope));
    const mode = (title, ...rows) => h("section", { class: "ch-mode" },
      h("h2", {}, title), ...rows);
    return {
      group: "landscape",
      notes: "What: Studies use live operation, chronological holdouts, historical replay and cross-project evaluations with distinct scopes.\nWhy: A percentage from one window or population is not a leaderboard entry against another; none is independently reproduced here.\nWhen: Compare evaluation contracts before examining labels, costs or dependency overhead.",
      el: h("section", { class: "slide ch-slide" },
        h("header", {},
          h("p", { class: "ch-kicker" }, "Research landscape · evaluation contracts"),
          h("h1", {}, "Different windows, not a leaderboard"),
          h("p", { class: "ch-sub" }, "Read each result in its own population and evidence mode; grouped rows do not share a protocol.")
        ),
        h("div", { class: "ch-grid" },
          mode("01 / Live & operational",
            row("targeted-test-selection-ci", "T-TS · 2025", "One month live at T-Bank; separate offline evaluation."),
            row("firefox-machine-learning-testing", "Firefox · 2020", "Operational engineering report; task-count reductions, not runtime or regression recall.")
          ),
          mode("02 / Chronological holdouts",
            row("fastlane-test-minimization", "FastLane · 2019", "One O365 service; train Jan–Dec 2017, test Jan–Feb 2018."),
            row("predictive-test-optimization", "CoEvo · 2026", "Three projects; temporal 80/10/10 split."),
            row("regression-test-selection-at-scale", "Google RTS · 2026", "10 libraries, 10 months historical; 70/15/15 chronological split. Not live recall.")
          ),
          mode("03 / Historical replay & experiment",
            row("transition-based-selection-google", "Transitions · 2019", "One-month historical simulation at Google."),
            row("testing-less-without-sacrificing-quality", "THEO · 2015", "Historical simulation across three Microsoft products."),
            row("dynamic-file-dependencies", "Ekstazi · 2015", "615 revisions across 32 open-source Java projects.")
          ),
          mode("04 / Cross-project studies",
            row("data-driven-test-selection", "Data-driven · 2021", "22 large Microsoft repositories; a distinct multi-repository case study, not a FastLane reproduction."),
            row("hybridcisave", "HybridCISave · 2023", "100 projects; project-wise 10-fold cross-validation.")
          )
        ),
        h("footer", { class: "ch-footer" },
          h("strong", {}, "Scope before scores. "), "These are author-reported settings, not comparable leaderboard entries. Several added full texts were inaccessible; indexed excerpts/sections were checked. No independent reproduction."
        )
      ),
    };
  },
});
