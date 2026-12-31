window.CracktroDeck.slide({
  id: "units-and-costs",
  scope: true,
  graph: {
    signals: {
      c1: { duration: 320, bezier: [0, 0, .58, 1] },
      c2: { delay: 150, duration: 320, bezier: [0, 0, .58, 1] },
      c3: { delay: 300, duration: 320, bezier: [0, 0, .58, 1] },
      c4: { delay: 450, duration: 320, bezier: [0, 0, .58, 1] },
      c5: { delay: 660, duration: 320, bezier: [0, 0, .58, 1] },
      c6: { delay: 810, duration: 320, bezier: [0, 0, .58, 1] },
      c7: { delay: 960, duration: 320, bezier: [0, 0, .58, 1] },
      c8: { delay: 1110, duration: 320, bezier: [0, 0, .58, 1] },
    },
  },
  css: `
    .uc-slide { display:grid; grid-template-rows:auto 1fr auto; gap:18px;
      padding:48px 80px 38px; color:var(--threshold-ink); }
    .uc-kicker { margin:0 0 7px; color:var(--threshold-signal); font:700 17px/1.2 var(--sans);
      text-transform:uppercase; letter-spacing:.09em; }
    .uc-slide h1 { margin:0; font:700 48px/1.08 var(--display); }
    .uc-sub { margin:8px 0 0; color:var(--threshold-muted); font:500 19px/1.25 var(--sans); }
    .uc-columns { display:grid; grid-template-columns:1fr 1fr; gap:28px; min-height:0; }
    .uc-column { display:grid; grid-template-rows:auto repeat(4, minmax(0, 1fr)); gap:9px; min-height:0; }
    .uc-column h2 { margin:0; color:var(--threshold-muted); font:700 15px/1.2 var(--sans);
      text-transform:uppercase; letter-spacing:.08em; }
    .uc-card { min-width:0; border-top:2px solid color-mix(in srgb, var(--threshold-signal) 70%, transparent);
      padding:7px 10px 5px; background:color-mix(in srgb, var(--threshold-signal) 5%, transparent); }
    .uc-column:last-child .uc-card { border-color:color-mix(in srgb, var(--threshold-caution) 75%, transparent);
      background:color-mix(in srgb, var(--threshold-caution) 5%, transparent); }
    .uc-card h3 { margin:0 0 4px; display:flex; align-items:baseline; gap:9px;
      font:700 16px/1.2 var(--sans); }
    .uc-unit { color:var(--threshold-signal); font:700 12px/1.2 var(--sans);
      letter-spacing:.06em; text-transform:uppercase; }
    .uc-column:last-child .uc-unit { color:var(--threshold-caution); }
    .uc-card p { margin:0; font:500 15.5px/1.25 var(--sans); }
    .uc-card a { color:var(--threshold-ink); text-decoration-color:var(--threshold-signal);
      text-decoration-thickness:1px; text-underline-offset:2px; }
    .uc-card em { color:var(--threshold-muted); font-style:normal; }
    .slide.active .uc-card.uc-motion { opacity:calc(.45 + .55 * var(--uc-p, 1)); transform:translateY(calc(8px * (1 - var(--uc-p, 1)))); }
    .slide.active .uc-column:first-child .uc-card:nth-of-type(1) { --uc-p:var(--c1, 1); }
    .slide.active .uc-column:first-child .uc-card:nth-of-type(2) { --uc-p:var(--c2, 1); }
    .slide.active .uc-column:first-child .uc-card:nth-of-type(3) { --uc-p:var(--c3, 1); }
    .slide.active .uc-column:first-child .uc-card:nth-of-type(4) { --uc-p:var(--c4, 1); }
    .slide.active .uc-column:last-child .uc-card:nth-of-type(1) { --uc-p:var(--c5, 1); }
    .slide.active .uc-column:last-child .uc-card:nth-of-type(2) { --uc-p:var(--c6, 1); }
    .slide.active .uc-column:last-child .uc-card:nth-of-type(3) { --uc-p:var(--c7, 1); }
    .slide.active .uc-column:last-child .uc-card:nth-of-type(4) { --uc-p:var(--c8, 1); }
    :is(html.motion-off,.cr-still,.still,.motion-off) .slide.active .uc-card.uc-motion,
    .slide.active:is(.cr-still,.still,.motion-off) .uc-card.uc-motion {
      opacity:1; transform:none;
    }
    @media (prefers-reduced-motion:reduce) {
      .slide.active .uc-card.uc-motion { opacity:1; transform:none; }
    }
    .uc-footer { border-top:1px solid color-mix(in srgb, var(--threshold-muted) 40%, transparent);
      padding-top:9px; color:var(--threshold-muted); font:500 15.5px/1.25 var(--sans); }
    .uc-footer strong { color:var(--threshold-ink); }
  `,
  build({ h, hbib }) {
    const card = (unit, ref, paper, result, caveat) => h("article", { class: "uc-card uc-motion" },
      h("h3", {}, h("span", { class: "uc-unit" }, unit), hbib(ref, paper)),
      h("p", {}, result, h("br"), h("em", {}, caveat)));
    const column = (title, ...cards) => h("section", { class: "uc-column" },
      h("h2", {}, title), ...cards);
    return {
      group: "landscape",
      notes: "What: Published studies quantify different kinds of cost and work, each against its own baseline.\nWhy: A percentage without its unit and denominator cannot tell gh-aw what to optimize.\nWhen: Choose a local cost measure before comparing selection approaches.",
      el: h("section", { class: "slide uc-slide" },
        h("header", {},
          h("p", { class: "uc-kicker" }, "Research landscape · measurement units"),
          h("h1", {}, "What did each study save?"),
          h("p", { class: "uc-sub" }, "Keep each paper’s unit, baseline and caveat attached; these are not one scale.")
        ),
        h("div", { class: "uc-columns" },
          column("Time and duration",
            card("Compute time", "data-driven-test-selection", "Data-driven · 2021",
              "15–30% compute-time saved.",
              "COGS uses VM specifications and suite time—not necessarily developer PR turnaround."),
            card("Test / pipeline time", "targeted-test-selection-ci", "T-TS · 2025",
              "At 15% selected: test 34.0 / 202 min (5.9×); pipeline 36.2 / 202 min (5.6×).",
              "Separate units; one author-reported live month at T-Bank, not a general guarantee."),
            card("Build duration", "hybridcisave", "HybridCISave · 2023",
              "14% median saved build duration; 100% median observed build failures.",
              "100 projects, project-wise 10-fold CV; medians are not per-project guarantees."),
            card("Testing time", "dynamic-file-dependencies", "Ekstazi · 2015",
              "32% average end-to-end reduction; 54% for longer suites.",
              "Some short suites reached 138% of retest-all time; this is time, not test count.")
          ),
          column("Counts and non-cost signals",
            card("Executions", "testing-less-without-sacrificing-quality", "THEO · 2015",
              "Up to 50% fewer test executions in historical simulation.",
              "Three Microsoft products; fewer executions do not imply runtime savings."),
            card("Test tasks", "firefox-machine-learning-testing", "Firefox · 2020",
              "70% fewer tasks vs prior integration-branch selection; nearly 99% vs hypothetical no-selection.",
              "Different task-count baselines—not runtime or regression-recall results."),
            card("Candidate budget", "regression-test-selection-at-scale", "Google RTS · 2026",
              "Top 2,000 of ~220,000 candidates (~0.9%) caught a failing test in 40% of breaking commits.",
              "Historical result; candidate share and commit catch are not compute savings."),
            card("Ranking score", "predictive-test-optimization", "CoEvo · 2026",
              "APFD 0.88 is a test-ordering score, not a resource-saving percentage.",
              "Three projects; assumes one equally severe fault per failing test.")
          )
        ),
        h("footer", { class: "uc-footer" },
          h("strong", {}, "Proposal—not implemented: "),
          "measure runner compute, build/pipeline wall-clock, test execution time, execution count and task count separately. Which local cost matters?"
        )
      ),
    };
  },
});