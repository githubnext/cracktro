import networkDiagram from "../diagrams/adoption-and-network.scene.json" with { type: "json" };

export function networkSpecs(model) {
  const shared = { model, seed: 41 };
  return {
    open: { ...shared, config: { noDisruption: true } },
    closure: { ...shared, config: {} },
    alternate: { ...shared, config: { redundancy: true } },
  };
}

const routes = [
  { id: "a-h", index: 0, capacity: 8 },
  { id: "b-h", index: 1, capacity: 8 },
  { id: "h-x", index: 2, capacity: 8 },
  { id: "h-y", index: 3, capacity: 8 },
  { id: "a-r", index: 4, capacity: 4 },
  { id: "b-r", index: 5, capacity: 4 },
  { id: "r-x", index: 6, capacity: 4 },
  { id: "r-y", index: 7, capacity: 4 },
];

function networkSignals() {
  const signals = {
    showAlternate: { source: "input", key: "--show-alternate" },
  };
  for (const route of routes) {
    signals[`closure-${route.id}`] = {
      from: `closure.routes.${route.index}.moved`, input: [0, route.capacity],
    };
    signals[`alternate-${route.id}`] = {
      from: `alternate.routes.${route.index}.moved`, input: [0, route.capacity],
    };
    signals[`move-${route.id}`] = {
      op: "mix", args: [`closure-${route.id}`, `alternate-${route.id}`, "showAlternate"],
    };
    signals[`opacity-${route.id}`] = {
      op: "mix", args: [.28, 1, `move-${route.id}`],
    };
  }
  return signals;
}

const comparisons = {
  closure: {
    first: "open",
    second: "closure",
    firstLabel: "Hub open",
    secondLabel: "Hub closed; no alternate route",
    routeLabel: "Hub closed; no alternate route",
  },
  alternate: {
    first: "closure",
    second: "alternate",
    firstLabel: "Hub closed; no alternate route",
    secondLabel: "Hub closed; alternate route enabled",
    routeLabel: "Hub closed; alternate route enabled",
  },
};

function renderComparison(h, body, states, comparison) {
  const spec = comparisons[comparison];
  const first = states[spec.first];
  const second = states[spec.second];
  body.textContent = "";
  const rows = [
    h("tr", { class: "cr-motion" },
      h("th", { scope: "row" }, spec.firstLabel),
      h("td", {}, String(first.delivered)),
      h("td", {}, String(first.backlog)),
      h("td", {}, String(first.alternateTransfers))),
    h("tr", { class: "cr-motion" },
      h("th", { scope: "row" }, spec.secondLabel),
      h("td", {}, String(second.delivered)),
      h("td", {}, String(second.backlog)),
      h("td", {}, String(second.alternateTransfers))),
  ];
  body.append(...rows);
  const deliveredChange = second.delivered - first.delivered;
  const backlogChange = second.backlog - first.backlog;
  const delivery = deliveredChange === 0 ? "the same number of units" :
    `${Math.abs(deliveredChange)} ${deliveredChange > 0 ? "more" : "fewer"} units`;
  const backlog = backlogChange === 0 ? "no backlog change" :
    `a backlog ${Math.abs(backlogChange)} units ${backlogChange > 0 ? "higher" : "lower"}`;
  return `At tick 20, the second scenario delivered ${delivery} and had ${backlog} than the first. Same seed; synthetic model output, not port measurements.`;
}

function renderRoutes(h, body, state) {
  body.textContent = "";
  for (const route of state.routes) {
    body.append(h("tr", {},
      h("th", { scope: "row" }, `${route.from} → ${route.to}`),
      h("td", {}, `${route.moved} / ${route.capacity}`)));
  }
}

function acceptedState(worker, name) {
  const snapshot = worker.latest();
  const state = snapshot?.state;
  if (state?.tick !== 20 || snapshot?.position?.step !== 20 ||
      !Number.isInteger(state.generated) || !Number.isInteger(state.delivered) ||
      !Number.isInteger(state.backlog) || !Number.isInteger(state.alternateTransfers) ||
      !Array.isArray(state.routes)) {
    throw new Error(`Missing accepted tick-20 snapshot for ${name}`);
  }
  return state;
}

