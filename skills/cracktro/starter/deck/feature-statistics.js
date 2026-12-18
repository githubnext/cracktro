window.CracktroDeck.slide({
  id: "feature-statistics",
  css: `
    .ct-statistics table { width: 100%; border-collapse: collapse; font-size: 28px; text-align: left; }
    .ct-statistics th, .ct-statistics td { padding: 17px 12px; border-bottom: 1px solid #30363d; }
    .ct-statistics th { color: var(--ac); font: 500 24px var(--mono); }
    .ct-statistics td:last-child { text-align: right; font-variant-numeric: tabular-nums; width: 40%; }
    .ct-statistics footer { display: flex; align-items: center; gap: 24px; font-size: 26px; }
    .ct-statistics button { cursor: pointer; background: var(--ac); color: #0d1117; font: 600 26px var(--sans);
      border: 2px solid var(--ac); border-radius: 10px; padding: 14px 24px; }
    .ct-statistics button + button { color: inherit; background: transparent; }
    .ct-statistics button:focus-visible { outline: 4px solid white; outline-offset: 5px; }
    .ct-statistics button[aria-disabled=true] { opacity: .65; cursor: default; }
  `,
  build: ({ h, head, em }) => {
    const points = result => `${(100 * result.estimate).toFixed(1)} pp`;
    const questions = [
      ["Population", "Who answers the wait-time survey?", "Fast teams volunteer more often",
        s => `${s.sampleMean.toFixed(1)} h surveyed vs ${s.populationMean} h overall`],
      ["Inference", "Does the review agent save time?", "Compare eight paired tasks",
        s => `${s.result.estimate.toFixed(1)} min difference · p = ${s.pValue.toFixed(3)}`],
      ["Bayes", "Does a failed check mean a bug?", "Start with a 1% chance of a bug",
        s => `${s.last ? "Fail" : "Pass"} · ${(100 * s.posterior.estimate).toFixed(1)}% bug risk`],
      ["Regression", "How well can we predict CI time?", "Fit eight builds, test on four",
        s => `${s.scores[1].rmse.toFixed(2)} min held-out RMSE`],
      ["Causal", "Does extra review help PRs merge today?", "Hard PRs get more review",
        s => `${points(s.groups[0].association)} observed vs ${points(s.groups[0].effect)} if assigned`],
    ];
    const readings = questions.map(([, , hint]) => h("td", {}, hint));
    const advance = h("button", { type: "button", "aria-disabled": "true" }, "Next round");
    const rewind = h("button", { type: "button", "aria-disabled": "true" }, "Replay from start");
    const status = h("span", { role: "status" }, "Load sim.js to run these examples.");
    const el = h("section", { class: "slide ct features ct-statistics" },
      head("Features · statistics", ["One review workflow, ", em("five questions")],
        "Each round runs five independent experiments on fictional pull requests. Watch the last row for a reversal."),
      h("div", { class: "ct-body" },
        h("table", { "aria-label": "Statistical simulators and their results" },
          h("tbody", {}, ...questions.map(([name, question], i) =>
            h("tr", { "data-engine": name.toLowerCase() }, h("th", { scope: "row" }, name), h("td", {}, question), readings[i])))),
        h("footer", {}, advance, rewind, status)));
    const lesson = "Hard pull requests get extra review more often. The observed same-day merge rate looks worse with extra review, yet assigning each PR both ways in the model shows a benefit. Differences are in percentage points (pp).";
    const checks = [1, 0, 1, 1, 0, 1];
    const { CracktroSim } = window;
    let current, round;
    const slide = {
      id: "feature-statistics", group: "features", el, steps: () => [0],
      reading: { blocks: [
        { type: "text", text: questions.map(([name, question, hint]) => `${name}: ${question} ${hint}.`).join(" ") },
        { type: "text", text: lesson },
      ] },
      notes: `What: Five statistical workers explore fictional PR reviews. Each round draws 20 survey answers, adds 1,000 paired permutations (agent minus baseline), observes one CI check, tests a new build split and simulates 500 PRs.
Why: ${lesson} Difficulty is the only confounder here. Both review options are possible at each difficulty, and PRs do not affect each other.
When: Predict the first failure's meaning. With 90% sensitivity and 10% false alarms, risk rises from 1% to only 8.3%. Next round adds an independent pass given bug status. Compare prediction error (root mean squared error) with the causal question, then replay the six rounds.`,
      enter() {
        if (!CracktroSim) return;
        lock(true);
        status.textContent = "Loading simulations...";
        readings.forEach((cell, i) => { cell.textContent = questions[i][2]; });
      },
      leave() { current = null; lock(true); },
    };
    if (!CracktroSim) {
      advance.hidden = rewind.hidden = true;
      return slide;
    }
    function lock(busy, step = 0) {
      advance.setAttribute("aria-disabled", String(busy || step === checks.length));
      rewind.setAttribute("aria-disabled", String(busy || step <= 1));
    }
    function fail(error) {
      current = null;
      lock(true);
      status.textContent = `Simulation unavailable: ${error.message}`;
    }
    function render() {
      if (!current || !round) return;
      const frames = current.map(sim => sim.latest());
      if (!frames.every(frame => frame?.position.step === round)) return;
      readings.forEach((cell, i) => { cell.textContent = questions[i][3](frames[i].state); });
      status.textContent = `Round ${round} of ${checks.length} · pp = percentage points`;
      lock(false, round);
    }
    async function show(step) {
      const sims = current;
      if (!sims) return;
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
    advance.addEventListener("click", () => {
      if (advance.getAttribute("aria-disabled") === "false") return show(round + 1);
    });
    rewind.addEventListener("click", () => {
      if (rewind.getAttribute("aria-disabled") === "false") return show(1);
    });
    return CracktroSim.attach(slide, {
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
    });
  },
});
