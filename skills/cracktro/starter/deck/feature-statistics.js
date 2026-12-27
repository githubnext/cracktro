window.CracktroDeck.slide({
  id: "feature-statistics",
  css: `
    .ct-statistics { gap: 26px; font-variant-numeric: tabular-nums; }
    .ct-statistics h2 { font-size: 74px; }
    .ct-statistics .cr-head { gap: 10px; }
    .ct-statistics .ct-body { gap: 22px; }
    .ct-stat-preview { position: absolute; left: 420px; top: 350px; width: 820px; height: 330px; opacity: 0; pointer-events: none; }
    .ct-stat-preview text { fill: #f0f6fc; font: 600 30px var(--sans); }
    .ct-stat-board { display: grid; grid-template-columns: 1.2fr 1fr 1fr; gap: 20px; }
    .ct-stat-board article { background: #111a26; border: 1px solid #36465b; border-radius: 22px; padding: 22px 26px;
      display: grid; align-content: space-between; gap: 8px; min-height: 230px; }
    .ct-stat-board article:nth-child(1) { --ink: #65dbff; }
    .ct-stat-board article:nth-child(2) { --ink: #d2a8ff; }
    .ct-stat-board article:nth-child(3) { --ink: #ffca72; }
    .ct-stat-board article:nth-child(4) { --ink: #67edbc; }
    .ct-stat-board small { color: var(--ink); font: 600 19px var(--mono); text-transform: uppercase; letter-spacing: .09em; }
    .ct-stat-board h3 { margin: 0; font: 650 29px/1.12 var(--display); color: #f0f6fc; }
    .ct-stat-board svg { display: block; color: var(--ink); width: 100%; height: 66px; }
    .ct-stat-result { color: var(--ink); font-size: 25px; font-weight: 600; }
    .ct-stat-board .ct-stat-hero { grid-area: 1 / 1 / 3 / 2; padding: 24px 30px; --ink: #ff948a; border-color: var(--ink);
      background: radial-gradient(ellipse at top right, #512336, transparent 75%), #181622; }
    .ct-stat-hero[data-paired=true] { --ink: #5fed83; background: radial-gradient(ellipse at top right, #154c39, transparent 75%), #0c1c21; }
    .ct-stat-hero h3 { font-size: 38px; }
    .ct-stat-hero .ct-stat-result { font: 700 30px/1.1 var(--display); }
    .ct-stat-hero .ct-stat-result strong { display: block; font-size: 72px; letter-spacing: -.04em; }
    .ct-stat-hero p { margin: 0; font-size: 24px; line-height: 1.25; }
    .ct-stat-track { position: relative; height: 22px; background: #ffffff18; border-radius: 6px; }
    .ct-stat-track::after { content: ""; position: absolute; left: 50%; top: -5px; height: 32px; border-left: 2px solid white; }
    .ct-stat-track i { position: absolute; height: 100%; border-radius: inherit; background: var(--ink); }
    @media (prefers-reduced-motion: no-preference) {
      .ct-stat-track i { --cr-tween: left .45s, width .45s, background .45s; }
    }
    .ct-statistics footer { display: flex; align-items: center; gap: 24px; font-size: 26px; }
    .ct-statistics button { cursor: pointer; background: var(--ac); color: #0d1117; font: 600 26px var(--sans);
      border: 2px solid var(--ac); border-radius: 10px; padding: 14px 24px; }
    .ct-statistics button + button { color: inherit; background: transparent; }
    .ct-statistics .ct-stat-hero button { background: transparent; color: white; border-color: var(--ink); }
    .ct-statistics button:focus-visible { outline: 4px solid white; outline-offset: 5px; }
    .ct-statistics button[aria-disabled=true] { opacity: .65; cursor: default; }
  `,
  build: ({ h, s, head, em }) => {
    const checks = [1, 0, 1, 1, 0, 1];
    const mark = { class: "ct-mark-enter", "data-cr-chart-mark": "" };
    /** @typedef {["circle" | "line" | "text", Record<string, string | number>, string?]} PlotMark */
    /** @returns {PlotMark} */
    const dot = (cx, cy, r, fill = "currentColor") => ["circle", { ...mark, cx, cy, r, fill }];
    /** @returns {PlotMark} */
    const line = (x1, y1, x2, y2, stroke = "#52647c", width = 3, attrs = {}) =>
      ["line", { ...attrs, x1, y1, x2, y2, stroke, "stroke-width": width, "stroke-linecap": "round" }];
    const minutes = value => 335 + 72 * value;
    /**
     * @template State
     * @typedef {[string, string, string, (state: State) => string, (state: State) => PlotMark[]]} Question
     */
    /** @type {[
     *   Question<CracktroDeck.Sim.PopulationState>,
     *   Question<CracktroDeck.Sim.InferenceState>,
     *   Question<CracktroDeck.Sim.BayesState>,
     *   Question<CracktroDeck.Sim.RegressionState>,
     *   [string, string, string]
     * ]} */
    const questions = [
      ["Population", "Who reports their wait?", "Fast teams volunteer more often",
        ({ report }) => {
          const [population, sample] = report.estimates;
          return `${sample.estimate.toFixed(1)} h surveyed vs ${population.estimate} h overall`;
        },
        state => state.sample.data.columns[0].values.map((hours, i) =>
          dot(20 + i % 10 * 40, 16 + Math.floor(i / 10) * 32, hours === 2 ? 10 : 14, hours === 2 ? "currentColor" : "#ffca72"))],
      ["Inference", "Does the agent save time?", "Compare eight paired tasks",
        ({ report }) => {
          const { estimate, test } = report.estimates[0];
          return `${estimate.toFixed(1)} min difference · p = ${test.pValue.toFixed(3)}`;
        },
        ({ report }) => {
          const { interval, estimate } = report.estimates[0];
          return [line(8, 32, 392, 32), line(minutes(0), 10, minutes(0), 54, "white"),
            line(minutes(interval.low), 32, minutes(interval.high), 32, "currentColor", 12, mark), dot(minutes(estimate), 32, 11, "white")];
        }],
      ["Bayes", "Red check. Real bug?", "Start with a 1% chance of a bug",
        ({ report, last }) => {
          const posterior = report.estimates.find(result => result.name === "posterior");
          return `${last ? "Fail" : "Pass"} · ${(100 * posterior.estimate).toFixed(1)}% bug risk`;
        },
        state => checks.map((failed, i) => ["text", {
          ...mark, x: 35 + i * 66, y: 49, "text-anchor": "middle", "font-size": 48,
          fill: i >= state.observations ? "#52647c" : failed ? "#ff948a" : "#5fed83",
        }, i >= state.observations ? "·" : failed ? "×" : "✓"])],
      ["Regression", "Can we predict CI time?", "Fit eight builds, test on four",
        ({ scores }) => `${scores.find(score => score.name === "validation").rmse.toFixed(2)} min held-out RMSE`,
        ({ observations }) => [line(10, 62, 390, 2), ...observations.map(({ fitted, residual, split }) =>
          dot(10 + fitted * 19, 62 - (fitted + residual) * 3, split === "train" ? 5 : 8, split === "train" ? "#8293ac" : "currentColor"))]],
      ["Causal", "Does extra review hurt same-day merges?", "Hard PRs get more review"],
    ];
    const readings = questions.map(([, , hint]) => h("div", { class: "ct-stat-result" }, hint));
    readings[4].setAttribute("aria-live", "polite");
    const labels = ["20 survey responses: small dots wait 2 hours, large dots wait 10 hours",
      "95% bootstrap interval for minutes saved or lost, with a white line at zero",
      "CI checks so far: crosses fail, ticks pass", "Predicted vs actual minutes; green dots are held-out builds"];
    const charts = labels.map(label => s("svg", { "data-cr-chart": "", viewBox: "0 0 400 66", role: "img", "aria-label": label }));
    const flip = h("button", { type: "button", "aria-disabled": "true" }, "Replay each PR both ways");
    const bar = h("i", mark);
    const explanation = h("p", {});
    const hero = h("article", { class: "ct-stat-hero", "data-engine": "causal" },
      h("small", {}, "Causal · the reversal"), h("h3", {}, questions[4][1]), readings[4],
      h("div", { class: "ct-stat-track", "data-cr-chart": "", "aria-hidden": "true" }, bar), explanation, flip);
    const advance = h("button", { type: "button", "aria-disabled": "true" }, "Next round");
    const rewind = h("button", { type: "button", "aria-disabled": "true" }, "Replay from start");
    const playback = h("button", { type: "button", "aria-disabled": "true" }, "Pause");
    const status = h("span", { role: "status" }, "Load sim.js to run these examples.");
    const preview = s("svg", {
      class: "ct-stat-preview", viewBox: "0 0 820 330", "aria-hidden": "true",
      "data-cr-preview": "visual",
    },
      s("g", { fill: "none", stroke: "#65dbff", "stroke-width": 7, "stroke-linecap": "round", "stroke-linejoin": "round" },
        s("path", { d: "M410 82 L220 218 M410 82 L600 218 M270 244 H550" }),
        s("path", { d: "M241 212 l-21 6 8-20 M579 212 l21 6-8-20 M533 229 l17 15-17 15" })),
      s("g", { fill: "#111a26", stroke: "#ffca72", "stroke-width": 5 },
        s("rect", { x: 282, y: 8, width: 256, height: 74, rx: 20 }),
        s("rect", { x: 25, y: 218, width: 245, height: 74, rx: 20 }),
        s("rect", { x: 550, y: 218, width: 245, height: 74, rx: 20 })),
      s("text", { x: 410, y: 55, "text-anchor": "middle" }, "Hard PRs"),
      s("text", { x: 147, y: 265, "text-anchor": "middle" }, "Extra review"),
      s("text", { x: 672, y: 265, "text-anchor": "middle" }, "Merge time"));
    const el = h("section", { class: "slide ct features ct-statistics" },
      head("Features · statistics", ["One review workflow, ", em("five questions")],
        "The team wants to cut extra reviews. How would you vote?"),
      preview,
      h("div", { class: "ct-body" },
        h("div", { class: "ct-stat-board" }, ...charts.map((chart, i) =>
          h("article", { "data-engine": questions[i][0].toLowerCase() },
            h("small", {}, questions[i][0]), h("h3", {}, questions[i][1]), chart, readings[i])), hero),
        h("footer", {}, playback, advance, rewind, status)));
    const lesson = "Hard pull requests get extra review more often. The observed same-day merge rate looks worse with extra review, yet assigning each PR both ways in the model shows a benefit. Differences are in percentage points (pp).";
    const { CracktroSim } = window;
    let current, round, playing, paired = false, elapsed = 0, nextRound;
    /** @type {CracktroDeck.Slide & {graph: CracktroDeck.SlideGraph}} */
    const slide = {
      id: "feature-statistics", group: "features", el, steps: () => [0, 0],
      reading: { blocks: [
        { type: "text", text: questions.map(([name, question, hint]) => `${name}: ${question} ${hint}.`).join(" ") },
        { type: "text", text: lesson },
      ] },
      notes: `What: Five statistical workers explore fictional PR reviews. Each round draws 20 survey answers, adds 1,000 paired permutations (agent minus baseline), observes one CI check, tests a new build split and simulates 500 PRs.
Why: ${lesson} Difficulty is the only confounder here. Both review options are possible at each difficulty, and PRs do not affect each other.
When: The six rounds loop at half a second per round unless reduced motion is enabled. Pause for a vote before replaying each PR both ways. Compare the sign of the effect. The survey dots show short and long waits; the interval marks zero in white. With 90% sensitivity and 10% false alarms, the first CI failure raises risk from 1% to only 8.3%. Next round adds an independent pass given bug status. Green dots show held-out builds against perfect prediction.`,
      enter() {
        if (!CracktroSim) return;
        current = null;
        elapsed = 0;
        setPlaying(!window.CracktroDeck.reducedMotion());
        lock(true);
        paired = false;
        round = 0;
        charts.forEach(chart => chart.replaceChildren());
        explanation.textContent = "";
        bar.style.width = "0";
        status.textContent = "Loading simulations...";
        readings.forEach((cell, i) => { cell.textContent = questions[i][2]; });
      },
      leave() { current = null; setPlaying(false); lock(true); },
      graph: { signals: { "round-ms": "t * 1000" } },
      tick(_, frame) {
        elapsed = frame.values["--round-ms"];
        if (!playing) return;
        if (window.CracktroDeck.reducedMotion()) return setPlaying(false);
        if (elapsed >= nextRound) void show(round % checks.length + 1);
      },
    };
    if (!CracktroSim) {
      advance.hidden = rewind.hidden = flip.hidden = playback.hidden = true;
      explanation.textContent = "Compare similar PRs: harder changes attract extra review and take longer to merge.";
      return slide;
    }
    function schedule() {
      nextRound = playing && current && round ? elapsed + 500 : Infinity;
    }
    function setPlaying(active) {
      playing = active;
      playback.textContent = playing ? "Pause" : "Resume";
      status.setAttribute("aria-live", playing ? "off" : "polite");
      readings[4].setAttribute("aria-live", playing ? "off" : "polite");
      schedule();
    }
    function lock(busy, step = 0) {
      playback.setAttribute("aria-disabled", String(busy));
      advance.setAttribute("aria-disabled", String(busy || step === checks.length));
      rewind.setAttribute("aria-disabled", String(busy || step <= 1));
      flip.setAttribute("aria-disabled", String(busy));
    }
    function fail(error) {
      current = null;
      setPlaying(false);
      lock(true);
      status.textContent = `Simulation unavailable: ${error.message}`;
    }
    function render() {
      if (!current || !round) return;
      const frames = current.map(sim => sim.latest());
      if (!frames.every(frame => frame?.position.step === round)) return;
      charts.forEach((chart, i) => {
        const { state } = frames[i];
        readings[i].textContent = questions[i][3](state);
        if (state.report.model) chart.setAttribute("aria-label", `${labels[i]} (${state.report.model.family} regression)`);
        // Each round has the same marks. Update them in place so their entrance runs only once.
        const plot = questions[i][4](state);
        if (!chart.children.length) chart.replaceChildren(...plot.map(args => s(...args)));
        else plot.forEach(([, attrs, text], index) => {
          const node = chart.children[index];
          for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
          if (text !== undefined) node.textContent = text;
        });
      });
      const { report, samples } = frames[4].state;
      const target = paired ? "paired effect" : "association";
      const change = 100 * report.estimates.find(result => result.name === target).estimate;
      hero.setAttribute("data-paired", String(paired));
      readings[4].replaceChildren(h("strong", {}, `${change > 0 ? "+" : ""}${change.toFixed(1)} pp`),
        paired ? "Paired effect" : "Observed gap");
      bar.style.left = `${50 + Math.min(0, change)}%`;
      bar.style.width = `${Math.abs(change)}%`;
      explanation.textContent = paired ? "Same PRs, same difficulty. Extra review helps when we hold the work fixed."
        : `In ${samples} simulated PRs, extra review looks worse. But it gets the harder work.`;
      flip.textContent = paired ? "Show the observed gap" : "Replay each PR both ways";
      status.textContent = `Round ${round} of ${checks.length} · pp = percentage points`;
      lock(false, round);
      schedule();
    }
    async function show(step) {
      const sims = current;
      if (!sims) return;
      nextRound = Infinity;
      lock(true);
      round = 0;
      try {
        await Promise.all(sims.map(sim => sim.seek({ step })));
        if (current !== sims) return;
        round = step;
        render();
      } catch (error) {
        if (current === sims) fail(error);
      }
    }
    playback.addEventListener("click", () => {
      if (playback.getAttribute("aria-disabled") === "false") setPlaying(!playing);
    });
    advance.addEventListener("click", () => {
      if (advance.getAttribute("aria-disabled") === "false") return show(round + 1);
    });
    rewind.addEventListener("click", () => {
      if (rewind.getAttribute("aria-disabled") === "true") return;
      paired = false;
      return show(1);
    });
    flip.addEventListener("click", () => {
      if (flip.getAttribute("aria-disabled") === "true") return;
      paired = !paired;
      render();
    });
    slide.graph.sim = {
      autostart: false,
      sims: {
        population: { ...CracktroSim.population({
          population: { size: 4, data: { columns: [
            { name: "hours", values: [2, 2, 10, 10] }, { name: "response", values: [9, 9, 1, 1] },
          ] } },
          method: "biased", weight: "response", outcome: "hours", count: 20, replacement: true,
        }), seed: 42 },
        inference: { ...CracktroSim.inference({
          method: "paired", a: "baseline", b: "agent", batch: 1000,
          data: { columns: [
            { name: "baseline", values: [12, 19, 15, 10, 13, 20, 18, 11] },
            { name: "agent", values: [10, 16, 11, 8, 10, 18, 14, 12] },
          ] },
        }), seed: 42 },
        bayes: { ...CracktroSim.bayes({
          family: "binary", baseRate: 0.01, sensitivity: 0.9, falsePositive: 0.1,
          column: "failed", data: { columns: [{ name: "failed", values: checks }] },
        }), seed: 42 },
        regression: { ...CracktroSim.regression({
          // Let the worker partition each round from its seeded stream, rather than fixing one holdout.
          predictors: ["tests"], response: "minutes", validation: 4,
          data: { columns: [
            { name: "tests", values: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120] },
            { name: "minutes", values: [4, 7, 5, 9, 7, 10, 12, 10, 14, 12, 17, 15] },
          ] },
        }), seed: 42 },
        causal: { ...CracktroSim.causal({
          batch: 500, treatment: "extra", outcome: "fast", stratum: "hard",
          assumptions: "Only difficulty confounds review and merge. Both reviews are possible, consistent and independent across PRs.",
          nodes: [
            { name: "hard", draw: { kind: "bernoulli", p: 0.5 } },
            { name: "extra", probability: { op: "add", args: [
              { value: 0.1 }, { op: "mul", args: [{ value: 0.8 }, { ref: "hard" }] },
            ] } },
            { name: "fast", probability: { op: "add", args: [
              { op: "sub", args: [{ value: 0.8 }, { op: "mul", args: [{ value: 0.6 }, { ref: "hard" }] }] },
              { op: "mul", args: [{ value: 0.1 }, { ref: "extra" }] },
            ] } },
          ],
        }), seed: 42 },
      },
      ready(workers) {
        const sims = questions.map(([name]) => workers[name.toLowerCase()]);
        const failed = sims.find(sim => sim.status === "FAILED");
        if (failed) return fail(failed.error);
        current = sims;
        sims.forEach(sim => sim.subscribe(({ error }) => {
          if (current !== sims) return;
          if (error) return fail(new Error(error));
          render();
        }));
        return show(1);
      },
    };
    return slide;
  },
});
