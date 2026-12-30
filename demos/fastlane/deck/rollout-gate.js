window.CracktroDeck.slide({
  id: "rollout-gate",
  scope: true,
  css: `
    .rg-slide { display:grid; grid-template-rows:auto 1fr auto auto; gap:22px; padding:60px 100px 52px; color:var(--threshold-ink); }
    .rg-kicker { margin:0 0 8px; color:var(--threshold-signal); font:700 20px/1.2 var(--sans); text-transform:uppercase; letter-spacing:.09em; }
    .rg-slide h1 { margin:0; font:700 56px/1.08 var(--display); }
    .rg-sub { margin:10px 0 0; color:var(--threshold-muted); font:500 24px/1.3 var(--sans); }
    .rg-path { display:grid; grid-template-columns:repeat(4,1fr); gap:22px; align-items:stretch; }
    .rg-stage { display:flex; flex-direction:column; border-top:5px solid var(--threshold-signal); padding:15px 10px 0 0; }
    .rg-stage h2 { margin:0 0 9px; font:700 34px/1.12 var(--display); }
    .rg-stage p { margin:0; font:500 23px/1.3 var(--sans); }
    .rg-stage strong { display:block; margin:20px 0 8px; color:var(--threshold-caution); font:700 19px/1.2 var(--sans); text-transform:uppercase; letter-spacing:.04em; }
    .rg-stage .rg-evidence { color:var(--threshold-muted); font-size:22px; }
    .rg-explore { display:flex; align-items:baseline; gap:20px; border-block:1px solid var(--threshold-muted); padding:13px 0; font:500 23px/1.3 var(--sans); }
    .rg-explore strong { color:var(--threshold-signal); font:700 26px/1.2 var(--display); }
    .rg-stop { margin:0; border-left:5px solid var(--threshold-caution); padding:2px 0 2px 20px; font:500 22px/1.3 var(--sans); }
    .rg-stop strong { color:var(--threshold-caution); }
  `,
  build({ h }) {
    return {
      group: "prototype",
      notes: "What: A proposed reversible path moves from inventory and shadow evaluation to reordering and, only with approval, optional-test deferral.\nWhy: Local evidence and an organization-approved risk budget must precede changes to execution; no universal threshold applies.\nWhen: Stop or roll back on a breached missed-failure guard, drift or telemetry; missing or ambiguous evidence falls back to running tests.",
      el: h("section", { class: "slide rg-slide" },
        h("header", {},
          h("p", { class: "rg-kicker" }, "Prototype · proposed operating path"),
          h("h1", {}, "Graduate only on local evidence"),
          h("p", { class: "rg-sub" }, "A recommendation for gh-aw, not an implemented or validated workflow.")
        ),
        h("div", { class: "rg-path", "aria-label": "Progression from observe to shadow to prioritize to optimize" },
          h("section", { class: "rg-stage" }, h("h2", {}, "Observe →"),
            h("p", {}, "Discover the complete suite and test-result inventory."),
            h("strong", {}, "Before shadow"),
            h("p", { class: "rg-evidence" }, "Capture predictions before outcomes; retain all-tests results.")),
          h("section", { class: "rg-stage" }, h("h2", {}, "Shadow →"),
            h("p", {}, "Evaluate predictions without changing execution."),
            h("strong", {}, "Before prioritizing"),
            h("p", { class: "rg-evidence" }, "Chronological holdout with adequate labels; paired local evidence for missed and unique regressions and net cost.")),
          h("section", { class: "rg-stage" }, h("h2", {}, "Prioritize →"),
            h("p", {}, "Reorder only; still run all tests, including required checks."),
            h("strong", {}, "Before optimizing"),
            h("p", { class: "rg-evidence" }, "Organization-approved risk budget and explicit local approval, grounded in paired evidence.")),
          h("section", { class: "rg-stage" }, h("h2", {}, "Optimize"),
            h("p", {}, "Only this mode may defer optional tests; mandatory checks remain protected."),
            h("strong", {}, "While operating"),
            h("p", { class: "rg-evidence" }, "Randomized audits and an observable kill switch / rollback. Missing, ambiguous or drifted evidence → run all eligible tests." ))
        ),
        h("div", { class: "rg-explore" }, h("strong", {}, "Explore"), h("span", {}, "Isolated, non-gating experiment—not a shortcut through these gates.")),
        h("p", { class: "rg-stop" }, h("strong", {}, "Every gate is reversible. "), "Stop / rollback on a breached missed-failure, drift or telemetry guard. Owners define thresholds for their context; none applies universally.")
      ),
    };
  },
});