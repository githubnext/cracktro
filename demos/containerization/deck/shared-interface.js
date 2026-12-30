import { createContainerCadSpec } from "../world/port-world.js";

const inspections = [
  {
    id: "lifting",
    label: "Lifting · crane",
    text: "A crane's lifting equipment must engage compatible corner interfaces to lift the container as a unit.",
    markers: ["lift-marker"],
  },
  {
    id: "stacking",
    label: "Stacking · ship",
    text: "Stacking depends on compatible corner geometry so containers and their supports can align.",
    markers: ["stack-upper-marker", "stack-lower-marker"],
  },
  {
    id: "securing",
    label: "Securing · truck & train",
    text: "Truck and rail equipment must meet compatible container interfaces to secure the load for travel.",
    markers: ["secure-marker"],
  },
];

window.CracktroDeck.slide({
  id: "shared-interface",
  scope: true,
  css: `
    .slide.containerization.shared-interface {
      grid-template-rows: auto minmax(0, 1fr) auto;
    }
    .shared-interface h1 {
      max-width: none;
      font-size: 64px;
    }
    .shared-interface .cr-lead {
      max-width: none;
    }
    .shared-interface .cr-content {
      grid-template-columns: minmax(0, 1.15fr) minmax(320px, .85fr);
    }
    .shared-interface .interface-figure {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-height: 0;
      margin: 0;
    }
    .shared-interface .cr-visual {
      flex: 1 1 auto;
      min-height: 300px;
    }
    .shared-interface .interface-figure figcaption {
      color: var(--muted);
      font-size: 16px;
      line-height: 1.3;
    }
    .shared-interface .interface-controls {
      justify-content: center;
      gap: 10px;
    }
    .shared-interface .interface-controls h2 {
      font-size: 32px;
    }
    .shared-interface .interface-options {
      display: grid;
      gap: 7px;
    }
    .shared-interface .interface-options button {
      text-align: left;
      font-size: 18px;
    }
    .shared-interface .interface-result {
      min-height: 4.5em;
      border-left: 3px solid var(--cargo);
      padding-left: 12px;
      font-size: 19px;
    }
    .shared-interface .interface-limits {
      color: var(--muted);
      font-size: 16px;
      line-height: 1.3;
    }
    @media (max-width: 850px) {
      .shared-interface .cr-content { grid-template-columns: 1fr; }
      .shared-interface .cr-visual { min-height: 240px; }
      .shared-interface .interface-result { min-height: 0; }
    }
  `,
  build({ h }) {
    const host = h("div", {
      class: "cr-visual",
      "aria-hidden": "true",
      "data-cr-preview": "visual",
    });
    let selected = inspections[0];
    let scene;
    const result = h("p", {
      id: "interface-result",
      class: "interface-result",
      "aria-live": "polite",
    }, selected.text);
    const buttons = inspections.map(item => h("button", {
      type: "button",
      "data-inspection": item.id,
      "aria-pressed": String(item === selected),
      "aria-controls": "interface-result",
    }, item.label));

    buttons.forEach((button, index) => button.addEventListener("click", () => {
      selected = inspections[index];
      buttons.forEach((other, otherIndex) => other.setAttribute(
        "aria-pressed", String(index === otherIndex),
      ));
      result.textContent = selected.text;
      if (scene) showSelection(scene);
    }));

    function showSelection({ nodes }) {
      for (const item of inspections) for (const id of item.markers) {
        nodes.get(id).visible = Number(item === selected);
      }
    }

    const cad = createContainerCadSpec();
    cad.explosion = "--reveal-1";
    for (const part of cad.parts) {
      if (part.id === "container-corner-interface-0") part.explode = [0, -.3, 0];
      if (part.id === "container-corner-interface-1") part.explode = [0, .3, 0];
    }
    const marker = (id, y, direction) => ({
      id, shape: "box", size: [.18, .12, .18], position: [-1.29, y, .28],
      color: "#f5bd57", explode: [0, direction * .3, 0],
      bind: { "position.z": { signal: "--reveal-2", from: .55, to: .28 } },
    });
    cad.parts.push(marker("lift-marker", .85, 1),
      marker("stack-upper-marker", .85, 1), marker("stack-lower-marker", -.85, -1),
      marker("secure-marker", -.85, -1));
    const stage = h("p", { class: "interface-limits", "aria-live": "polite" });
    const stages = [
      "Whole corner: select an operation to show its schematic contact points.",
      "Separated corner interfaces: their positions are exaggerated for inspection.",
      "Contact markers move toward the selected interfaces; they are not equipment drawings.",
    ];
    const el = h("section", { class: "slide containerization shared-interface" },
      h("header", {},
        h("p", { class: "cr-kicker" }, "THE SHARED INTERFACE"),
        h("h1", {}, "The box connects the equipment"),
        h("p", { class: "cr-lead" },
          "Compatible geometry makes the container an engineered interface between ship, crane, truck and train.")),
      h("div", { class: "cr-content" },
        h("figure", { class: "interface-figure", "aria-labelledby": "interface-caption" },
          host,
          h("figcaption", { id: "interface-caption" },
            "Illustrative, normalized CAD detail, not to scale: a corrugated wall meets a corner post with schematic upper and lower corner interfaces. The openings are not an engineering specification."),
          stage),
        h("section", { class: "cr-controls interface-controls", "aria-labelledby": "interface-prompt" },
          h("span", { class: "cr-synthetic" }, "ILLUSTRATIVE · NOT TO SCALE"),
          h("h2", { id: "interface-prompt" }, "Inspect an operation"),
          h("div", { class: "interface-options", role: "group", "aria-label": "Inspect an operation" }, ...buttons),
          result,
          h("p", { class: "interface-limits" },
            "TEU (twenty-foot equivalent unit) is a container-capacity unit: a 40-foot container counts as two TEU. It is not a measurement of this model."),
          h("a", { class: "cr-evidence", href: "https://unctadstat.unctad.org/datacentre/report-info/US.ContPortThroughput" }, "UNCTAD · container port throughput metadata"),
          h("a", { class: "cr-evidence", href: "./refresh/evidence.md#model-evidence" }, "Model and evidence limitations"))),
      h("footer", { class: "cr-source" },
        h("a", { class: "cr-evidence", href: "https://www.iso.org/standard/76912.html" }, "ISO 668:2020 · Scope"),
        " · The corner detail is a schematic, not an ISO drawing."));

    const steps = CracktroDeck.stepper(2, {
      el, describe: stages.slice(1),
      onStep: step => { stage.textContent = stages[step]; },
    });
    stage.textContent = stages[0];
    return {
      el,
      group: "journey",
      notes: "What: This illustrative, normalized corner detail separates upper and lower interfaces and marks schematic contact points.\nWhy: Compatible geometry connects lifting, stacking and securing; the model is not a standards drawing.\nWhen: Select an operation, then advance twice to separate the interfaces and bring its markers closer. TEU is a capacity unit, not a dimension of this model.",
      ...steps,
      graph: {
        ambient: { targets: { cad: "drift" } },
        scene3D: { cad, host, options: {
          update(current, frame) {
            scene = current;
            showSelection(current);
            const ambient = frame?.ambientTime ?? 0;
            if (ambient > 0 && current.camera?.position && current.camera?.target) {
              const tau = Math.PI * 2;
              const yaw = .24 * Math.sin((tau * ambient) / 9);
              const lift = .14 * Math.sin((tau * ambient) / 6);
              const dx = current.camera.position[0] - current.camera.target[0];
              const dz = current.camera.position[2] - current.camera.target[2];
              const cos = Math.cos(yaw);
              const sin = Math.sin(yaw);
              current.camera.position[0] = current.camera.target[0] + dx * cos - dz * sin;
              current.camera.position[1] += lift;
              current.camera.position[2] = current.camera.target[2] + dx * sin + dz * cos;
              const pulse = .045 * (.5 - .5 * Math.cos((tau * ambient) / 2.2));
              for (const id of selected.markers) {
                const markerNode = current.nodes.get(id);
                if (markerNode?.position) markerNode.position[2] += pulse;
              }
            }
          },
        } },
        operators: { sequence: { op: "StepRise", params: { count: 2 } } },
        tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
          reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 850, value: 1 }],
        } },
        stepMs: 850,
        stillMs: 0,
      },
    };
  },
});
