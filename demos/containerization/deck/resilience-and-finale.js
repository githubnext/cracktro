const seed = 41;
const horizon = 20;
const recoveryTick = 30;
const ports = [
  ["A", "Origin"],
  ["B", "Origin"],
  ["H", "Main hub"],
  ["R", "Alternate hub"],
  ["X", "Destination"],
  ["Y", "Destination"],
];
const routePairs = [
  ["A", "H"], ["B", "H"], ["H", "X"], ["H", "Y"],
  ["A", "R"], ["B", "R"], ["R", "X"], ["R", "Y"],
];

function boxMarks(x, y, width, height) {
  const inset = width / 8;
  return [
    { id: "container-unit", kind: "rect", x, y, width, height, rx: 5, fill: "#db8b32", stroke: "#ffd17c", strokeWidth: 3 },
    ...[1, 2, 3, 4, 5, 6, 7].map((rib, index) => {
      const ribX = x + inset * rib;
      return {
        id: `container-rib-${index}`,
        kind: "line",
        x1: ribX, y1: y + 5, x2: ribX, y2: y + height - 5,
        stroke: "#763f20", strokeWidth: 1.5,
      };
    }),
  ];
}

function caption(id, x, y, text, fontSize = 17, fill = "#f4f1e8", anchor = "start") {
  return { id, kind: "text", x, y, text, fontSize, fontWeight: 700, fill, anchor };
}

function stageScene(summary, marks) {
  return { width: 640, height: 260, summary, marks };
}

function networkScene() {
  const positions = {
    A: [72, 76], B: [72, 192], H: [320, 76], R: [320, 192], X: [568, 76], Y: [568, 192],
  };
  const marks = [
    caption("scale-title", 20, 25, "03  /  NETWORK → GLOBAL TRADE CONTEXT", 16, "#92b9ca"),
    ...routePairs.map(([from, to]) => ({
      id: `route-${from}-${to}`,
      kind: "line",
      x1: positions[from][0], y1: positions[from][1],
      x2: positions[to][0], y2: positions[to][1],
      stroke: "#557587", strokeWidth: 2.5,
    })),
    ...ports.flatMap(([id, role]) => {
      const [x, y] = positions[id];
      return [
        { id: `node-${id}`, kind: "circle", x, y, r: 20, fill: "#0d2937", stroke: id === "H" || id === "R" ? "#8fb3c5" : "#6e91a4", strokeWidth: 2 },
        caption(`port-${id}`, x, y + 5, id, 15, "#f4f1e8", "middle"),
        caption(`role-${id}`, x, y + 34, role, 12, "#aec1cb", "middle"),
      ];
    }),
    ...boxMarks(302, 34, 36, 18),
    caption("scale-note", 320, 244, "Synthetic topology · not geography or global flows", 13, "#aec1cb", "middle"),
  ];
  return stageScene(
    "Network view: the same orange container identity sits within the fictional A/B–H/R–X/Y topology. This widens to global-trade context, not a global map or flow measurement.",
    marks,
  );
}

function makeZoomScenes() {
  const container = stageScene(
    "One standardized container, shown schematically and not to scale.",
    [
      caption("scale-title", 20, 25, "01  /  ONE STANDARDIZED UNIT", 16, "#92b9ca"),
      ...boxMarks(250, 91, 140, 76),
      caption("unit-caption", 320, 206, "A shared physical interface", 16, "#f4f1e8", "middle"),
    ],
  );
  const terminal = stageScene(
    "Terminal view: the same orange unit meets handling infrastructure; no terminal measurements are implied.",
    [
      caption("scale-title", 20, 25, "02  /  TERMINAL HANDLING", 16, "#92b9ca"),
      ...boxMarks(292, 92, 56, 34),
      { id: "terminal-deck", kind: "line", x1: 110, y1: 192, x2: 530, y2: 192, stroke: "#648495", strokeWidth: 3 },
      { id: "terminal-post-left", kind: "line", x1: 220, y1: 63, x2: 220, y2: 192, stroke: "#648495", strokeWidth: 3 },
      { id: "terminal-post-right", kind: "line", x1: 420, y1: 63, x2: 420, y2: 192, stroke: "#648495", strokeWidth: 3 },
      { id: "terminal-beam", kind: "line", x1: 205, y1: 63, x2: 435, y2: 63, stroke: "#648495", strokeWidth: 4 },
      { id: "terminal-hoist", kind: "line", x1: 320, y1: 63, x2: 320, y2: 88, stroke: "#db8b32", strokeWidth: 2 },
      caption("terminal-caption", 320, 222, "One interface connects ship, yard and onward movement", 14, "#f4f1e8", "middle"),
    ],
  );
  const network = networkScene();
  const firstTransition = CracktroViz.stageTransition(container, terminal, {
    summary: "The same orange box moves into a terminal scene; this is a change of scale, not a measured transition.",
  });
  const secondTransition = CracktroViz.stageTransition(terminal, network, {
    summary: "The orange identity persists as terminal links widen into a fictional network; links are topology, not trade volumes.",
  });
  return [...firstTransition, ...secondTransition.slice(1)];
}