window.CracktroDeck.slide({
  id: "adoption-and-network",
  scope: true,
  css: `
    .slide.containerization.adoption-network {
      grid-template-rows: auto auto auto minmax(0, 1fr);
      padding-bottom: 190px;
    }
    .adoption-network h1 { max-width: none; font-size: 70px; }
    .adoption-network .cr-lead { max-width: none; font-size: 21px; }
    .adoption-network .adoption-content {
      grid-template-columns: minmax(0, .86fr) minmax(0, 1.14fr);
      grid-template-rows: minmax(0, 1fr);
    }
    .adoption-network .adoption-panel {
      min-width: 0;
      min-height: 0;
      overflow-y: auto;
      padding: 18px;
      border: 1px solid var(--rule);
      border-radius: 16px;
      background: #0a1d29;
    }
    .adoption-network .adoption-panel:focus-visible {
      outline: 3px solid var(--cargo);
      outline-offset: -3px;
    }
    .adoption-network .adoption-scroll-hint {
      margin: 4px 0 8px;
      color: var(--muted);
      font-size: 14px;
    }
    .adoption-network .adoption-panel h2 {
      margin: 0 0 10px;
      font-size: 30px;
      letter-spacing: -.02em;
    }
    .adoption-network .adoption-evidence,
    .adoption-network .adoption-limits {
      margin: 10px 0;
      color: var(--steel);
      font-size: 17px;
      line-height: 1.35;
    }
    .adoption-network .adoption-evidence li { margin: 7px 0; }
    .adoption-network .adoption-limits {
      padding-top: 10px;
      border-top: 1px solid var(--rule);
      color: var(--muted);
    }
    .adoption-network .adoption-source {
      display: block;
      margin-top: 10px;
      font-size: 15px;
      overflow-wrap: anywhere;
    }
    .adoption-network .adoption-question {
      display: grid;
      gap: 7px;
      margin: 10px 0;
      color: var(--steel);
      font-size: 16px;
    }
    .adoption-network .adoption-question select {
      width: 100%;
      font-size: 16px;
    }
    .adoption-network .adoption-prediction {
      display: flex;
      gap: 14px;
      flex-wrap: wrap;
      margin: 8px 0;
      padding: 8px 10px;
      border: 1px solid var(--rule);
      border-radius: 10px;
      color: var(--steel);
      font-size: 15px;
    }
    .adoption-network .adoption-prediction legend { padding: 0 4px; }
    .adoption-network .adoption-prediction label { display: flex; align-items: center; gap: 5px; }
    .adoption-network .adoption-prediction input { accent-color: var(--signal); }
    .adoption-network .adoption-actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .adoption-network .adoption-actions button { font-size: 16px; }
    .adoption-network .adoption-diagram {
      width: 100%;
      height: 190px;
      margin: 10px 0 4px;
      overflow: hidden;
      border: 1px solid var(--rule);
      border-radius: 12px;
      background: #071824;
    }
    @keyframes adoption-wire-rise {
      from { transform: translateY(5px); }
      to { transform: translateY(0px); }
    }
    @keyframes adoption-row-rise {
      from { opacity: 0.35; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0px); }
    }
    .adoption-network .adoption-diagram svg { width: 100%; height: 100%; }
    .adoption-network.active .adoption-diagram .wire.cr-motion {
      animation: adoption-wire-rise 0.9s ease-out both paused;
    }
    .adoption-network.active .adoption-results tbody tr.cr-motion {
      animation: adoption-row-rise 0.45s ease-out both paused;
    }
    .adoption-network .adoption-diagram-note { margin: 4px 0; color: var(--muted); font-size: 13px; }
    .adoption-network .adoption-results,
    .adoption-network .adoption-routes {
      width: 100%;
      border-collapse: collapse;
      font-size: 14px;
      font-variant-numeric: tabular-nums;
    }
    .adoption-network .adoption-results { margin-top: 8px; }
    .adoption-network .adoption-results th,
    .adoption-network .adoption-results td,
    .adoption-network .adoption-routes th,
    .adoption-network .adoption-routes td {
      padding: 4px 5px;
      border-bottom: 1px solid var(--rule);
      text-align: right;
    }
    .adoption-network .adoption-results th:first-child,
    .adoption-network .adoption-routes th { text-align: left; }
    .adoption-network .adoption-results thead th { color: var(--signal); }
    .adoption-network .adoption-routes { max-width: 430px; margin-top: 8px; }
    .adoption-network .adoption-route-label {
      margin-top: 9px;
      color: var(--muted);
      font-size: 14px;
    }
    .adoption-network .adoption-explanation {
      min-height: 2.6em;
      margin-top: 8px;
      color: var(--paper);
      font-size: 16px;
    }
    .adoption-network .adoption-model-note {
      color: var(--muted);
      font-size: 13px;
      line-height: 1.3;
    }
    .adoption-network .cr-status { font-size: 16px; }
    @media (max-width: 850px) {
      .adoption-network .adoption-content {
        grid-template-columns: 1fr;
        grid-template-rows: minmax(0, 1fr) minmax(0, 1fr);
      }
      .adoption-network .adoption-panel { padding: 13px; }
    }
  `,
  build({ h }) {
    const model = new URL("../sim/network.js", import.meta.url).href;
    const status = h("p", { class: "cr-status", role: "status", "aria-live": "polite", "aria-atomic": "true" },
      "Loading the synthetic network workers…");
    const comparison = h("select", { "aria-label": "Network question" },
      h("option", { value: "closure" }, "What changes when the main hub closes?"),
      h("option", { value: "alternate" }, "What changes when a backup route is available?"));
    const predictionRadios = ["more", "fewer", "same"].map(value =>
      h("input", { type: "radio", name: "adoption-network-prediction", value }));
    const predictionGroup = h("fieldset", { class: "adoption-prediction" },
      h("legend", {}, "Predict: the second scenario will deliver by tick 20…"),
      ...predictionRadios.map((radio, index) => h("label", {}, radio,
        ["more units", "fewer units", "the same units"][index])));
    const run = h("button", { id: "adoption-run-comparison", type: "button", disabled: true }, "Run comparison");
    const reset = h("button", { type: "button", disabled: true }, "Reset");
    const explanation = h("p", { class: "adoption-explanation", "aria-live": "polite", "aria-atomic": "true" },
      "Choose a network question, then run the same-seed synthetic scenarios.");
    const resultsBody = h("tbody");
    const routeBody = h("tbody");
    const results = h("table", { class: "adoption-results", "aria-label": "Accepted synthetic scenario outcomes at tick 20" },
      h("thead", {}, h("tr", {},
        h("th", { scope: "col" }, "Scenario"),
        h("th", { scope: "col" }, "Delivered"),
        h("th", { scope: "col" }, "Backlog"),
        h("th", { scope: "col" }, "Alternate transfers"))),
      resultsBody);
    const routes = h("table", { class: "adoption-routes", "aria-label": "Accepted route movements at tick 20" },
      h("thead", {}, h("tr", {},
        h("th", { scope: "col" }, "Synthetic link"),
        h("th", { scope: "col" }, "Moved / per-tick capacity"))),
      routeBody);
    const diagramHost = h("div", {
      class: "adoption-diagram",
      "data-cr-chart": "",
      "aria-label": "Native schematic network: origins A and B, hubs H and R, destinations X and Y; not geographic",
    });
    const markDiagramWires = () => {
      const wires = Array.from(diagramHost.querySelectorAll?.(".wire") ?? []);
      for (const wire of wires) {
        if (!wire.hasAttribute("data-cr-chart-mark")) wire.setAttribute("data-cr-chart-mark", "");
        if (!wire.classList.contains("cr-motion")) wire.classList.add("cr-motion");
      }
    };
    const resultLabel = h("p", { class: "adoption-route-label" }, "No accepted run yet.");
    const routeLabel = h("p", { class: "adoption-route-label" },
      "Route values are movements in the last simulated tick; brighter diagram links mean more movement.");
    const evidence = h("section", { class: "adoption-panel", tabindex: "0", "aria-labelledby": "adoption-evidence-title" },
      h("span", { class: "cr-kicker" }, "PUBLISHED EVIDENCE"),
      h("h2", { id: "adoption-evidence-title" }, "Three different questions"),
      h("p", { class: "adoption-scroll-hint" }, "Scroll this panel for sources and limitations."),
      h("ul", { class: "adoption-evidence" },
        h("li", {}, "Adoption: Rua reports the year container facilities began operating for 145 countries (Data section, printed p. 6)."),
        h("li", {}, "Use: containerized and general-cargo trade data for 684 ports in 127 countries (printed p. 6)."),
        h("li", {}, "Throughput: a volume over a period. World Bank country-year TEU snapshots were acquired but are not plotted; broad country coverage starts only in 2010.")),
      h("p", { class: "adoption-limits" },
        "Locator: Data section, printed pp. 5–6, and Appendix A — country adoption years; port containerized/general-cargo dataset. The three annual industry publications were available only in book format for most of 1956 onward. No publicly downloadable 2014 replication package was verified; that does not prove none exists."),
      h("a", {
        class: "cr-evidence adoption-source",
        href: "https://www.federalreserve.gov/econresdata/feds/2014/files/201488pap.pdf",
        target: "_blank", rel: "noreferrer",
      }, "Rua (2014), official paper PDF"),
      h("a", {
        class: "cr-evidence adoption-source",
        href: "https://doi.org/10.17016/FEDS.2014.088",
        target: "_blank", rel: "noreferrer",
      }, "DOI 10.17016/FEDS.2014.088"),
      h("p", { class: "adoption-source" },
        "No historical adoption curve, locations, routes, dates or measured values are reconstructed here."));
    const mechanism = h("section", { class: "adoption-panel", tabindex: "0", "aria-labelledby": "adoption-network-title" },
      h("span", { class: "cr-synthetic" }, "SYNTHETIC · NOT HISTORICAL PORTS"),
      h("h2", { id: "adoption-network-title" }, "What does a second path change?"),
      h("p", { class: "adoption-scroll-hint" }, "Scroll this panel for controls, results and model limits."),
      h("p", { class: "adoption-evidence" },
        "Fictional origins A/B feed hub H or alternate R, then destinations X/Y. Select a comparison; every run uses seed 41 and the reviewed network worker."),
      diagramHost,
      h("p", { class: "adoption-diagram-note" },
        "Schematic only—not geographic or historical. Each hub gets its own route tree; repeated A/B/X/Y labels refer to the same fictional origins and destinations. Link emphasis follows accepted worker state; the table gives exact counts."),
      h("label", { class: "adoption-question" }, "Explore a network mechanism",
        comparison),
      predictionGroup,
      h("div", { class: "adoption-actions" }, run, reset),
      h("p", { class: "adoption-model-note" },
        "Replay repeats the locked comparison and prediction. Reset clears them and the displayed outcomes."),
      status,
      resultLabel, results, explanation,
      routeLabel, routes,
      h("p", { class: "adoption-model-note" },
        "The model uses invented capacities, demand, routes and one-tick links. It is not calibrated, geographically mapped, or a forecast. Delivered is cumulative through tick 20; throughput would be deliveries during one tick. ",
        h("a", { class: "cr-evidence", href: "./sim/network.md" }, "Model rules and limits")),
      h("p", { class: "adoption-model-note" },
        "Acquisition status: World Bank and Los Angeles TEU snapshots were acquired on 2026-12-30 but are not plotted on this slide. ",
        h("a", { class: "cr-evidence", href: "./refresh/evidence.md" }, "Evidence ledger")));
    const el = h("section", { class: "slide containerization adoption-network" },
      h("header", {}, h("span", { class: "cr-kicker" }, "PORT SYSTEM   /   EVIDENCE + MECHANISM")),
      h("h1", {}, "Adoption is not throughput"),
      h("p", { class: "cr-lead" },
        "A facility’s first operating year, the cargo it handles, and traffic moved per period are related—but not interchangeable—evidence."),
      h("div", { class: "cr-content adoption-content" }, evidence, mechanism));

    for (const panel of [evidence, mechanism]) {
      panel.addEventListener("keydown", event => {
        if (event.target === panel && ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) {
          event.stopPropagation();
        }
      });
    }

    let handles = null;
    let visit = 0;
    let pending = false;
    let predictionChoice = null;
    let lockedRun = null;
    let completed = false;
    const setControls = () => {
      comparison.disabled = pending || !!lockedRun;
      predictionRadios.forEach(radio => { radio.disabled = pending || !!lockedRun; });
      reset.disabled = pending || !handles;
      run.disabled = pending || !handles || (!lockedRun && !predictionChoice);
      run.textContent = !lockedRun ? "Run comparison" :
        completed ? "Replay same comparison" : "Retry locked comparison";
    };
    const setPending = value => { pending = value; setControls(); };
    const clearResults = () => {
      resultsBody.textContent = "";
      routeBody.textContent = "";
      resultLabel.textContent = "No accepted run yet.";
      explanation.textContent = "Choose a network question, then run the same-seed synthetic scenarios.";
    };
    let desiredScenarioStep = null;
    let autoStepped = false;
    const scenarioSteps = [
      null,
      { comparison: "closure", prediction: "fewer" },
      { comparison: "alternate", prediction: "more" },
    ];
    const applyRadioPrediction = choice => {
      predictionChoice = choice;
      predictionRadios.forEach(radio => { radio.checked = radio.value === choice; });
    };
    const flushScenarioStep = async () => {
      if (desiredScenarioStep === null || !handles || pending) return;
      const stepIndex = desiredScenarioStep;
      desiredScenarioStep = null;
      const preset = scenarioSteps[stepIndex] ?? null;
      if (!preset) {
        if (autoStepped) {
          autoStepped = false;
          await resetRuns();
        }
        return;
      }
      autoStepped = true;
      lockedRun = { comparison: preset.comparison, prediction: preset.prediction };
      comparison.value = preset.comparison;
      applyRadioPrediction(preset.prediction);
      await runComparison();
    };
    const runComparison = async () => {
      const current = handles;
      const currentVisit = visit;
      if (!current || pending) return;
      if (!lockedRun) {
        if (!predictionChoice) return;
        lockedRun = { comparison: comparison.value || "closure", prediction: predictionChoice };
      }
      const currentRun = lockedRun;
      completed = false;
      setPending(true);
      clearResults();
      status.textContent = `Prediction locked: the second scenario will deliver ${currentRun.prediction} units. Running synthetic scenarios…`;
      try {
        await Promise.all(Object.values(current).map(worker => worker.reset()));
        await Promise.all(Object.values(current).map(worker => worker.seek({ step: 20 })));
        if (visit !== currentVisit || handles !== current) return;
        const states = Object.fromEntries(Object.entries(current).map(([name, worker]) =>
          [name, acceptedState(worker, name)]));
        const spec = comparisons[currentRun.comparison];
        const difference = states[spec.second].delivered - states[spec.first].delivered;
        const actual = difference > 0 ? "more" : difference < 0 ? "fewer" : "same";
        const matched = actual === currentRun.prediction;
        resultLabel.textContent = "Accepted worker snapshots · tick 20 · seed 41 · synthetic units.";
        explanation.textContent = `Locked prediction: ${currentRun.prediction} units. ${matched ? "Match" : "Not a match"} — the accepted second scenario delivered ${actual} units. ${renderComparison(h, resultsBody, states, currentRun.comparison)}`;
        const routeState = states[spec.second];
        routeLabel.textContent = `Movements for “${spec.routeLabel}” at accepted tick 20 (moved / capacity per tick).`;
        renderRoutes(h, routeBody, routeState);
        markDiagramWires();
        completed = true;
        setControls();
        status.textContent = "Comparison complete from accepted worker snapshots. No historical throughput is implied.";
      } catch (error) {
        if (visit === currentVisit && handles === current) {
          clearResults();
          status.textContent = `Simulation failed: ${error?.message || "worker unavailable"}. Prediction remains locked; retry or Reset. No outcome shown.`;
        }
      } finally {
        if (visit === currentVisit && handles === current) {
          setPending(false);
          void flushScenarioStep();
        }
      }
    };
    const resetRuns = async () => {
      const current = handles;
      const currentVisit = visit;
      if (!current || pending) return;
      setPending(true);
      clearResults();
      status.textContent = "Resetting synthetic workers…";
      try {
        await Promise.all(Object.values(current).map(worker => worker.reset()));
        if (visit === currentVisit && handles === current) {
          lockedRun = null;
          predictionChoice = null;
          completed = false;
          predictionRadios.forEach(radio => { radio.checked = false; });
          setControls();
          status.textContent = "Reset complete. Prediction cleared; choose again. No historical data is loaded.";
        }
      } catch (error) {
        if (visit === currentVisit && handles === current) status.textContent = `Reset failed: ${error?.message || "worker unavailable"}.`;
      } finally {
        if (visit === currentVisit && handles === current) {
          setPending(false);
          void flushScenarioStep();
        }
      }
    };
    run.addEventListener("click", () => { autoStepped = false; return runComparison(); });
    reset.addEventListener("click", () => { autoStepped = false; return resetRuns(); });
    comparison.addEventListener("keydown", event => {
      if (!event.altKey && !event.ctrlKey && !event.metaKey &&
          ["ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown", " ", "Enter"].includes(event.key)) {
        event.stopPropagation();
      }
    });
    predictionRadios.forEach(radio => {
      radio.addEventListener("keydown", event => {
        if (!event.altKey && !event.ctrlKey && !event.metaKey &&
            ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(event.key)) {
          event.stopPropagation();
        }
      });
      radio.addEventListener("change", () => {
        autoStepped = false;
        if (radio.checked) predictionChoice = radio.value;
        setControls();
        if (predictionChoice) status.textContent = `Prediction selected: the second synthetic scenario will deliver ${predictionChoice} units by tick 20.`;
      });
    });

    const sim = {
      autostart: false,
      sims: networkSpecs(model),
      ready(workers) {
        if (Object.keys(workers).length !== 3 ||
            Object.values(workers).some(worker => worker.status !== "READY")) {
          handles = null;
          setPending(false);
          status.textContent = "Could not start all synthetic network workers. Reload this slide to try again.";
          return;
        }
        handles = workers;
        setControls();
        status.textContent = "Workers ready. Choose a question and run the paired scenarios.";
        void flushScenarioStep();
      },
      onError(error) {
        handles = null;
        setPending(false);
        clearResults();
        status.textContent = `Worker failure: ${error?.message || "simulation unavailable"}. Reload this slide.`;
      },
    };
    const graph = {
      sim,
      signals: networkSignals(),
      inputs: () => {
        markDiagramWires();
        return {
          "--show-alternate": (lockedRun?.comparison ?? comparison.value) === "alternate" ? 1 : 0,
        };
      },
      diagram: { host: diagramHost, scene: networkDiagram },
      operators: {
        sequence: { op: "StepRise", params: { count: 2 }, context: { "--enter": "track:reveal" } },
      },
      tracks: {
        version: 1, bpm: 60, rowsPerBeat: 1000,
        tracks: { reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 950, value: 1 }] },
      },
      stepMs: 650,
      stillMs: 0,
    };
    const makeStepper = globalThis.CracktroDeck?.stepper ?? globalThis.window?.CracktroDeck?.stepper;
    const steps = makeStepper ? makeStepper(2, {
      el,
      describe: [
        "Run the hub-closure versus open-hub scenario at tick 20 and inspect H-tree route movements.",
        "Run the alternate-route R scenario during hub closure at tick 20 and inspect R-tree route movements.",
      ],
      onStep(stepIndex) {
        if (el.dataset) el.dataset.motionBeat = String(stepIndex);
        markDiagramWires();
        desiredScenarioStep = stepIndex;
        void flushScenarioStep();
      },
    }) : {};
    const stepEnter = steps.enter;
    return {
      ...steps,
      el, group: "journey", graph,
      enter(direction) {
        visit++;
        handles = null;
        lockedRun = null;
        predictionChoice = null;
        completed = false;
        desiredScenarioStep = null;
        autoStepped = false;
        if (el.dataset) el.dataset.motionBeat = "0";
        comparison.value = "closure";
        predictionRadios.forEach(radio => { radio.checked = false; });
        setPending(false);
        clearResults();
        status.textContent = "Loading the synthetic network workers…";
        stepEnter?.(direction);
        markDiagramWires();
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
