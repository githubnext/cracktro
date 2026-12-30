import { summarizePairedRuns } from "../sim/experiments.mjs";

export const seeds = Object.freeze([41, 42, 43, 44, 45, 46, 47, 48]);
export const horizon = 72;
export const bootstrapOptions = Object.freeze({ seed: 29, resamples: 2000, confidence: 0.95 });

export function summarizeOutcomes(runs) {
  return Object.fromEntries(["breakbulk", "container"].map(mode => {
    const states = runs.map(run => run[mode]);
    if (!states.length || states.some(state =>
      !Number.isFinite(state?.laborHours) || !Number.isFinite(state?.departed) ||
      !Number.isFinite(state?.meanTurnaround) || !Number.isInteger(state?.completedVessels) ||
      state.completedVessels < 0)) throw new Error(`Missing ${mode} outcome values`);
    const mean = (items, key) => items.reduce((sum, item) => sum + item[key], 0) / items.length;
    const completed = states.filter(state => state.completedVessels > 0);
    return [mode, {
      laborHours: mean(states, "laborHours"),
      departed: mean(states, "departed"),
      meanTurnaround: completed.length ? mean(completed, "meanTurnaround") : null,
      turnaroundRuns: completed.length,
    }];
  }));
}

export function experimentSpecs(model) {
  return Object.fromEntries(seeds.flatMap(seed => ["breakbulk", "container"].map(mode => [
    `${mode}-${seed}`,
    {
      model, seed,
      config: { mode, demand: 10, gateDemand: 20, horizon, railShare: 0.5,
        cranes: 3, berths: 2, yardCapacity: 30 },
    },
  ])));
}

// Wait for every operation to settle before allowing reset or another run.
async function all(operations) {
  const results = await Promise.allSettled(operations);
  const failure = results.find(result => result.status === "rejected");
  if (failure) throw failure.reason;
}

export async function runExperiment(handles, resources) {
  const workers = Object.values(handles);
  await all(workers.map(worker => worker.reset()));
  await all(workers.map(worker => worker.input(resources)));
  await all(workers.map(worker => worker.seek({ time: horizon })));
  const runs = seeds.map(seed => {
    const result = { seed };
    for (const mode of ["breakbulk", "container"]) {
      const snapshot = handles[`${mode}-${seed}`].latest();
      if (snapshot?.position?.time !== horizon || !Number.isFinite(snapshot.state?.handlingMoves)) {
        throw new Error(`Missing completed ${mode} snapshot for seed ${seed}`);
      }
      result[mode] = snapshot.state;
    }
    return result;
  });
  return { runs, summary: summarizePairedRuns(runs, "handlingMoves", "lower", bootstrapOptions), outcomes: summarizeOutcomes(runs) };
}