function acceptedState(worker, name, tick) {
  const snapshot = worker.latest();
  const state = snapshot?.state;
  if (state?.tick !== tick || snapshot?.position?.step !== tick ||
      !Number.isInteger(state.generated) || !Number.isInteger(state.delivered) ||
      !Number.isInteger(state.backlog) || !Array.isArray(state.ports) || state.ports.length !== ports.length) {
    throw new Error(`Missing accepted tick-${tick} snapshot for ${name}`);
  }
  return state;
}

function scenarioOutcome(state) {
  return {
    generated: state.generated,
    delivered: state.delivered,
    backlog: state.backlog,
    demand: state.demand.map(({ origin, destination, generated }) => ({ origin, destination, generated })),
    nodeBacklog: Object.fromEntries(ports.map(([id]) => {
      const port = state.ports.find(item => item.id === id);
      if (!port || !Number.isInteger(port.backlog)) throw new Error(`Missing backlog at node ${id}`);
      return [id, port.backlog];
    })),
  };
}

function renderOutcomes(h, body, nodeBody, outcomes) {
  body.textContent = "";
  nodeBody.textContent = "";
  for (const [key, label] of [["hubOnly", "Hub-only · no alternate route"], ["backup", "Backup route R enabled"]]) {
    const outcome = outcomes[key];
    body.append(h("tr", {},
      h("th", { scope: "row" }, label),
      h("td", {}, String(outcome.at20.delivered)),
      h("td", {}, String(outcome.at20.backlog)),
      h("td", {}, String(outcome.at30.delivered)),
      h("td", {}, String(outcome.at30.backlog))));
  }
  for (const [id, role] of ports) {
    nodeBody.append(h("tr", {},
      h("th", { scope: "row" }, `${id} · ${role}`),
      h("td", {}, String(outcomes.hubOnly.at20.nodeBacklog[id])),
      h("td", {}, String(outcomes.backup.at20.nodeBacklog[id]))));
  }
}

function predictedWinner(value) {
  if (value === "hubOnly") return "hub-only will leave less backlog";
  if (value === "backup") return "backup route R will leave less backlog";
  return "the configurations will tie";
}

function actualOutcome(value) {
  if (value === "hubOnly") return "hub-only leaves less backlog";
  if (value === "backup") return "backup route R leaves less backlog";
  return "the configurations tie";
}

function actualWinner(outcomes) {
  const difference = outcomes.backup.at20.backlog - outcomes.hubOnly.at20.backlog;
  return difference < 0 ? "backup" : difference > 0 ? "hubOnly" : "same";
}

