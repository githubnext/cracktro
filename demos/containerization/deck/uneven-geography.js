const model = new URL("../sim/network.js", import.meta.url).href;
const horizon = 20;
const scenarios = {
  open: { label: "Hub open (reference)", config: { noDisruption: true } },
  closure: { label: "Hub closes; no alternate route", config: {} },
  alternate: { label: "Hub closes; route R enabled", config: { redundancy: true } },
};
const ports = [
  ["A", "Origin"],
  ["B", "Origin"],
  ["H", "Main hub"],
  ["R", "Alternate hub"],
  ["X", "Destination"],
  ["Y", "Destination"],
];

function acceptedState(worker, name) {
  const snapshot = worker.latest();
  const state = snapshot?.state;
  if (state?.tick !== horizon || snapshot?.position?.step !== horizon ||
      !Number.isInteger(state.generated) || !Number.isInteger(state.delivered) ||
      !Number.isInteger(state.backlog) || !Array.isArray(state.ports)) {
    throw new Error(`Missing accepted tick-${horizon} snapshot for ${name}`);
  }
  return state;
}

function portBacklog(state, id) {
  const port = state.ports.find(item => item.id === id);
  if (!port || !Number.isInteger(port.backlog)) throw new Error(`Missing backlog for ${id}`);
  return port.backlog;
}

