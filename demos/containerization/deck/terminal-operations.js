import {
  animateTerminalPort,
  createTerminalPortWorld,
  projectTerminalYardSnapshot,
  terminalTierStory,
} from "../world/port-world.js";

const model = new URL("../sim/terminal.js", import.meta.url).href;
const horizon = 72;
const baselineTime = 24;
const formatNumber = (value, unit) => Number.isFinite(value)
  ? CracktroMeasurements.format({ value, unit, digits: Number.isInteger(value) ? 0 : 1 })
  : "unavailable";

window.CracktroDeck.slide({
  id: "terminal-operations",
  scope: true,
  css: `
    .slide.containerization.terminal-operations {
      grid-template-rows: auto minmax(0, 1fr) auto;
    }
    .terminal-operations .cr-content {
      grid-template-columns: minmax(0, 1.15fr) minmax(390px, .85fr);
      grid-template-rows: minmax(0, 1fr);
      gap: 18px;
    }
    .terminal-operations .terminal-figure {
      display: grid;
      grid-template-rows: minmax(170px, 1fr) auto auto;
      gap: 8px;
      min-height: 0;
      margin: 0;
    }
    .terminal-operations .cr-visual { min-height: 170px; }
    .terminal-operations .terminal-figure figcaption,
    .terminal-operations .terminal-limits {
      color: var(--muted);
      font-size: 15px;
      line-height: 1.25;
    }
    .terminal-operations .terminal-panel {
      display: grid;
      grid-template-rows: auto minmax(0, 1fr);
      gap: 6px;
      min-height: 0;
      min-width: 0;
    }
    .terminal-operations .terminal-scroll-hint {
      color: var(--signal);
      font-size: 14px;
      line-height: 1.25;
    }
    .terminal-operations .terminal-controls {
      display: grid;
      grid-template-columns: 1fr 1fr;
      align-content: start;
      justify-content: start;
      gap: 8px 12px;
      overflow-y: scroll;
      overscroll-behavior: contain;
      min-height: 0;
      padding: 10px 12px;
      border: 1px solid var(--rule);
      border-radius: 12px;
      scrollbar-color: var(--signal) var(--water-light);
    }
    .terminal-operations .terminal-controls:focus-visible {
      outline: 3px solid var(--cargo);
      outline-offset: -3px;
    }
    .terminal-operations .terminal-controls .cr-synthetic,
    .terminal-operations .terminal-controls h2,
    .terminal-operations .terminal-controls .terminal-beat,
    .terminal-operations .terminal-controls .terminal-prediction,
    .terminal-operations .terminal-controls .terminal-comparison,
    .terminal-operations .terminal-controls .terminal-status,
    .terminal-operations .terminal-controls .terminal-actions,
    .terminal-operations .terminal-controls .terminal-limits,
    .terminal-operations .terminal-controls .terminal-model {
      grid-column: 1 / -1;
    }
    .terminal-operations .terminal-controls h2 {
      font-size: 27px;
      line-height: 1.1;
    }
    .terminal-operations .terminal-input {
      display: grid;
      gap: 3px;
      align-content: start;
      color: var(--steel);
      font-size: 15px;
      line-height: 1.2;
    }
    .terminal-operations .terminal-input input[type="range"] { width: 100%; accent-color: var(--cargo); }
    .terminal-operations .terminal-input select { width: 100%; font-size: 15px; }
    .terminal-operations .terminal-input output {
      color: var(--paper);
      font-variant-numeric: tabular-nums;
    }
    .terminal-operations .terminal-toggle {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 42px;
      color: var(--steel);
      font-size: 15px;
    }
    .terminal-operations .terminal-toggle input { accent-color: var(--cargo); }
    .terminal-operations .terminal-bursts {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 8px;
      align-items: end;
      grid-column: 1 / -1;
    }
    .terminal-operations .terminal-bursts button,
    .terminal-operations .terminal-actions button {
      font-size: 15px;
      padding: 7px 10px;
    }
    .terminal-operations .terminal-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .terminal-operations .terminal-comparison {
      margin: 0;
      color: var(--paper);
      font-size: 15px;
      line-height: 1.25;
    }
    .terminal-operations .terminal-status {
      min-height: 2.4em;
      font-size: 15px;
      line-height: 1.25;
    }
    .terminal-operations .terminal-beat {
      color: var(--paper);
      font-size: 15px;
      line-height: 1.25;
    }
    .terminal-operations .terminal-readouts {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px 14px;
      padding: 10px 12px;
      border: 1px solid var(--rule);
      border-radius: 12px;
      background: #071824;
      font-size: 14px;
      line-height: 1.25;
      font-variant-numeric: tabular-nums;
    }
    .terminal-operations .terminal-readouts h2 {
      grid-column: 1 / -1;
      color: var(--signal);
      font-size: 16px;
      letter-spacing: .03em;
    }
    .terminal-operations .terminal-readouts p { margin: 0; }
    .terminal-operations .terminal-readouts b { color: var(--paper); }
    .terminal-operations .terminal-readouts .terminal-wide { grid-column: 1 / -1; }
    .terminal-operations .terminal-model {
      color: var(--muted);
      font-size: 14px;
      line-height: 1.2;
    }
    .terminal-operations .terminal-controls :is(button, input, select):disabled {
      cursor: not-allowed;
      opacity: .58;
    }
    .terminal-operations h1 { font-size: 68px; }
    @media (max-width: 1000px) {
      .terminal-operations .cr-content { grid-template-columns: 1fr; }
      .terminal-operations .terminal-figure { grid-template-rows: minmax(210px, 1fr) auto auto; }
    }
    @media (max-width: 600px) {
      .terminal-operations .terminal-readouts { grid-template-columns: 1fr; }
      .terminal-operations .terminal-readouts .terminal-wide { grid-column: auto; }
      .terminal-operations .terminal-controls { grid-template-columns: 1fr; }
      .terminal-operations .terminal-controls > * { grid-column: 1 !important; }
    }
  `,
  build({ h }) {
    let active;
    let visit = 0;
    let latest;
    let voxelSnapshot;
    let revision = 0;
    let offFrame;
    let waitingForSnapshot;
    let operation = 0;
    let inputRevision = 0;
    let busy = false;
    let failed = false;
    let hasOutcome = false;
    let pendingOutcome = false;
    let prediction = "";
    let runStarted = false;

    const host = h("div", {
      class: "cr-visual",
      "aria-hidden": "true",
      "data-cr-preview": "visual",
    });
    const status = h("p", {
      class: "cr-status terminal-status",
      role: "status",
      "aria-live": "polite",
      "aria-atomic": "true",
    }, "Loading the synthetic terminal worker…");
    const beat = h("p", { class: "terminal-beat", "aria-live": "polite" });
    const readoutLabels = {
      imports: "Imports",
      exports: "Exports",
      transshipment: "Transshipment",
      yard: "Yard",
      queues: "Queues",
      resources: "Resources",
      pressures: "Accumulated pressure",
      bottleneck: "Model bottleneck",
    };
    const counts = Object.fromEntries([
      "imports", "exports", "transshipment", "yard", "queues", "resources", "pressures", "bottleneck",
    ].map(key => [key, h("p", {
      class: key === "bottleneck" || key === "pressures" ? "terminal-wide" : "",
    }, `${readoutLabels[key]} · waiting for an accepted worker snapshot.`)]));
    const output = (name, label, initial, min, max, step = 1) => {
      const input = h("input", {
        id: `terminal-${name}`, type: "range", min, max, step, value: initial,
        "aria-label": label,
      });
      const value = h("output", { for: `terminal-${name}` }, String(initial));
      input.addEventListener("keydown", event => {
        if (!event.altKey && !event.ctrlKey && !event.metaKey &&
            ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(event.key)) {
          event.stopPropagation();
        }
      });
      input.addEventListener("input", () => { value.textContent = input.value; });
      return {
        input, value,
        el: h("label", { class: "terminal-input", for: `terminal-${name}` },
          h("span", {}, label), input, value),
      };
    };
    const select = (name, label, options) => {
      const input = h("select", { id: `terminal-${name}`, "aria-label": label },
        ...options.map(([value, text]) => h("option", { value }, text)));
      input.addEventListener("keydown", event => {
        if (!event.altKey && !event.ctrlKey && !event.metaKey &&
            ["ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown", " ", "Enter"].includes(event.key)) {
          event.stopPropagation();
        }
      });
      return {
        input,
        el: h("label", { class: "terminal-input", for: `terminal-${name}` },
          h("span", {}, label), input),
      };
    };

    const controls = {
      cranes: output("cranes", "Vessel cranes", 2, 1, 8),
      berths: output("berths", "Berths", 2, 1, 8),
      yardCapacity: output("yard-capacity", "Yard capacity (cargo units)", 30, 1, 200),
      railShare: output("rail-share", "Import rail share", .3, 0, 1, .05),
      outboundCapacity: output("outbound-capacity", "Outbound loads per vessel", 12, 1, 24),
      yardPriority: select("yard-priority", "Outbound yard-pick priority", [
        ["ARRIVAL_ORDER", "Arrival order"],
        ["EXPORTS_FIRST", "Exports first"],
        ["TRANSSHIPMENT_FIRST", "Transshipment first"],
      ]),
    };
    const outage = h("input", {
      id: "terminal-crane-outage", type: "checkbox",
      "aria-label": "Crane outage",
    });
    const outageLabel = h("label", { class: "terminal-toggle", for: "terminal-crane-outage" },
      outage, h("span", {}, "Crane outage"));
    const gateBurst = output("gate-burst", "Export-truck burst (1–10 trucks)", 5, 1, 10);
    const vesselBurst = select("vessel-burst", "Inbound vessel burst (1–3 vessels)", [
      ["1", "1 vessel"], ["2", "2 vessels"], ["3", "3 vessels"],
    ]);
    const addGateBurst = h("button", { type: "button", disabled: true }, "Add export trucks");
    const addVesselBurst = h("button", { type: "button", disabled: true }, "Schedule vessels");
    const run = h("button", { type: "button", disabled: true }, "Run to 72 h");
    const reset = h("button", { type: "button", disabled: true }, "Reset to baseline");
    const queues = {
      berth: ["Vessels waiting for a berth", "vesselQueueHours"],
      crane: ["Berthed work waiting for a crane", "cranePressureHours"],
      yard: ["Cargo waiting for yard space", "yardPressureHours"],
      departure: ["Imports waiting for ground departure", "departureQueueHours"],
      gate: ["Export trucks at the gate", "gateQueueHours"],
    };
    const predict = select("prediction", "Predict the largest accumulated queue at 72 h", [
      ["", "Choose a queue (optional)"],
      ...Object.entries(queues).map(([value, [text]]) => [value, text]),
    ]);
    predict.el.setAttribute("class", "terminal-input terminal-prediction");
    predict.input.disabled = true;
    const comparison = h("p", { class: "terminal-comparison", "aria-live": "polite" });
    const replay = h("button", { type: "button", disabled: true }, "Replay run");
    const inputs = [
      ...Object.entries(controls).map(([name, control]) => [control.input, name]),
      [outage, "craneOutage"],
      [gateBurst.input, "gateBurstCount"],
      [vesselBurst.input, "vesselBurstCount"],
      [addGateBurst, "gateBurst"],
      [addVesselBurst, "vesselBurst"],
    ];
    let animatedVoxelCache;
    let pendingStepScenario = null;

    function currentVoxelSnapshot(frame) {
      if (!voxelSnapshot) return undefined;
      const bucket = frame?.ambientTime > 0 ? Math.floor(frame.ambientTime * 1.25) % 4 : 0;
      if (bucket === 0 || !latest?.state?.yard) return voxelSnapshot;
      if (animatedVoxelCache?.base === voxelSnapshot && animatedVoxelCache.bucket === bucket) {
        return animatedVoxelCache.snapshot;
      }
      const snapshot = projectTerminalYardSnapshot(latest.state, ++revision, bucket);
      animatedVoxelCache = { base: voxelSnapshot, bucket, snapshot };
      return snapshot;
    }

    function updateScene({ camera, nodes }, frame) {
      const reveal = frame?.values?.["--reveal-1"] ?? 0;
      const outcome = frame?.values?.["--reveal-2"] ?? 0;
      const disruption = frame?.values?.["--reveal-3"] ?? 0;
      const relief = frame?.values?.["--reveal-4"] ?? 0;
      const mix = (from, to, amount) => from.map((value, i) => value + (to[i] - value) * amount);
      const overviewPosition = [17, 16, 23], overviewTarget = [0, 0, 1.5];
      const yardPosition = [9, 10, 12], yardTarget = [4, 1, 3.2];
      const resolvedPosition = [14, 13, 22], resolvedTarget = [1, .7, 1.5];
      const disruptionPosition = [12.2, 11.8, 18.5], disruptionTarget = [.4, .9, .8];
      const reliefPosition = [16, 15, 22.5], reliefTarget = [.8, .6, 1.8];
      if (camera?.position?.set && camera?.target?.set) {
        camera.position.set(
          mix(mix(mix(mix(overviewPosition, yardPosition, reveal), resolvedPosition, outcome), disruptionPosition, disruption), reliefPosition, relief),
        );
        camera.target.set(
          mix(mix(mix(mix(overviewTarget, yardTarget, reveal), resolvedTarget, outcome), disruptionTarget, disruption), reliefTarget, relief),
        );
      }
      animateTerminalPort(nodes, frame, latest?.state);
      if (frame?.values && !Object.isFrozen(frame.values)) {
        const yardUnits = latest?.state?.yard ?? 0;
        const maxTier = Math.max(0, Math.min(4, Math.floor(Math.max(0, yardUnits - 1) / 40)));
        const cycleTier = frame?.ambientTime > 0 ? Math.floor(frame.ambientTime * 1.1) % (maxTier + 1) : maxTier;
        frame.values["--yard-reveal"] = Math.min(1, .72 + .28 * reveal);
        frame.values["--yard-highlight"] = yardUnits > 0 ? terminalTierStory(cycleTier) : 0;
        const priority = latest?.state?.yardPriority;
        frame.values["--yard-emphasis"] = priority === "TRANSSHIPMENT_FIRST" ? 3
          : priority === "EXPORTS_FIRST" || prediction === "gate" ? 2
            : prediction === "berth" || prediction === "departure" ? 1 : 0;
      }
    }

    const compiled = CracktroVoxels.compile(createTerminalPortWorld(), {
      host,
      snapshot: currentVoxelSnapshot,
      update: updateScene,
    });

    const el = h("section", { class: "slide containerization terminal-operations" },
      h("header", {},
        h("p", { class: "cr-kicker" }, "SYNTHETIC PORT · OPERATE THE QUEUES"),
        h("h1", {}, "Where does cargo wait next?"),
        h("p", { class: "cr-lead" },
          "Start from a seeded snapshot. Change one resource or selection rule, then inspect the accepted cargo and queue outcomes.")),
      h("div", { class: "cr-content" },
        h("figure", { class: "terminal-figure", "aria-labelledby": "terminal-scene-caption" },
          host,
          h("figcaption", { id: "terminal-scene-caption" },
            "One voxel represents one abstract cargo unit, colored by class. Stable packing shows counts only: the model has no physical storage coordinates or storage policy."),
          h("section", { class: "terminal-readouts", "aria-label": "Accepted terminal model readouts" },
            h("h2", {}, "Accepted model state"),
            counts.imports, counts.exports, counts.transshipment, counts.yard,
            counts.queues, counts.resources, counts.pressures, counts.bottleneck)),
        h("div", { class: "terminal-panel" },
          h("p", { class: "terminal-scroll-hint", id: "terminal-scroll-hint" },
            "Scroll the controls ↓ to run, compare and see model limits."),
          h("section", {
            class: "cr-controls terminal-controls", "aria-labelledby": "terminal-control-title",
            "aria-describedby": "terminal-scroll-hint", tabindex: "0",
          },
            h("span", { class: "cr-synthetic" }, "SYNTHETIC · UNCALIBRATED MODEL OUTPUT"),
            h("h2", { id: "terminal-control-title" }, "Intervene, then compare"),
            beat,
            predict.el,
            controls.cranes.el, controls.berths.el, controls.yardCapacity.el,
            controls.railShare.el, controls.outboundCapacity.el, controls.yardPriority.el,
            outageLabel,
            h("div", { class: "terminal-bursts" }, gateBurst.el, addGateBurst),
            h("div", { class: "terminal-bursts" }, vesselBurst.el, addVesselBurst),
            h("div", { class: "terminal-actions" }, run, reset, replay),
            comparison,
            status,
            h("p", { class: "terminal-limits" },
              "Yard priority selects the next eligible export/transshipment unit; it does not model where cargo sits. The displayed bottleneck is the model's largest accumulated pressure duration; pressures can overlap and are not causal attribution."),
            h("a", { class: "cr-evidence terminal-model", href: "./sim/README.md" },
              "Synthetic model, assumptions and limits")))),
      h("footer", { class: "cr-source" },
        "72 simulated hours · fixed seed · no historical productivity, calibrated rates or physical storage positions."));

    function clearReadouts(message = "No accepted state is available.") {
      for (const [key, field] of Object.entries(counts)) {
        field.textContent = `${readoutLabels[key]} · ${message}`;
      }
    }

    function renderPrediction() {
      const picked = queues[prediction]?.[0];
      const state = latest?.state;
      const hours = key => formatNumber(state[queues[key][1]], "queue-hours");
      let text;
      if (failed) {
        text = "No outcome to compare. Reset to make a new prediction.";
      } else if (runStarted && !busy && state?.time >= horizon) {
        const leader = queues[state.bottleneck]?.[0];
        const outcome = leader ? `${leader} led with ${hours(state.bottleneck)}` : "no queue accumulated pressure";
        text = picked
          ? `${prediction === state.bottleneck ? "Match" : "No match"}. You predicted: ${picked} (${hours(prediction)}). Accepted 72 h model outcome: ${outcome}.`
          : `No prediction was made before this run. Accepted 72 h model outcome: ${outcome}. Reset to predict a new run.`;
      } else if (runStarted) {
        text = picked
          ? `Prediction locked: ${picked}. Compare at the accepted 72 h outcome.`
          : "No prediction was made before this run. Reset to predict a new run.";
      } else {
        text = picked
          ? `Prediction captured: ${picked}. It locks when the run starts.`
          : "Before running, predict which queue will accumulate the most waiting.";
      }
      if (comparison.textContent !== text) comparison.textContent = text;
    }

    function setControls() {
      const atHorizon = latest?.state?.time >= horizon;
      const locked = !active || busy || failed;
      predict.input.disabled = locked || atHorizon || runStarted;
      for (const [control] of inputs) control.disabled = locked || atHorizon;
      run.disabled = locked || atHorizon;
      addGateBurst.disabled = locked || atHorizon;
      addVesselBurst.disabled = locked || atHorizon;
      reset.disabled = !active || busy;
      replay.disabled = !active || busy || failed || !hasOutcome;
      renderPrediction();
    }

    function reflectInputs(snapshot) {
      const values = snapshot.inputs ?? {};
      for (const [name, control] of Object.entries(controls)) {
        if (values[name] === undefined) continue;
        const value = String(values[name]);
        control.input.value = value;
        if (control.value) control.value.textContent = name === "railShare" ?
          `${Math.round(Number(value) * 100)}%` : value;
      }
      if (values.craneOutage !== undefined) outage.checked = Boolean(values.craneOutage);
    }

    function renderState(state) {
      const number = value => formatNumber(value);
      counts.imports.textContent = `Imports · ${number(state.importOnVessels)} aboard · ${number(state.importYard)} yard/outbound queue · ${number(state.importDeparted)} departed`;
      counts.exports.textContent = `Exports · ${number(state.gateWaiting)} gate queue · ${number(state.exportYard)} yard · ${number(state.exportDeparted)} loaded`;
      counts.transshipment.textContent = `Transshipment · ${number(state.transshipmentOnVessels)} aboard · ${number(state.transshipmentYard)} yard · ${number(state.transshipmentDeparted)} loaded`;
      counts.yard.textContent = `Yard · ${number(state.yard)} units · ${number(state.yardReserved)} reserved / ${number(state.yardCapacity)} effective capacity · peak ${number(state.peakYardReserved)}`;
      counts.queues.textContent = `Queues · ${number(state.queuedVessels)} vessels · ${number(state.gateWaiting)} export trucks (service included) · ${number(state.importYard)} imports awaiting ground departure`;
      counts.resources.textContent = `Resources · cranes ${number(state.busyCranes)}/${number(state.cranes)} busy (target ${number(state.requestedCranes)}; ${number(state.unloadingCranes)} unloading, ${number(state.loadingCranes)} loading) · berths ${number(state.occupiedBerths)}/${number(state.berths)} (target ${number(state.requestedBerths)}) · rail ${Math.round(state.railShare * 100)}% · outage ${state.craneOutage ? "on" : "off"} · outbound cap ${number(state.outboundCapacity)}/vessel · ${state.yardPriority.replaceAll("_", " ").toLowerCase()}`;
      counts.pressures.textContent = `Accumulated pressure · vessel ${number(state.vesselQueueHours)} h · crane ${number(state.cranePressureHours)} h · yard ${number(state.yardPressureHours)} h · import departure ${number(state.departureQueueHours)} h · gate ${number(state.gateQueueHours)} h`;
      counts.bottleneck.textContent = `Model bottleneck: ${state.bottleneck} · labor use ${number(state.laborHours)} crew-hours · handling moves ${number(state.handlingMoves)} · accepted time ${number(state.time)} h`;
    }

    function settleSnapshot(snapshot) {
      if (!waitingForSnapshot) return;
      const waiting = waitingForSnapshot;
      if (waiting.q !== active || waiting.visit !== visit || snapshot.position.time !== waiting.time) return;
      waitingForSnapshot = undefined;
      waiting.resolve(snapshot);
    }

    function accept(snapshot, q, token) {
      if (active !== q || visit !== token || !snapshot) return;
      if (snapshot.error) {
        failRun(new Error(snapshot.error), q, token);
        return;
      }
      if (snapshot.runId && q.runId && snapshot.runId !== q.runId) return;
      latest = snapshot;
      if (snapshot.state?.time >= horizon) runStarted = true;
      try {
        voxelSnapshot = projectTerminalYardSnapshot(snapshot.state, ++revision);
      } catch (error) {
        failRun(error, q, token);
        return;
      }
      renderState(snapshot.state);
      reflectInputs(snapshot);
      setControls();
      settleSnapshot(snapshot);
    }

    function waitForAccepted(q, token, time) {
      if (active !== q || visit !== token) return Promise.reject(new Error("This slide visit has ended."));
      if (latest?.position?.time === time && (!latest.runId || !q.runId || latest.runId === q.runId)) {
        return Promise.resolve(latest);
      }
      return new Promise((resolve, reject) => {
        waitingForSnapshot?.reject(new Error("Snapshot request superseded."));
        waitingForSnapshot = { q, visit: token, time, resolve, reject };
      });
    }

    function failRun(error, q, token) {
      if (active !== q || visit !== token) return;
      failed = true;
      busy = false;
      latest = undefined;
      voxelSnapshot = undefined;
      clearReadouts("Worker failed; stale results cleared.");
      setControls();
      status.textContent = `Simulation failed: ${error?.message || "worker unavailable"}. Reset to retry or revisit this slide.`;
      waitingForSnapshot?.reject(error);
      waitingForSnapshot = undefined;
    }

    async function moveTo(time, message, q = active, token = visit) {
      if (!q || active !== q || token !== visit) return false;
      const thisOperation = ++operation;
      busy = true;
      setControls();
      status.textContent = message;
      try {
        const accepted = waitForAccepted(q, token, time);
        await Promise.all([q.seek({ time }), accepted]);
        if (active !== q || token !== visit || thisOperation !== operation) return false;
        failed = false;
        busy = false;
        setControls();
        return true;
      } catch (error) {
        if (active === q && token === visit && thisOperation === operation) failRun(error, q, token);
        return false;
      }
    }

    async function runToHorizon() {
      if (!active) {
        pendingOutcome = true;
        return;
      }
      if (busy || failed) return;
      const q = active, token = visit;
      runStarted = true;
      const complete = await moveTo(horizon, "Running the intervention to the 72 h horizon…", q, token);
      if (complete && active === q && token === visit) {
        hasOutcome = true;
        status.textContent = "Run complete. Every yard voxel and text count comes from the accepted 72 h worker snapshot.";
        setControls();
      }
    }

    async function resetToBaseline() {
      if (!active || busy) return;
      const q = active, token = visit;
      const thisOperation = ++operation;
      busy = true;
      failed = false;
      hasOutcome = false;
      prediction = "";
      predict.input.value = "";
      runStarted = false;
      latest = undefined;
      voxelSnapshot = undefined;
      clearReadouts("Resetting to the seeded no-intervention baseline…");
      setControls();
      status.textContent = "Resetting the worker and restoring its seeded baseline…";
      try {
        const accepted = waitForAccepted(q, token, 0);
        await Promise.all([q.reset(), accepted]);
        if (active !== q || token !== visit || thisOperation !== operation) return;
        const baseline = waitForAccepted(q, token, baselineTime);
        await Promise.all([q.seek({ time: baselineTime }), baseline]);
        if (active !== q || token !== visit || thisOperation !== operation) return;
        steps.reset();
        failed = false;
        busy = false;
        status.textContent = "Reset complete. Seeded baseline accepted at 24 h; controls are ready.";
        setControls();
      } catch (error) {
        if (active === q && token === visit && thisOperation === operation) failRun(error, q, token);
      }
    }

    async function replayRun() {
      if (!active || busy || failed || !hasOutcome) return;
      const q = active, token = visit;
      const thisOperation = ++operation;
      busy = true;
      setControls();
      status.textContent = "Replaying the same seed and journaled interventions…";
      try {
        let accepted = waitForAccepted(q, token, 0);
        await Promise.all([q.seek({ time: 0 }), accepted]);
        if (active !== q || token !== visit || thisOperation !== operation) return;
        accepted = waitForAccepted(q, token, horizon);
        await Promise.all([q.seek({ time: horizon }), accepted]);
        if (active !== q || token !== visit || thisOperation !== operation) return;
        busy = false;
        hasOutcome = true;
        status.textContent = "Replay complete. The same seeded trace and journaled interventions reproduced the run.";
        setControls();
      } catch (error) {
        if (active === q && token === visit && thisOperation === operation) failRun(error, q, token);
      }
    }

    async function sendInput(values, label) {
      if (!active || busy || failed || latest?.state?.time >= horizon) return;
      const q = active, token = visit, request = ++inputRevision;
      try {
        await q.input(values);
        if (active === q && token === visit && request === inputRevision) {
          status.textContent = `${label} applied at ${Number(latest?.position?.time ?? 0).toFixed(1)} simulated hours.`;
        }
      } catch (error) {
        if (active === q && token === visit && request === inputRevision) {
          status.textContent = `Intervention rejected: ${error?.message || "worker unavailable"}. The last accepted state remains shown.`;
        }
      }
    }

    for (const [name, control] of Object.entries(controls)) {
      const event = name === "yardPriority" ? "change" : "input";
      control.input.addEventListener(event, () => {
        const value = name === "yardPriority" ? control.input.value :
          name === "railShare" ? Number(control.input.value) : Number(control.input.value);
        void sendInput({ [name]: value }, `${control.input.getAttribute("aria-label")} setting`);
      });
    }
    outage.addEventListener("change", () => void sendInput({ craneOutage: outage.checked }, "Crane outage"));
    addGateBurst.addEventListener("click", () =>
      void sendInput({ gateBurst: Number(gateBurst.input.value) }, `${gateBurst.input.value} export trucks scheduled`));
    addVesselBurst.addEventListener("click", () =>
      void sendInput({ vesselBurst: Number(vesselBurst.input.value) }, `${vesselBurst.input.value} inbound vessels scheduled`));
    predict.input.addEventListener("change", () => {
      if (predict.input.disabled) return;
      prediction = predict.input.value;
      renderPrediction();
    });
    run.addEventListener("click", runToHorizon);
    reset.addEventListener("click", resetToBaseline);
    replay.addEventListener("click", replayRun);

    async function runScenario(scenarioInputs, label) {
      if (!active) {
        pendingStepScenario = { inputs: scenarioInputs, label };
        return;
      }
      if (failed) return;
      const q = active, token = visit;
      const thisOperation = ++operation;
      busy = true;
      setControls();
      status.textContent = `${label}: resetting to baseline and seeking to 72 h…`;
      try {
        let accepted = waitForAccepted(q, token, 0);
        await Promise.all([q.reset(), accepted]);
        if (active !== q || token !== visit || thisOperation !== operation) return;
        accepted = waitForAccepted(q, token, baselineTime);
        await Promise.all([q.seek({ time: baselineTime }), accepted]);
        if (active !== q || token !== visit || thisOperation !== operation) return;
        if (scenarioInputs && Object.keys(scenarioInputs).length > 0) {
          await q.input(scenarioInputs);
          if (active !== q || token !== visit || thisOperation !== operation) return;
        }
        runStarted = true;
        accepted = waitForAccepted(q, token, horizon);
        await Promise.all([q.seek({ time: horizon }), accepted]);
        if (active !== q || token !== visit || thisOperation !== operation) return;
        busy = false;
        hasOutcome = true;
        status.textContent = `Run complete (${label}). Every yard voxel and text count comes from the accepted 72 h worker snapshot.`;
        setControls();
      } catch (error) {
        if (active === q && token === visit && thisOperation === operation) failRun(error, q, token);
      }
    }

    const beats = [
      "Step 1 · Snapshot: seeded no-intervention state at 24 h.",
      "Step 2 · Intervention: inspect the yard, predict a queue or adjust a lever.",
      "Step 3 · Baseline 72 h: compare with the accepted 72 h schedule.",
      "Step 4 · Disruption: crane outage and +2 inbound vessels at 72 h.",
      "Step 5 · Relief: 4 cranes, 50% rail share and transshipment-first at 72 h.",
    ];
    const steps = CracktroDeck.stepper(4, {
      el,
      describe: beats.slice(1),
      onStep(step, _total, meta) {
        beat.textContent = beats[step];
        if (step === 2) {
          if (meta?.direction < 0 && latest?.state?.time >= horizon) {
            void runScenario({}, "Baseline schedule");
          } else {
            void runToHorizon();
          }
        } else if (step === 3) {
          void runScenario({ craneOutage: true, vesselBurst: 2 }, "Crane outage + surge");
        } else if (step === 4) {
          void runScenario({ cranes: 4, railShare: .5, yardPriority: "TRANSSHIPMENT_FIRST" }, "4 cranes + 50% rail relief");
        } else if (step <= 1 && meta?.direction < 0 && latest?.state?.time > baselineTime) {
          void moveTo(baselineTime, "Returning to the 24 h intervention snapshot…");
        }
      },
    });
    beat.textContent = beats[0];

    const worldScene = {
      ...compiled.scene,
      options: {
        update: updateScene,
        ...compiled.options,
      },
    };

    const slide = {
      el,
      group: "journey",
      ...steps,
      notes: "Synthetic, uncalibrated discrete-event terminal model. Step 1 establishes the seeded snapshot; Step 2 captures an optional queue prediction and invites bounded resource, arrival and selection-rule interventions; Step 3 seeks to the fixed 72-hour horizon; Step 4 tests a crane outage and vessel surge; Step 5 tests crane, rail and transshipment relief. Replay keeps the locked prediction; Reset clears it. Yard voxels show accepted cargo-class counts packed for display, not physical storage positions.",
      graph: {
        ambient: { targets: { water: "drift" } },
        scene3D: worldScene,
        operators: { yardReveal: { op: "StepRise", params: { count: 4 } } },
        tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
          reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 850, value: 1 }],
        } },
        stepMs: 850,
        stillMs: 0,
        sim: {
          autostart: false,
          sims: { terminal: { model, seed: 41, config: { horizon } } },
          ready({ terminal }) {
            const token = visit;
            if (terminal.status === "FAILED") {
              active = terminal;
              failRun(terminal.error || new Error("worker initialization failed"), terminal, token);
              return;
            }
            active = terminal;
            failed = false;
            offFrame?.();
            offFrame = terminal.onFrame(snapshot => accept(snapshot, terminal, token));
            const initial = terminal.latest();
            if (initial) accept(initial, terminal, token);
            void (async () => {
              const moved = await moveTo(baselineTime, "Seeking the seeded baseline snapshot…", terminal, token);
              if (!moved || active !== terminal || token !== visit) return;
              status.textContent = "Baseline accepted at 24 h. Change a control, then run to the horizon.";
              setControls();
              if (pendingStepScenario) {
                const nextScenario = pendingStepScenario;
                pendingStepScenario = null;
                await runScenario(nextScenario.inputs, nextScenario.label);
              } else if (pendingOutcome) {
                pendingOutcome = false;
                await runToHorizon();
              }
            })();
          },
          onError(error) {
            if (active) failRun(error, active, visit);
          },
        },
      },
      enter(direction) {
        visit++;
        operation++;
        inputRevision++;
        active = undefined;
        latest = undefined;
        voxelSnapshot = undefined;
        failed = false;
        busy = false;
        hasOutcome = false;
        pendingOutcome = false;
        pendingStepScenario = null;
        animatedVoxelCache = undefined;
        prediction = "";
        predict.input.value = "";
        runStarted = false;
        waitingForSnapshot?.reject(new Error("This slide visit ended."));
        waitingForSnapshot = undefined;
        offFrame?.();
        offFrame = undefined;
        clearReadouts("Waiting for an accepted worker snapshot.");
        status.textContent = "Loading the synthetic terminal worker…";
        setControls();
        steps.enter(direction);
      },
      leave() {
        visit++;
        operation++;
        inputRevision++;
        offFrame?.();
        offFrame = undefined;
        waitingForSnapshot?.reject(new Error("This slide visit ended."));
        waitingForSnapshot = undefined;
        active = undefined;
        latest = undefined;
        voxelSnapshot = undefined;
        busy = false;
        setControls();
      },
    };
    return slide;
  },
});
