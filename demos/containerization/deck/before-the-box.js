import {
  animateBreakbulkPort,
  BREAKBULK_STAGE_HIGHLIGHTS,
  createBreakbulkPortWorld,
  projectBreakbulkWarehouseSnapshot,
} from "../world/port-world.js";

const stages = [
  { id: "unloading", label: "Ship-side unloading" },
  { id: "sorting", label: "Sorting and staging" },
  { id: "handoff", label: "Reloading and inland handoff" },
];

const initialPrediction = Object.freeze({ stage: null, revealed: false });

export function transitionPrediction(state, action) {
  if (action.type === "choose") {
    if (!stages.some(stage => stage.id === action.stage)) {
      throw new RangeError(`unknown handling stage: ${action.stage}`);
    }
    return { stage: action.stage, revealed: false };
  }
  if (action.type === "reveal") {
    return state.stage ? { ...state, revealed: true } : state;
  }
  throw new TypeError(`unknown prediction action: ${action.type}`);
}

const explanation = "This scene cannot identify a slowest stage. Breakbulk cargo travels as separate pieces: unloading, sorting or staging, and reloading or handoff each add another handling interface where work can pause or need coordination. That is a mechanism to consider, not a measured queue or a claim that one stage always dominates.";

window.CracktroDeck.slide({
  id: "before-the-box",
  scope: true,
  css: `
    .slide.containerization.before-box {
      grid-template-rows: auto minmax(0, 1fr) auto;
    }
    .before-box h1 {
      font-size: 70px;
      max-width: none;
    }
    .before-box .cr-content {
      grid-template-columns: minmax(0, 1.15fr) minmax(320px, .85fr);
      grid-template-rows: minmax(0, 1fr);
    }
    .before-box .before-figure {
      display: flex;
      flex-direction: column;
      min-height: 0;
      gap: 10px;
      margin: 0;
    }
    .before-box .cr-visual {
      flex: 1 1 auto;
      min-height: 0;
    }
    .before-box .before-figure figcaption,
    .before-box .before-route,
    .before-box .before-source {
      color: var(--muted);
      font-size: 16px;
      line-height: 1.3;
    }
    .before-box .before-controls {
      min-height: 0;
      justify-content: flex-start;
      gap: 7px;
      overflow-y: auto;
    }
    .before-box .before-controls h2 {
      font-size: 32px;
    }
    .before-box .before-question {
      color: var(--steel);
      font-size: 18px;
    }
    .before-box .before-options {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 5px;
    }
    .before-box .before-controls button {
      text-align: left;
      font-size: 18px;
      padding: 6px 12px;
    }
    .before-box .cr-status {
      font-size: 16px;
    }
    .before-box .cr-evidence {
      font-size: 16px;
    }
    .before-box .before-explanation {
      border-left: 3px solid var(--cargo);
      padding-left: 12px;
      color: var(--paper);
      font-size: 17px;
    }
    .before-box .before-source {
      border-top: 1px solid var(--rule);
      padding-top: 8px;
    }
    @media (max-width: 850px) {
      .before-box .cr-content {
        grid-template-columns: 1fr;
        grid-template-rows: 300px max-content;
        overflow-y: auto;
      }
      .before-box .before-controls {
        overflow: visible;
      }
      .before-box .before-options {
        grid-template-columns: 1fr;
      }
      .before-box .cr-visual {
        min-height: 0;
      }
    }
  `,
  build({ h }) {
    const host = h("div", {
      class: "cr-visual",
      "aria-hidden": "true",
    });
    const result = h("p", {
      id: "before-box-explanation",
      class: "before-explanation",
      hidden: true,
      "aria-live": "polite",
    });
    const status = h("p", {
      class: "cr-status",
      role: "status",
      "aria-live": "polite",
    }, "Choose a handling stage, then reveal the explanation.");
    const reveal = h("button", {
      type: "button",
      disabled: true,
      "aria-controls": "before-box-explanation",
    }, "Reveal the explanation");
    const controls = stages.map(stage => h("button", {
      type: "button",
      class: "before-option",
      "data-stage": stage.id,
      "aria-pressed": "false",
      "aria-controls": "before-box-explanation",
    }, stage.label));

    let prediction = initialPrediction;
    function render(next) {
      prediction = next;
      controls.forEach(button => button.setAttribute(
        "aria-pressed",
        String(button.getAttribute("data-stage") === prediction.stage),
      ));
      reveal.disabled = !prediction.stage || prediction.revealed;
      result.hidden = !prediction.revealed;
      result.textContent = prediction.revealed ? explanation : "";
      if (prediction.revealed) {
        status.textContent = "Explanation revealed. The scene identifies no measured bottleneck.";
      } else if (prediction.stage) {
        const label = stages.find(stage => stage.id === prediction.stage).label;
        status.textContent = `Prediction recorded: ${label}. Reveal the explanation when ready.`;
      } else {
        status.textContent = "Choose a handling stage, then reveal the explanation.";
      }
    }

    let currentStep = 0;
    let warehouseRevision = 0;
    let warehouseCache;

    controls.forEach(button => button.addEventListener("click", () => {
      const stageId = button.getAttribute("data-stage");
      render(transitionPrediction(prediction, {
        type: "choose",
        stage: stageId,
      }));
    }));
    reveal.addEventListener("click", () => render(transitionPrediction(prediction, { type: "reveal" })));

    function updateScene({ camera, nodes }, frame) {
      const first = frame?.values?.["--reveal-1"] ?? 0;
      const second = frame?.values?.["--reveal-2"] ?? 0;
      const third = frame?.values?.["--reveal-3"] ?? 0;
      animateBreakbulkPort(nodes, frame);
      if (camera?.position?.set && camera?.target?.set) {
        const mix = (from, to, t) => from.map((v, i) => v + (to[i] - v) * t);
        const shipEye = [17, 16, 23], shipTarget = [-.4, 0, .9];
        const sortEye = [14.5, 14.5, 20.5], sortTarget = [1.4, .4, 2.2];
        const truckEye = [15.5, 14.8, 22], truckTarget = [.3, .2, 2.5];
        const wideEye = [17, 16, 23], wideTarget = [0, 0, 1.5];
        camera.position.set(mix(mix(mix(shipEye, sortEye, first), truckEye, second), wideEye, third));
        camera.target.set(mix(mix(mix(shipTarget, sortTarget, first), truckTarget, second), wideTarget, third));
      }
      if (frame?.values && !Object.isFrozen(frame.values)) {
        frame.values["--voxel-reveal"] = Math.min(1, .58 + .22 * first + .2 * second);
        frame.values["--voxel-highlight"] = currentStep === 0
          ? BREAKBULK_STAGE_HIGHLIGHTS.unloading
          : currentStep === 1
            ? BREAKBULK_STAGE_HIGHLIGHTS.sorting
            : currentStep === 2
              ? BREAKBULK_STAGE_HIGHLIGHTS.handoff
              : BREAKBULK_STAGE_HIGHLIGHTS.sorting;
        frame.values["--voxel-emphasis"] = currentStep === 0 ? 3 : currentStep === 1 ? 4 : currentStep === 2 ? 5 : 0;
      }
    }

    function snapshotWarehouse(frame) {
      const bucket = frame?.ambientTime > 0 ? Math.floor(frame.ambientTime * 1.4) % 6 : 0;
      if (warehouseCache?.step === currentStep && warehouseCache.bucket === bucket) {
        return warehouseCache.snapshot;
      }
      const snapshot = projectBreakbulkWarehouseSnapshot(currentStep, bucket, ++warehouseRevision);
      warehouseCache = { step: currentStep, bucket, snapshot };
      return snapshot;
    }

    const world = createBreakbulkPortWorld();
    const compiled = CracktroVoxels.compile(world, {
      host,
      snapshot: snapshotWarehouse,
      update: updateScene,
    });
    const route = h("p", { class: "before-route", "aria-live": "polite" });
    const routeLabels = [
      "Route step 0: a crate starts on the ship while gangs unlash mixed cargo.",
      "Route step 1: the crate reaches the warehouse sorting and staging bays.",
      "Route step 2: the crate reaches the truck for inland handoff.",
      "Route step 3: every piece-by-piece handoff multiplies handling interfaces.",
    ];
    const el = h("section", { class: "slide containerization before-box" },
      h("header", {},
        h("p", { class: "cr-kicker" }, "BEFORE THE BOX · CONCEPTUAL MODEL"),
        h("h1", {}, "Where can loose cargo get held up?"),
        h("p", { class: "cr-lead" },
          "Trace one breakbulk shipment through unloading, sorting and handoff. Predict a likely pinch point before opening the explanation.")),
      h("div", { class: "cr-content", tabindex: "0", role: "region", "aria-label": "Cargo scene and prediction" },
        h("figure", { class: "before-figure", "aria-labelledby": "before-box-scene-caption" },
          host,
          h("figcaption", { id: "before-box-scene-caption" },
            "Alternative: an illustrative port with separate cargo at the ship, warehouse, truck and rail wagon. A crate follows a conceptual route; the scene reports no queue or delay."),
          route),
        h("section", { class: "cr-controls before-controls", "aria-labelledby": "before-box-question" },
          h("span", { class: "cr-synthetic" }, "ILLUSTRATIVE · NOT A HISTORICAL RECONSTRUCTION"),
          h("h2", { id: "before-box-question" }, "Predict the pinch point"),
          h("p", { class: "before-question" },
            "Which handling stage do you think is most likely to hold this shipment?"),
          h("div", { class: "before-options", role: "group", "aria-label": "Choose a handling stage" }, ...controls),
          reveal,
          status,
          result,
          h("p", { class: "before-source" },
            "Historical source context: Goldberg's article concerns labor relations around containerization and handling innovation. This scene is not that article's data."),
          h("a", {
            class: "cr-evidence",
            href: "./refresh/evidence.md#model-evidence",
          }, "Model and source limitations"))),
      h("footer", { class: "cr-source" },
        "Conceptual route: ship-side unloading → sorting and staging → reload and inland handoff. No stage is presented as a measured bottleneck."));

    const { still, ...steps } = CracktroDeck.stepper(3, {
      el,
      onStep: step => {
        currentStep = step;
        route.textContent = routeLabels[step];
        if (step === 3 && !prediction.revealed) {
          result.hidden = false;
          result.textContent = explanation;
          status.textContent = "Explanation revealed. The scene identifies no measured bottleneck.";
        } else if (step < 3 && !prediction.revealed) {
          result.hidden = true;
          result.textContent = "";
          render(prediction);
        }
      },
      describe: routeLabels.slice(1),
    });
    route.textContent = routeLabels[0];
    return {
      el,
      group: "journey",
      ...steps,
      graph: {
        ambient: { targets: { water: "drift" } },
        scene3D: { ...compiled.scene, options: {
          update: updateScene,
          ...compiled.options,
        } },
        operators: { route: { op: "StepRise", params: { count: 3 } } },
        tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
          reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 850, value: 1 }],
        } },
        stepMs: 850,
        stillMs: 0,
      },
    };
  },
});