window.CracktroDeck.slide({
  id: "resilience-and-finale",
  scope: true,
  css: `
    .slide.containerization.resilience-finale {
      grid-template-rows: auto auto auto minmax(0, 1fr);
      gap: 10px;
      padding-bottom: 55px;
    }
    .resilience-finale h1 {
      max-width: none;
      font-size: 58px;
    }
    .resilience-finale .resilience-zoom {
      margin: 0;
      padding: 10px 14px;
      border: 1px solid var(--rule);
      border-radius: 14px;
      background: #071824;
    }
    .resilience-finale .resilience-zoom h2 {
      margin: 0 0 5px;
      font-size: 15px;
      color: var(--signal);
    }
    .resilience-finale .resilience-scene {
      width: min(100%, 240px);
      height: auto;
      aspect-ratio: 640 / 260;
      margin-inline: auto;
      overflow: hidden;
    }
    .resilience-finale .resilience-scene svg { display: block; width: 100%; height: 100%; }
    .resilience-finale .resilience-stage {
      min-height: 2.3em;
      margin: 4px 0 0;
      color: var(--steel);
      font-size: 14px;
    }
    .resilience-finale .cr-content {
      grid-template-columns: minmax(0, .82fr) minmax(0, 1.18fr);
      gap: 14px;
      align-items: start;
    }
    .resilience-finale .resilience-context {
      display: grid;
      gap: 10px;
      min-width: 0;
    }
    .resilience-finale .resilience-panel {
      min-width: 0;
      padding: 14px;
      border: 1px solid var(--rule);
      border-radius: 14px;
      background: #0a1d29;
    }
    .resilience-finale .resilience-panel h2 {
      margin: 0 0 7px;
      font-size: 22px;
    }
    .resilience-finale .resilience-copy,
    .resilience-finale .resilience-limit {
      margin: 7px 0;
      color: var(--steel);
      font-size: 14px;
      line-height: 1.32;
    }
    .resilience-finale .resilience-limit { color: var(--muted); }
    .resilience-finale .resilience-sources { display: grid; gap: 5px; margin-top: 10px; font-size: 14px; line-height: 1.3; }
    .resilience-finale .resilience-question {
      margin: 8px 0;
      padding: 7px 9px;
      border: 1px solid var(--rule);
      border-radius: 9px;
      color: var(--steel);
      font-size: 14px;
    }
    .resilience-finale .resilience-question legend { padding: 0 4px; }
    .resilience-finale .resilience-question label { display: inline-flex; gap: 5px; align-items: center; margin: 3px 9px 3px 0; }
    .resilience-finale .resilience-question input { accent-color: var(--signal); }
    .resilience-finale .resilience-actions { display: flex; flex-wrap: wrap; gap: 7px; }
    .resilience-finale .resilience-actions button { font-size: 14px; }
    .resilience-finale .resilience-status,
    .resilience-finale .resilience-result {
      min-height: 2.4em;
      margin: 7px 0;
      color: var(--paper);
      font-size: 14px;
      line-height: 1.3;
    }
    .resilience-finale .resilience-table-wrap {
      display: grid;
      grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
      gap: 10px;
      align-items: start;
    }
    .resilience-finale .resilience-table {
      width: 100%;
      margin-top: 8px;
      border-collapse: collapse;
      font-size: 12px;
      line-height: 1.15;
      font-variant-numeric: tabular-nums;
    }
    .resilience-finale .resilience-table th,
    .resilience-finale .resilience-table td {
      padding: 3px;
      border-bottom: 1px solid var(--rule);
      text-align: right;
    }
    .resilience-finale .resilience-table th:first-child { text-align: left; }
    .resilience-finale .resilience-table thead th,
    .resilience-finale .resilience-table caption { color: var(--signal); }
    .resilience-finale .resilience-table caption { padding: 4px; text-align: left; font-weight: 700; }
    .resilience-finale .resilience-model { color: var(--muted); font-size: 12px; line-height: 1.3; }
    @media (max-width: 900px) {
      .resilience-finale .cr-content { grid-template-columns: 1fr; }
      .resilience-finale .resilience-panel { padding: 11px; }
      .resilience-finale .resilience-table-wrap { grid-template-columns: 1fr; }
    }
    @media (max-width: 520px) {
      .resilience-finale .resilience-question label { display: flex; }
    }
  `,
  build({ h }) {
    const model = new URL("../sim/network.js", import.meta.url).href;
    const zoomScenes = makeZoomScenes();
    const stageReadout = h("p", { class: "resilience-stage", "aria-live": "polite", "aria-atomic": "true" },
      zoomScenes[0].summary);
    const zoomHost = h("div", {
      class: "resilience-scene",
      role: "img",
      "aria-label": "Native vector scene: one schematic container becomes a terminal, then the fictional A/B origins, H and R hubs, and X/Y destinations. The links show topology, not geography or trade volume.",
    });
    const zoomPanel = h("section", { class: "resilience-zoom", "aria-labelledby": "resilience-zoom-title" },
      h("h2", { id: "resilience-zoom-title" }, "One orange unit persists as the frame widens"),
      zoomHost,
      stageReadout);

    const status = h("p", { class: "cr-status resilience-status", role: "status", "aria-live": "polite", "aria-atomic": "true" },
      "Starting the two same-seed synthetic network workers…");
    const predictionRadios = ["hubOnly", "backup", "same"].map(value =>
      h("input", { type: "radio", name: "resilience-finale-prediction", value }));
    const prediction = h("fieldset", { class: "resilience-question" },
      h("legend", {}, "Predict: which configuration leaves less total backlog at tick 20?"),
      ...predictionRadios.map((radio, index) => h("label", {}, radio,
        ["Hub-only", "Backup route R", "Same backlog"][index])));
    const run = h("button", { type: "button", disabled: true }, "Compare configurations");
    const reset = h("button", { type: "button", disabled: true }, "Reset");
    const result = h("p", { class: "resilience-result", "aria-live": "polite", "aria-atomic": "true" },
      "Choose a prediction before running the paired synthetic scenarios.");
    const totalsBody = h("tbody");
    const totals = h("table", { class: "resilience-table", "aria-label": "Accepted synthetic network outcomes at ticks 20 and 30" },
      h("caption", {}, "Accepted results · synthetic container units"),
      h("thead", {}, h("tr", {},
        h("th", { scope: "col" }, "Configuration"),
        h("th", { scope: "col" }, "Delivered by tick 20"),
        h("th", { scope: "col" }, "Backlog at tick 20"),
        h("th", { scope: "col" }, "Delivered by tick 30"),
        h("th", { scope: "col" }, "Backlog at tick 30"))),
      totalsBody);
    const nodeBody = h("tbody");
    const nodeTable = h("table", { class: "resilience-table", "aria-label": "Accepted backlog by fictional network node at tick 20" },
      h("caption", {}, "Where backlog sits at tick 20 · synthetic units"),
      h("thead", {}, h("tr", {},
        h("th", { scope: "col" }, "Fictional node"),
        h("th", { scope: "col" }, "Hub-only"),
        h("th", { scope: "col" }, "Backup route R"))),
      nodeBody);
    const results = h("div", { class: "resilience-table-wrap" }, totals, nodeTable);

    const evidence = h("section", { class: "resilience-panel", "aria-labelledby": "resilience-evidence-title" },
      h("span", { class: "cr-kicker" }, "EVIDENCE BOUNDARY"),
      h("h2", { id: "resilience-evidence-title" }, "Published study ≠ this simulation"),
      h("p", { class: "resilience-copy" },
        "Published causal study: Bernhofen, El-Sahli & Kneller (2016), pp. 36–50, uses a 1962–1990 bilateral product-level panel to study containerization and world trade. This slide does not reproduce it."),
      h("p", { class: "resilience-limit" },
        "Evidence gap: no exact coefficient, result-table locator or outcome-unit specification was verified; the analysis was not independently reproduced. No historical trade snapshot is used; the acquired 2005–2024 TEU series cannot test this 1962–1990 study. The worker is synthetic, not a historical estimate."),
      h("p", { class: "resilience-copy" },
        "ISO 668:2020 covers Series 1 container classification, dimensions and ratings; this orange shape is a generic schematic, not a standards drawing or dimension claim."),
      h("div", { class: "resilience-sources" },
        h("a", {
          class: "cr-evidence",
          href: "https://doi.org/10.1016/j.jinteco.2015.09.001",
          target: "_blank", rel: "noreferrer",
        }, "Bernhofen et al. (2016), Journal of International Economics 98, pp. 36–50"),
        h("a", {
          class: "cr-evidence",
          href: "https://www.iso.org/standard/76912.html",
          target: "_blank", rel: "noreferrer",
        }, "ISO 668:2020 scope and publication record"),
        h("a", { class: "cr-evidence", href: "./refresh/evidence.md" },
          "Demo evidence ledger: acquisition and reproduction limits")));
    const experiment = h("section", { class: "resilience-panel", "aria-labelledby": "resilience-model-title" },
      h("span", { class: "cr-synthetic" }, "SYNTHETIC · SEED 41 · NOT A REAL PORT"),
      h("h2", { id: "resilience-model-title" }, "Does a backup path limit propagation?"),
      h("p", { class: "resilience-copy" },
        "Both face the same closure of H (model tick indices 8–19; published steps 9–20). Hub-only keeps the central path; backup enables route R during closure. Predict, then compare accepted worker snapshots."),
      prediction,
      h("div", { class: "resilience-actions" }, run, reset),
      status, result, results,
      h("p", { class: "resilience-model" },
        "Ticks are arbitrary time units; items are synthetic containers. Generated = delivered + total undelivered backlog across ports. Tick 20 is the last closed snapshot; tick 30 is after reopening, not a fitted recovery estimate. Node values are worker backlogs. The model has no cost or fuel field, so a single path is not measured efficiency. ",
        h("a", { class: "cr-evidence", href: "./sim/network.md" }, "Model specification: Rules and units, Experiment, Reading the snapshots, and limits.")));
    const el = h("section", { class: "slide containerization resilience-finale" },
      h("header", {}, h("span", { class: "cr-kicker" }, "THE BOX THAT CHANGED THE WORLD   /   FINALE")),
      h("h1", {}, "Resilience lives in the network, not the box."),
      h("p", { class: "cr-lead" },
        "A standardized unit can scale from one box to a terminal to connected routes. Under disruption, the paths around it shape where a synthetic backlog appears."),
      h("div", { class: "cr-content" },
        h("div", { class: "resilience-context" }, zoomPanel, evidence),
        experiment));

    let workers = null;
    let visit = 0;
    let pending = false;
    let predictionChoice = null;
    let lockedPrediction = null;
    let completed = false;
    const setControls = () => {
      predictionRadios.forEach(radio => { radio.disabled = pending || !!lockedPrediction; });
      run.disabled = pending || !workers || (!lockedPrediction && !predictionChoice);
      reset.disabled = pending || !workers;
      run.textContent = !lockedPrediction ? "Compare configurations" :
        completed ? "Replay same comparison" : "Retry locked comparison";
    };
    const setPending = value => { pending = value; setControls(); };
    const clearOutcomes = () => {
      totalsBody.textContent = "";
      nodeBody.textContent = "";
      result.textContent = "Choose a prediction before running the paired synthetic scenarios.";
    };

    let desiredScenarioStep = null;
    let autoStepped = false;
    const applyRadioPrediction = choice => {
      predictionChoice = choice;
      predictionRadios.forEach(radio => { radio.checked = radio.value === choice; });
    };
    const flushScenarioStep = async () => {
      if (desiredScenarioStep === null || !workers || pending) return;
      const stepIndex = desiredScenarioStep;
      desiredScenarioStep = null;
      if (stepIndex < zoomScenes.length) {
        if (autoStepped) {
          autoStepped = false;
          await resetRuns();
        }
        return;
      }
      const choice = stepIndex === zoomScenes.length ? "hubOnly" : "backup";
      autoStepped = true;
      applyRadioPrediction(choice);
      lockedPrediction = choice;
      await runComparison();
    };

    const runComparison = async () => {
      const current = workers;
      const currentVisit = visit;
      if (!current || pending) return;
      if (!lockedPrediction) {
        if (!predictionChoice) return;
        lockedPrediction = predictionChoice;
      }
      const predictionAtRun = lockedPrediction;
      completed = false;
      setPending(true);
      clearOutcomes();
      status.textContent = `Prediction locked: ${predictedWinner(predictionAtRun)} at tick ${horizon}.`;
      try {
        await Promise.all(Object.values(current).map(worker => worker.reset()));
        const outcomes = {};
        for (const [name, worker] of Object.entries(current)) {
          await worker.seek({ step: horizon });
          const at20 = scenarioOutcome(acceptedState(worker, name, horizon));
          await worker.seek({ step: recoveryTick });
          const at30 = scenarioOutcome(acceptedState(worker, name, recoveryTick));
          outcomes[name] = { at20, at30 };
        }
        if (visit !== currentVisit || workers !== current) return;
        if (JSON.stringify(outcomes.hubOnly.at20.demand) !== JSON.stringify(outcomes.backup.at20.demand))
          throw new Error("Paired scenarios do not share the same tick-20 OD demand");
        const actual = actualWinner(outcomes);
        renderOutcomes(h, totalsBody, nodeBody, outcomes);
        const matched = actual === predictionAtRun;
        result.textContent = `Prediction: ${predictedWinner(predictionAtRun)} at tick ${horizon}. ${matched ? "Prediction matched" : "Prediction did not match"} — accepted tick-20 snapshots show ${actualOutcome(actual)}. Tick-30 values show the post-reopening state; both are synthetic, same-seed outputs.`;
        completed = true;
        status.textContent = "Comparison complete from accepted tick-20 and tick-30 worker snapshots. No historical trade volume is implied.";
      } catch (error) {
        if (visit === currentVisit && workers === current) {
          clearOutcomes();
          status.textContent = `Simulation failed: ${error?.message || "worker unavailable"}. No outcome is shown; the prediction remains locked for retry or Reset.`;
        }
      } finally {
        if (visit === currentVisit && workers === current) {
          setPending(false);
          void flushScenarioStep();
        }
      }
    };

    const resetRuns = async () => {
      const current = workers;
      const currentVisit = visit;
      if (!current || pending) return;
      setPending(true);
      clearOutcomes();
      status.textContent = "Resetting both synthetic workers…";
      try {
        await Promise.all(Object.values(current).map(worker => worker.reset()));
        if (visit === currentVisit && workers === current) {
          lockedPrediction = null;
          predictionChoice = null;
          completed = false;
          predictionRadios.forEach(radio => { radio.checked = false; });
          setControls();
          status.textContent = "Reset complete. Choose a new prediction; both workers use seed 41.";
        }
      } catch (error) {
        if (visit === currentVisit && workers === current)
          status.textContent = `Reset failed: ${error?.message || "worker unavailable"}.`;
      } finally {
        if (visit === currentVisit && workers === current) {
          setPending(false);
          void flushScenarioStep();
        }
      }
    };

    run.addEventListener("click", () => { autoStepped = false; return runComparison(); });
    reset.addEventListener("click", () => { autoStepped = false; return resetRuns(); });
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
        if (predictionChoice)
          status.textContent = `Prediction selected: ${predictedWinner(predictionChoice)} at tick ${horizon}.`;
      });
    });

    const sim = {
      autostart: false,
      sims: {
        hubOnly: { model, seed, config: {} },
        backup: { model, seed, config: { redundancy: true } },
      },
      ready(readyWorkers) {
        if (Object.keys(readyWorkers).length !== 2 ||
            Object.values(readyWorkers).some(worker => worker.status !== "READY")) {
          workers = null;
          setPending(false);
          status.textContent = "Could not start both synthetic workers. Reload this slide to try again.";
          return;
        }
        workers = readyWorkers;
        setControls();
        status.textContent = "Both same-seed workers are ready. Make a prediction before comparing.";
        void flushScenarioStep();
      },
      onError(error) {
        workers = null;
        setPending(false);
        clearOutcomes();
        status.textContent = `Worker failure: ${error?.message || "simulation unavailable"}. Reload this slide.`;
      },
    };
    const vizHooks = CracktroViz.story({
      el, host: zoomHost, scenes: zoomScenes, duration: 720,
      describe: index => zoomScenes[index].summary,
      onStep(index) { stageReadout.textContent = zoomScenes[index].summary; },
    });
    const makeStepper = globalThis.CracktroDeck?.stepper ?? globalThis.window?.CracktroDeck?.stepper;
    const totalSteps = zoomScenes.length + 1;
    const steps = makeStepper ? makeStepper(totalSteps, {
      el,
      describe: index => {
        if (index < zoomScenes.length) return zoomScenes[index].summary;
        if (index === zoomScenes.length) {
          return "Test the hub-only prediction against accepted tick-20 and tick-30 network snapshots.";
        }
        return "Compare backup route R resilience against hub-only closure at ticks 20 and 30.";
      },
      onStep(index) {
        const sceneIndex = Math.min(index, zoomScenes.length - 1);
        stageReadout.textContent = zoomScenes[sceneIndex].summary;
        desiredScenarioStep = index;
        void flushScenarioStep();
      },
    }) : {};
    const storyEnter = vizHooks.enter;
    const stepEnter = steps.enter;
    const storyLeave = vizHooks.leave;
    return {
      ...vizHooks,
      ...steps,
      el, group: "journey",
      graph: {
        ...vizHooks.graph,
        sim,
      },
      enter(direction) {
        storyEnter?.(direction);
        visit++;
        workers = null;
        pending = false;
        predictionChoice = null;
        lockedPrediction = null;
        completed = false;
        desiredScenarioStep = null;
        autoStepped = false;
        predictionRadios.forEach(radio => { radio.checked = false; });
        setControls();
        clearOutcomes();
        status.textContent = "Starting the two same-seed synthetic network workers…";
        stepEnter?.(direction);
      },
      leave() {
        storyLeave?.();
        visit++;
        workers = null;
        desiredScenarioStep = null;
        setPending(false);
      },
    };
  },
});