window.CracktroDeck.slide({
  id: "uneven-geography",
  scope: true,
  css: `
    .slide.containerization.uneven-geography {
      grid-template-rows: auto minmax(0, 1fr);
    }
    .uneven-geography .cr-content {
      grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr);
      gap: 18px;
    }
    .uneven-geography .geography-panel {
      min-width: 0;
      padding: 18px;
      border: 1px solid var(--rule);
      border-radius: 16px;
      background: #0a1d29;
    }
    .uneven-geography .geography-evidence {
      display: flex;
      flex-direction: column;
      min-height: 0;
    }
    .uneven-geography .geography-scroll-hint {
      color: var(--signal);
      font-size: 14px;
      line-height: 1.4;
    }
    .uneven-geography .geography-evidence-scroll {
      min-height: 0;
      overflow-y: scroll;
      scrollbar-color: var(--signal) var(--water-light);
      padding-right: 10px;
    }
    .uneven-geography .geography-evidence-scroll:focus-visible {
      outline: 3px solid var(--cargo);
      outline-offset: -3px;
    }
    .uneven-geography .geography-panel h2 {
      margin: 0 0 8px;
      font-size: 25px;
    }
    .uneven-geography .geography-copy,
    .uneven-geography .geography-limit {
      color: var(--steel);
      font-size: 15px;
      line-height: 1.3;
    }
    .uneven-geography .geography-limit { color: var(--muted); }
    .uneven-geography .geography-controls { display: grid; gap: 10px; }
    .uneven-geography .geography-controls label,
    .uneven-geography .geography-prediction {
      color: var(--steel);
      font-size: 15px;
    }
    .uneven-geography .geography-controls select { width: 100%; margin-top: 5px; }
    .uneven-geography .geography-prediction {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
      margin: 0;
      padding: 8px 10px;
      border: 1px solid var(--rule);
      border-radius: 10px;
    }
    .uneven-geography .geography-prediction legend { padding: 0 4px; }
    .uneven-geography .geography-prediction label { display: flex; align-items: center; gap: 5px; }
    .uneven-geography .geography-prediction input { accent-color: var(--signal); }
    .uneven-geography .geography-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .uneven-geography .geography-actions button { font-size: 15px; }
    .uneven-geography .geography-status,
    .uneven-geography .geography-result {
      min-height: 2.4em;
      color: var(--paper);
      font-size: 15px;
      line-height: 1.3;
    }
    .uneven-geography .geography-table {
      width: 100%;
      margin-top: 10px;
      border-collapse: collapse;
      font-size: 14px;
      font-variant-numeric: tabular-nums;
    }
    .uneven-geography .geography-table th,
    .uneven-geography .geography-table td {
      padding: 6px;
      border-bottom: 1px solid var(--rule);
      text-align: right;
    }
    .uneven-geography .geography-table th:first-child { text-align: left; }
    .uneven-geography .geography-table thead th { color: var(--signal); }
    @keyframes geography-bar-grow {
      from { opacity: 0.3; transform: scaleX(0.15); }
      to { opacity: 1; transform: scaleX(1); }
    }
    @keyframes geography-row-rise {
      from { opacity: 0.35; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0px); }
    }
    .uneven-geography .geography-bar {
      display: inline-block; height: 8px; border-radius: 4px; background: var(--cargo);
      margin-right: 7px; vertical-align: middle; transform-origin: left center;
    }
    .uneven-geography.active .geography-bar.cr-motion {
      animation: geography-bar-grow 0.45s ease-out both paused;
    }
    .uneven-geography.active .geography-table tbody tr.cr-motion {
      animation: geography-row-rise 0.45s ease-out both paused;
    }
    .uneven-geography .geography-sources { font-size: 14px; line-height: 1.35; }
    .uneven-geography .geography-sources a { margin-right: 10px; }
    .uneven-geography .geography-small { color: var(--muted); font-size: 13px; line-height: 1.3; }
    @media (max-width: 850px) {
      .uneven-geography .cr-content { grid-template-columns: 1fr; }
      .uneven-geography .geography-panel { padding: 13px; }
    }
  `,
  build({ h }) {
    let workers = null;
    let visit = 0;
    let pending = false;
    let prediction = null;
    let lockedScenario = null;
    let completed = false;

    const status = h("p", {
      class: "cr-status geography-status",
      role: "status",
      "aria-live": "polite",
      "aria-atomic": "true",
    }, "Loading the synthetic network workers…");
    const scenario = h("select", { "aria-label": "Hub and route scenario" },
      h("option", { value: "closure" }, "Hub closes; keep traffic on the main path"),
      h("option", { value: "alternate" }, "Hub closes; enable alternate route R"));
    const predictions = ["more", "fewer", "same"].map(value =>
      h("input", { type: "radio", name: "geography-prediction", value }));
    const predictionGroup = h("fieldset", { class: "geography-prediction" },
      h("legend", {}, "Predict: by tick 20, selected case delivers…"),
      ...predictions.map((radio, index) =>
        h("label", {}, radio, ["more units", "fewer units", "the same"][index])));
    const run = h("button", { type: "button", disabled: true }, "Run comparison");
    const reset = h("button", { type: "button", disabled: true }, "Reset");
    const result = h("p", { class: "geography-result", "aria-live": "polite", "aria-atomic": "true" },
      "Choose a hub scenario and prediction before comparing. No outcome here is a real-world winners-and-losers measure.");
    const summaryBody = h("tbody");
    const distributionBody = h("tbody");
    const summary = h("table", {
      class: "geography-table",
      "aria-label": "Accepted synthetic delivery and backlog outcomes at tick 20",
    },
    h("thead", {}, h("tr", {},
      h("th", { scope: "col" }, "Scenario"),
      h("th", { scope: "col" }, "Delivered units"),
      h("th", { scope: "col" }, "Undelivered units"))),
    summaryBody);
    const distribution = h("table", {
      class: "geography-table",
      "data-cr-chart": "",
      "aria-label": "Accepted synthetic backlog by fictional network node at tick 20",
    },
    h("thead", {}, h("tr", {},
      h("th", { scope: "col" }, "Fictional node / role"),
      h("th", { scope: "col" }, "Hub-open reference"),
      h("th", { scope: "col" }, "Selected case"),
      h("th", { scope: "col" }, "Difference"))),
    distributionBody);
    const controls = h("section", { class: "geography-panel", "aria-labelledby": "geography-question" },
      h("span", { class: "cr-kicker" }, "MAKE A PREDICTION"),
      h("h2", { id: "geography-question" }, "Where does the queue land?"),
      h("p", { class: "geography-copy" },
        "The fictional network sends four origin-to-destination flows through hub H. Choose whether a backup path is available, then predict deliveries against the same-seed, hub-open reference."),
      h("div", { class: "geography-controls" },
        h("label", {}, "Intervention to test", scenario),
        predictionGroup,
        h("div", { class: "geography-actions" }, run, reset),
        status, result));
    const evidenceScroll = h("div", {
      class: "geography-evidence-scroll",
      role: "region",
      tabindex: "0",
      "aria-labelledby": "geography-evidence-title",
      "aria-describedby": "geography-scroll-hint",
    },
      h("p", { class: "geography-copy" },
        "The table reports exact worker outputs for a fictional 6-node network at tick 20. “Difference” is selected-case backlog minus hub-open backlog; zero is unchanged. It does not represent jobs, wages, emissions, port rankings or historical relocation."),
      summary, distribution,
      h("p", { class: "geography-small" },
        "Model: seed 73; 20 discrete ticks; one synthetic unit per container. Hub H closes during ticks 8–19; route R is enabled only in the alternate-path case. Port handling and link capacities, random demand, queue ordering and limits are specified in ",
        h("a", { class: "cr-evidence", href: "./sim/network.md" }, "the model rules"),
        ". Results are illustrative, uncalibrated and not a statistical guarantee."),
      h("h3", {}, "Reported records—not measured causal effects"),
      h("p", { class: "geography-copy" },
        h("a", {
          class: "cr-evidence", href: "https://fraser.stlouisfed.org/files/docs/publications/bls/bls_1568_1968.pdf",
          target: "_blank", rel: "noreferrer",
        }, "BLS Bulletin 1568"),
        " reports the October 18, 1960 supplemental mechanization agreement's $29 million fund, including $1.5 million agreed in 1959, financed over 5.5 years to protect fully registered longshoremen against expected work-opportunity reductions through earnings guarantees, retirement and related protections. These are contract terms in nominal 1960 USD—not realized job losses. Locator: printed p. 5 (PDF p. 12)."),
      h("p", { class: "geography-copy" },
        h("a", {
          class: "cr-evidence", href: "https://portoflosangeles.org/kmedia/getmedia/3fad9979-f2cb-4b3d-bf82-687434cbd628/2023-Air-Emissions-Inventory",
          target: "_blank", rel: "noreferrer",
        }, "The Port’s Executive Summary / Table ES.5"),
        " reports 2023 TEU throughput 15% above 2005, with emissions declining across pollutants/source categories except higher CO2e for harbor craft and cargo-handling equipment; total CO2e still declined. This is the Port’s reported inventory comparison, not locally acquired or recomputed data and not a causal estimate. The report notes a 2005 ocean-going-vessel reclassification; pollutant units and exact magnitudes could not be checked, so none are reproduced. Report reuse terms were not verified."),
      h("p", { class: "geography-copy" },
        "Goldberg’s 1973 ILO article remains qualitative context (pp. 253–279); page-level claim review is pending. No employment time series or port-relocation counts are verified. The World Bank’s 2023 Port Performance Index concerns modern vessel-time performance, not historical labor effects; it is not used for a ranking. The linked BTS program is source discovery only. The BLS PDF was checked; the Port inventory PDF refused automated download, so no inventory data were acquired."),
      h("p", { class: "geography-sources" },
        h("a", {
          class: "cr-evidence", href: "https://researchrepository.ilo.org/esploro/outputs/journalArticle/Longshoremen-and-the-modernisation-of-cargo/995274990002676",
          target: "_blank", rel: "noreferrer",
        }, "Goldberg (1973), pp. 253–279 · qualitative, page review pending"),
        h("a", {
          class: "cr-evidence", href: "https://openknowledge.worldbank.org/entities/publication/87d77e6d-6b7b-4bbe-b292-ae0f3b4827e8",
          target: "_blank", rel: "noreferrer",
        }, "World Bank CPPI 2023 · modern vessel-time context"),
        h("a", {
          class: "cr-evidence", href: "https://www.bts.gov/ports",
          target: "_blank", rel: "noreferrer",
        }, "BTS Port Performance · source discovery only"),
        h("a", { class: "cr-evidence", href: "./refresh/evidence.md" }, "Evidence ledger and unavailable sources")));
    evidenceScroll.addEventListener("keydown", event => {
      if (!event.altKey && !event.ctrlKey && !event.metaKey &&
          ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) {
        event.stopPropagation();
      }
    });
    const evidence = h("section", { class: "geography-panel geography-evidence", "aria-labelledby": "geography-evidence-title" },
      h("span", { class: "cr-synthetic" }, "SYNTHETIC SCENARIOS · NOT PORT MEASUREMENTS"),
      h("h2", { id: "geography-evidence-title" }, "A model can show where pressure moves"),
      h("p", { class: "geography-scroll-hint", id: "geography-scroll-hint" },
        "Scroll evidence and sources ↓ · focus the panel and use ↑/↓ or Page Up/Down"),
      evidenceScroll);
    const el = h("section", { class: "slide containerization uneven-geography" },
      h("header", {},
        h("span", { class: "cr-kicker" }, "TRADE-OFFS / WHO CARRIES THE QUEUE?"),
        h("h1", {}, "Routes shift who carries the queue"),
        h("p", { class: "cr-lead" },
          "A network can redistribute pressure. The historical labor and environmental balance remains unmeasured here.")),
      h("div", { class: "cr-content" }, controls, evidence));

    const clearResults = () => {
      summaryBody.textContent = "";
      distributionBody.textContent = "";
      result.textContent = "Choose a hub scenario and prediction before comparing. No outcome here is a real-world winners-and-losers measure.";
    };
    const updateControls = () => {
      const locked = !!lockedScenario;
      scenario.disabled = pending || locked;
      predictions.forEach(radio => { radio.disabled = pending || locked; });
      run.disabled = pending || !workers || (!locked && !prediction);
      reset.disabled = pending || !workers;
      run.textContent = !locked ? "Run comparison" :
        completed ? "Replay same comparison" : "Retry locked comparison";
    };
    const setPending = value => {
      pending = value;
      updateControls();
    };
    scenario.addEventListener("change", () => {
      autoStepped = false;
      clearResults();
      updateControls();
    });
    predictions.forEach(radio => {
      radio.addEventListener("keydown", event => {
        if (!event.altKey && !event.ctrlKey && !event.metaKey &&
            ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(event.key)) {
          event.stopPropagation();
        }
      });
      radio.addEventListener("change", () => {
        autoStepped = false;
        if (radio.checked) prediction = radio.value;
        updateControls();
      });
    });
    scenario.addEventListener("keydown", event => {
      if (!event.altKey && !event.ctrlKey && !event.metaKey &&
          ["ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown", " ", "Enter"].includes(event.key)) {
        event.stopPropagation();
      }
    });

    const renderOutcome = (reference, selected, choice) => {
      summaryBody.textContent = "";
      distributionBody.textContent = "";
      summaryBody.append(
        h("tr", {},
          h("th", { scope: "row" }, "Hub open (reference)"),
          h("td", {}, String(reference.delivered)),
          h("td", {}, String(reference.backlog))),
        h("tr", {},
          h("th", { scope: "row" }, scenarios[choice].label),
          h("td", {}, String(selected.delivered)),
          h("td", {}, String(selected.backlog))));
      const maxAfter = Math.max(1, ...ports.map(([id]) => portBacklog(selected, id)));
      for (const [id, role] of ports) {
        const before = portBacklog(reference, id);
        const after = portBacklog(selected, id);
        const difference = after - before;
        const barWidth = Math.max(6, Math.round((after / maxAfter) * 56));
        const bar = h("span", {
          class: "geography-bar cr-motion",
          "data-cr-chart-mark": "",
          "aria-hidden": "true",
          style: `width:${barWidth}px`,
        });
        const row = h("tr", { class: "cr-motion" },
          h("th", { scope: "row" }, `${id} · ${role}`),
          h("td", {}, String(before)),
          h("td", {}, bar, String(after)),
          h("td", {}, `${difference > 0 ? "+" : ""}${difference}`));
        distributionBody.append(row);
      }
      const difference = selected.delivered - reference.delivered;
      const actual = difference > 0 ? "more" : difference < 0 ? "fewer" : "the same";
      const matched = actual === lockedPrediction;
      const deliveryText = actual === "the same"
        ? "delivered the same number of units as the hub-open reference"
        : `delivered ${actual} units than the hub-open reference`;
      result.textContent = `Prediction: ${lockedPrediction} delivered units. ${matched ? "Match" : "Not a match"} — the selected case ${deliveryText}. The node table shows where synthetic backlog changed; it is not a real-world winners-and-losers measure.`;
      return actual;
    };

    let lockedPrediction = null;
    let desiredScenarioStep = null;
    let autoStepped = false;
    const scenarioSteps = [
      null,
      { choice: "closure", prediction: "fewer" },
      { choice: "alternate", prediction: "fewer" },
    ];
    const applyRadioPrediction = choice => {
      prediction = choice;
      predictions.forEach(radio => { radio.checked = radio.value === choice; });
    };
    const flushScenarioStep = async () => {
      if (desiredScenarioStep === null || !workers || pending) return;
      const stepIndex = desiredScenarioStep;
      desiredScenarioStep = null;
      const preset = scenarioSteps[stepIndex] ?? null;
      if (!preset) {
        if (autoStepped) {
          autoStepped = false;
          await resetComparison();
        }
        return;
      }
      autoStepped = true;
      scenario.value = preset.choice;
      applyRadioPrediction(preset.prediction);
      lockedScenario = preset.choice;
      lockedPrediction = preset.prediction;
      await runComparison();
    };
    const runComparison = async () => {
      const current = workers;
      const currentVisit = visit;
      if (!current || pending) return;
      if (!lockedScenario) {
        if (!prediction) return;
        lockedScenario = scenario.value || "closure";
        lockedPrediction = prediction;
      }
      const choice = lockedScenario;
      setPending(true);
      completed = false;
      clearResults();
      status.textContent = `Prediction locked. Computing same-seed snapshots through tick ${horizon}…`;
      try {
        await Promise.all(Object.values(current).map(worker => worker.reset()));
        await Promise.all(Object.values(current).map(worker => worker.seek({ step: horizon })));
        if (visit !== currentVisit || workers !== current) return;
        const reference = acceptedState(current.open, "hub-open reference");
        const selected = acceptedState(current[choice], choice);
        renderOutcome(reference, selected, choice);
        completed = true;
        updateControls();
        status.textContent = "Comparison complete from accepted worker snapshots. All displayed outcomes are synthetic.";
      } catch (error) {
        if (visit === currentVisit && workers === current) {
          clearResults();
          status.textContent = `Simulation failed: ${error?.message || "worker unavailable"}. No outcome shown; retry or reset.`;
        }
      } finally {
        if (visit === currentVisit && workers === current) {
          setPending(false);
          void flushScenarioStep();
        }
      }
    };
    const resetComparison = async () => {
      const current = workers;
      const currentVisit = visit;
      if (!current || pending) return;
      setPending(true);
      clearResults();
      status.textContent = "Resetting the seeded synthetic workers…";
      try {
        await Promise.all(Object.values(current).map(worker => worker.reset()));
        if (visit === currentVisit && workers === current) {
          lockedScenario = null;
          lockedPrediction = null;
          prediction = null;
          completed = false;
          predictions.forEach(radio => { radio.checked = false; });
          updateControls();
          status.textContent = "Reset complete. Choose a scenario and prediction; no historical data is loaded.";
        }
      } catch (error) {
        if (visit === currentVisit && workers === current) {
          status.textContent = `Reset failed: ${error?.message || "worker unavailable"}.`;
        }
      } finally {
        if (visit === currentVisit && workers === current) {
          setPending(false);
          void flushScenarioStep();
        }
      }
    };
    run.addEventListener("click", () => { autoStepped = false; return runComparison(); });
    reset.addEventListener("click", () => { autoStepped = false; return resetComparison(); });

    const sim = {
      autostart: false,
      sims: Object.fromEntries(Object.entries(scenarios).map(([name, spec]) => [name, {
        model, seed: 73, config: spec.config,
      }])),
      ready(handles) {
        if (Object.keys(handles).length !== 3 ||
            Object.values(handles).some(worker => worker.status !== "READY")) {
          workers = null;
          setPending(false);
          status.textContent = "Could not start the synthetic workers. Reload this slide to try again.";
          return;
        }
        workers = handles;
        updateControls();
        status.textContent = "Workers ready. Record a prediction, then run the comparison.";
        void flushScenarioStep();
      },
      onError(error) {
        workers = null;
        setPending(false);
        clearResults();
        status.textContent = `Worker failure: ${error?.message || "simulation unavailable"}. Reload this slide.`;
      },
    };
    const makeStepper = globalThis.CracktroDeck?.stepper ?? globalThis.window?.CracktroDeck?.stepper;
    const steps = makeStepper ? makeStepper(2, {
      el,
      describe: [
        "Run the hub-closure scenario without a backup path and inspect per-node backlog buildup at tick 20.",
        "Run the alternate-route R scenario during hub closure and inspect how queue pressure shifts across nodes.",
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
          sequence: { op: "StepRise", params: { count: 2 }, context: { "--enter": "track:reveal" } },
        },
        tracks: {
          version: 1, bpm: 60, rowsPerBeat: 1000,
          tracks: { reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 650, value: 1 }] },
        },
        stepMs: 650,
        stillMs: 0,
      },
      enter(direction) {
        visit++;
        workers = null;
        lockedScenario = null;
        lockedPrediction = null;
        prediction = null;
        completed = false;
        desiredScenarioStep = null;
        autoStepped = false;
        if (el.dataset) el.dataset.motionBeat = "0";
        scenario.value = "closure";
        predictions.forEach(radio => { radio.checked = false; });
        setPending(false);
        clearResults();
        status.textContent = "Loading the synthetic network workers…";
        stepEnter?.(direction);
      },
      leave() {
        visit++;
        workers = null;
        desiredScenarioStep = null;
        setPending(false);
      },
    };
  },
});