window.CracktroDeck.slide({
  id: "paired-experiment",
  scope: true,
  css: `
    .paired-experiment h1 { max-width: none; font-size: 68px; }
    .paired-experiment .paired-content {
      grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr) minmax(300px, .8fr);
      gap: 24px;
    }
    .paired-experiment .paired-results,
    .paired-experiment .paired-findings {
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .paired-experiment .paired-results .cr-synthetic { align-self: flex-start; }
    .paired-experiment .paired-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 17px;
      font-variant-numeric: tabular-nums;
    }
    .paired-experiment .paired-table th,
    .paired-experiment .paired-table td {
      padding: 3px 8px;
      border-bottom: 1px solid var(--rule);
      text-align: right;
    }
    .slide.containerization.paired-experiment { --beat: var(--enter, 1); }
    .slide.containerization.paired-experiment[data-motion-beat="1"] { --beat: var(--reveal-1, 1); }
    .slide.containerization.paired-experiment[data-motion-beat="2"] { --beat: var(--reveal-2, 1); }
    .slide.containerization.paired-experiment[data-motion-beat="3"] { --beat: var(--reveal-3, 1); }
    .paired-experiment .paired-table th:first-child,
    .paired-experiment .paired-table td:first-child { text-align: left; }
    .paired-experiment .paired-table tbody td:last-child {
      opacity: calc(0.35 + 0.65 * var(--beat, 1));
      transform: translateX(calc((1 - var(--beat, 1)) * 8px));
    }
    .paired-experiment .paired-table th { color: var(--signal); }
    .paired-experiment .paired-summary { color: var(--paper); font-size: 19px; }
    .paired-experiment .paired-outcomes { color: var(--steel); font-size: 16px; }
    .paired-experiment .paired-prediction,
    .paired-experiment .paired-resources { display: grid; gap: 7px; }
    .paired-experiment .paired-prediction { grid-template-columns: 1fr 1fr; }
    .paired-experiment .paired-prediction h2,
    .paired-experiment .paired-resources h2 {
      grid-column: 1 / -1;
      font-size: 29px;
    }
    .paired-experiment .paired-prediction button { font-size: 17px; }
    .paired-experiment .paired-resource {
      display: grid;
      grid-template-columns: 120px minmax(0, 1fr) 48px;
      align-items: center;
      gap: 8px;
      color: var(--steel);
      font-size: 17px;
    }
    .paired-experiment .paired-resource input { width: 100%; accent-color: var(--cargo); }
    .paired-experiment .paired-actions { display: flex; gap: 8px; }
    .paired-experiment .paired-actions button { font-size: 18px; }
    .paired-experiment .paired-limits { color: var(--muted); font-size: 15px; line-height: 1.25; }
    .paired-experiment .paired-findings .cr-evidence { font-size: 16px; }
    @media (max-width: 850px) {
      .paired-experiment h1 { font-size: 58px; }
      .paired-experiment .paired-content {
        grid-template-columns: 1fr;
        grid-template-rows: auto auto auto;
        overflow-y: auto;
      }
    }
  `,
  build({ h }) {
    const model = new URL("../sim/terminal.js", import.meta.url).href;
    const status = h("p", { class: "cr-status", role: "status", "aria-live": "polite", "aria-atomic": "true" },
      "Loading terminal workers…");
    const predictionButtons = ["breakbulk", "container"].map(mode => h("button", {
      type: "button", "data-prediction": mode, "aria-pressed": "false",
    }, mode === "breakbulk" ? "Breakbulk" : "Container"));
    const resource = {
      cranes: h("input", { type: "range", min: "1", max: "8", step: "1", value: "3", "aria-label": "Cranes for both modes" }),
      berths: h("input", { type: "range", min: "1", max: "8", step: "1", value: "2", "aria-label": "Berths for both modes" }),
      yardCapacity: h("input", { type: "range", min: "10", max: "100", step: "10", value: "30", "aria-label": "Yard capacity for both modes" }),
    };
    const resourceValues = {
      cranes: h("output", {}, "3"), berths: h("output", {}, "2"), yardCapacity: h("output", {}, "30"),
    };
    const resourceRows = [["cranes", "Cranes"], ["berths", "Berths"], ["yardCapacity", "Yard units"]]
      .map(([key, label]) => h("label", { class: "paired-resource" },
        h("span", {}, label), resource[key], resourceValues[key]));
    const run = h("button", { type: "button", disabled: true }, "Run 8 pairs");
    const reset = h("button", { type: "button", disabled: true }, "Reset");
    const replay = h("button", { type: "button", disabled: true }, "Replay");
    const values = seeds.map(() => [h("td", {}, "—"), h("td", {}, "—"), h("td", {}, "—")]);
    const summary = h("p", { class: "paired-summary" }, "Run the experiment to see the mean paired difference and interval.");
    const outcomeReadouts = Object.fromEntries(["breakbulk", "container"].map(mode =>
      [mode, h("p", { class: "paired-outcomes" }, `${mode}: —`)]));
    const table = h("table", { class: "paired-table" },
      h("caption", {}, "Synthetic handling moves by matched seed"),
      h("thead", {}, h("tr", {}, ...["Seed", "Breakbulk", "Container", "Difference¹"].map(label => h("th", { scope: "col" }, label)))),
      h("tbody", {}, ...seeds.map((seed, index) => h("tr", {},
        h("th", { scope: "row" }, String(seed)), ...values[index]))));

    const el = h("section", { class: "slide containerization paired-experiment" },
      h("header", {},
        h("p", { class: "cr-kicker" }, "MATCHED SYNTHETIC EXPERIMENT"),
        h("h1", {}, "Same cargo, eight paired contrasts"),
        h("p", { class: "cr-lead" }, "Predict which mode will have fewer handling moves. Set identical resources and compare eight matched demand traces.")),
      h("div", { class: "cr-content paired-content" },
        h("div", { class: "paired-results" },
          h("span", { class: "cr-synthetic" }, "SYNTHETIC · UNCALIBRATED MODEL OUTPUT"),
          table),
        h("div", { class: "paired-findings" },
          summary, outcomeReadouts.breakbulk, outcomeReadouts.container,
          h("p", { class: "paired-limits" }, "Other outcomes are mean per run. Turnaround averages each run’s mean for completed vessels only; runs with none are excluded. Departures are cargo units over 72 simulated hours."),
          h("p", { class: "paired-limits" }, "¹ Breakbulk minus container moves; positive favors fewer container moves. Differences compare work completed by the horizon, not equal amounts of completed cargo. The 95% paired bootstrap interval describes model-run variability, not empirical uncertainty or a causal estimate."),
          h("p", { class: "paired-limits" }, "Handling-cost estimates and separately measured loading/unloading times are unavailable."),
          h("a", { class: "cr-evidence", href: "./sim/README.md" }, "Terminal model specification and limitations"),
          h("p", { class: "paired-limits" },
            "Historical context only — ",
            h("a", {
              href: "https://researchrepository.ilo.org/esploro/outputs/journalArticle/Longshoremen-and-the-modernisation-of-cargo/995274990002676",
            }, "Goldberg (1973), pp. 253–279"),
            " is qualitative labor-history context, not a model parameter or calibration; page-level claim review is pending.")),
        h("section", { class: "cr-controls" },
          h("div", { class: "paired-prediction" }, h("h2", {}, "1 · Predict fewer moves"), ...predictionButtons),
          h("div", { class: "paired-resources" }, h("h2", {}, "2 · Set identical resources"), ...resourceRows),
          h("div", { class: "paired-actions" }, run, reset, replay), status)),
      h("footer", { class: "cr-source" },
        "Seeds 41–48 · 72 simulated hours · demand 10 vessels/day and 20 trucks/day · rail share 50% · 2,000 bootstrap resamples, seed 29."));

    let handles = null, prediction = null, completed = false, pending = false, visit = 0;
    function clearResults() {
      values.flat().forEach(cell => { cell.textContent = "—"; });
      summary.textContent = "Run the experiment to see the mean paired difference and interval.";
      for (const mode of ["breakbulk", "container"]) outcomeReadouts[mode].textContent = `${mode}: —`;
    }
    function setPending(value) {
      pending = value;
      run.disabled = value || !handles;
      reset.disabled = value || !handles;
      replay.disabled = value || !handles || !completed;
      Object.values(resource).forEach(input => { input.disabled = value; });
      predictionButtons.forEach(button => { button.disabled = value; });
    }
    const scenarioPresets = [
      { cranes: 3, berths: 2, yardCapacity: 30, label: "Baseline resources (3 cranes, 2 berths, 30 yard slots)" },
      { cranes: 3, berths: 2, yardCapacity: 30, label: "Baseline resources (3 cranes, 2 berths, 30 yard slots)" },
      { cranes: 1, berths: 1, yardCapacity: 12, label: "Bottleneck scenario (1 crane, 1 berth, 12 yard slots)" },
      { cranes: 6, berths: 4, yardCapacity: 60, label: "Expanded terminal scenario (6 cranes, 4 berths, 60 yard slots)" },
    ];
    let desiredScenarioStep = null;
    let autoStepped = false;
    function applyResourcePreset(preset) {
      for (const key of ["cranes", "berths", "yardCapacity"]) {
        resource[key].value = String(preset[key]);
        resourceValues[key].textContent = String(preset[key]);
      }
    }
    function selectPrediction(choice) {
      prediction = choice;
      predictionButtons.forEach(other =>
        other.setAttribute("aria-pressed", String(other.getAttribute("data-prediction") === choice)));
    }
    function clearPrediction() {
      prediction = null;
      predictionButtons.forEach(button => button.setAttribute("aria-pressed", "false"));
    }
    async function flushScenarioStep() {
      if (desiredScenarioStep === null || !handles || pending) return;
      const stepIndex = desiredScenarioStep;
      desiredScenarioStep = null;
      const preset = scenarioPresets[stepIndex] ?? scenarioPresets[0];
      if (stepIndex === 0) {
        if (autoStepped) {
          autoStepped = false;
          applyResourcePreset(preset);
          await resetPairs();
        }
        return;
      }
      autoStepped = true;
      if (!prediction) selectPrediction("container");
      applyResourcePreset(preset);
      await runPairs();
    }
    async function runPairs() {
      if (!handles || pending) return;
      const current = handles, currentVisit = visit;
      const resources = Object.fromEntries(Object.entries(resource).map(([key, input]) => [key, Number(input.value)]));
      completed = false;
      setPending(true);
      clearResults();
      status.textContent = "Running eight matched pairs…";
      try {
        const result = await runExperiment(current, resources);
        if (visit !== currentVisit || handles !== current) return;
        result.runs.forEach((pair, index) => {
          values[index][0].textContent = String(pair.breakbulk.handlingMoves);
          values[index][1].textContent = String(pair.container.handlingMoves);
          values[index][2].textContent = String(result.summary.differences[index]);
        });
        const { meanImprovement, interval } = result.summary;
        summary.textContent = `Mean difference: ${meanImprovement.toFixed(1)} moves; 95% paired bootstrap interval: ${interval.lower.toFixed(1)} to ${interval.upper.toFixed(1)} moves.`;
        for (const mode of ["breakbulk", "container"]) {
          const outcome = result.outcomes[mode];
          const turnaround = outcome.meanTurnaround === null ? "not available (0/8 runs)" :
            `${outcome.meanTurnaround.toFixed(1)} h (${outcome.turnaroundRuns}/8 runs)`;
          outcomeReadouts[mode].textContent = `${mode === "breakbulk" ? "Breakbulk" : "Container"} · modeled crew-hours ${outcome.laborHours.toFixed(1)} · vessel turnaround ${turnaround} · cargo units departed ${outcome.departed.toFixed(1)}.`;
        }
        const winner = meanImprovement > 0 ? "container" : meanImprovement < 0 ? "breakbulk" : null;
        completed = true;
        status.textContent = `Eight synthetic pairs complete. ${winner ? (prediction ? `Your prediction ${prediction === winner ? "matched" : "did not match"} the lower mean.` : `${winner} had the lower mean.`) : "Mean handling moves were tied."}`;
      } catch (error) {
        if (visit === currentVisit && handles === current) status.textContent = `Experiment failed: ${error?.message || "worker unavailable"}. Reset and try again.`;
      } finally {
        if (visit === currentVisit && handles === current) {
          setPending(false);
          void flushScenarioStep();
        }
      }
    }
    async function resetPairs() {
      if (!handles || pending) return;
      const current = handles, currentVisit = visit;
      completed = false;
      setPending(true);
      clearResults();
      try {
        await all(Object.values(current).map(worker => worker.reset()));
        if (visit !== currentVisit || handles !== current) return;
        clearPrediction();
        status.textContent = "Reset complete. Resource selections are preserved.";
      } catch (error) {
        if (visit === currentVisit && handles === current) status.textContent = `Reset failed: ${error?.message || "worker unavailable"}. Reload this slide.`;
      } finally {
        if (visit === currentVisit && handles === current) {
          setPending(false);
          void flushScenarioStep();
        }
      }
    }
    predictionButtons.forEach(button => button.addEventListener("click", () => {
      autoStepped = false;
      selectPrediction(button.getAttribute("data-prediction"));
      status.textContent = `Prediction recorded: ${prediction}. Set resources, then run.`;
    }));
    const guardRangeKeys = event => {
      if (!event.altKey && !event.ctrlKey && !event.metaKey &&
          ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(event.key)) {
        event.stopPropagation();
      }
    };
    Object.keys(resource).forEach(key => {
      resource[key].addEventListener("keydown", guardRangeKeys);
      resource[key].addEventListener("input", () => {
        autoStepped = false;
        resourceValues[key].textContent = resource[key].value;
        status.textContent = "Resource selection applies to every run in the next experiment.";
      });
    });
    run.addEventListener("click", () => { autoStepped = false; return runPairs(); });
    replay.addEventListener("click", runPairs);
    reset.addEventListener("click", () => { autoStepped = false; return resetPairs(); });
    const sim = {
      autostart: false,
      sims: experimentSpecs(model),
      ready(workers) {
        if (Object.keys(workers).length !== seeds.length * 2 ||
            Object.values(workers).some(worker => worker.status !== "READY")) {
          handles = null;
          setPending(false);
          status.textContent = "Could not start all terminal workers. Reload this slide to try again.";
          return;
        }
        handles = workers;
        setPending(false);
        status.textContent = "Workers ready. Choose a prediction and resources, then run.";
        void flushScenarioStep();
      },
      onError(error) {
        handles = null;
        setPending(false);
        status.textContent = `Worker failure: ${error?.message || "simulation unavailable"}. Reload this slide.`;
      },
    };
    const makeStepper = globalThis.CracktroDeck?.stepper ?? globalThis.window?.CracktroDeck?.stepper;
    const steps = makeStepper ? makeStepper(3, {
      el,
      describe: [
        "Run the baseline eight-pair comparison (3 cranes, 2 berths, 30 yard slots).",
        "Run the tight-bottleneck scenario (1 crane, 1 berth, 12 yard slots) across all eight pairs.",
        "Run the expanded-capacity scenario (6 cranes, 4 berths, 60 yard slots) across all eight pairs.",
      ],
      onStep(stepIndex) {
        if (el.dataset) el.dataset.motionBeat = String(stepIndex);
        desiredScenarioStep = stepIndex;
        void flushScenarioStep();
      },
    }) : {};
    const stepEnter = steps.enter;
    return {
      ...steps,
      el,
      group: "journey",
      graph: {
        sim,
        operators: {
          sequence: { op: "StepRise", params: { count: 3 }, context: { "--enter": "track:reveal" } },
        },
        tracks: {
          version: 1, bpm: 60, rowsPerBeat: 1000,
          tracks: { reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 450, value: 1 }] },
        },
        stepMs: 450,
        stillMs: 0,
      },
      enter(direction) {
        visit++;
        handles = null;
        completed = false;
        desiredScenarioStep = null;
        autoStepped = false;
        if (el.dataset) el.dataset.motionBeat = "0";
        applyResourcePreset(scenarioPresets[0]);
        setPending(false);
        clearPrediction();
        clearResults();
        status.textContent = "Loading terminal workers…";
        stepEnter?.(direction);
      },
      leave() {
        visit++;
        handles = null;
        desiredScenarioStep = null;
        setPending(false);
      },
    };
  },
});
