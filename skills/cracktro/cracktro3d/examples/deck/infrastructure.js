/* global CracktroDeck, study */
CracktroDeck.slide({
  id: "infrastructure",
  build({ h }) {
    const mint = "#69f5db", gold = "#ffca72";
    const stops = [
      ["infra.gateway", "Gateway routes the write", mint],
      ["infra.server", "Two servers can handle it", mint],
      ["data.database", "One database stores it", gold],
    ];
    const sites = [
      ["edge", 0, 0, 2],
      ["west", 1, -1.55, 0],
      ["east", 1, 1.55, 0],
      ["store", 2, 0, -2],
    ];
    const objects = [];
    for (const side of [-1, 1]) for (const z of [-1, 1]) {
      objects.push({ id: `route-${side}-${z}`, position: [side * .775, -.5, z],
        scale: [.06, .06, 2.53], rotation: [0, -side * z * .66, 0], color: "#6a9ab8" });
    }
    for (const [id, tier, x, z] of sites) {
      objects.push({ id, position: [x, -.5, z], geometry: "cylinder", scale: [1.4, .22, 1.4], color: "#416481" });
      objects.push({ id: `${id}-rim`, position: [x, -.37, z], geometry: "cylinder",
        scale: [1.32, .04, 1.32], material: "unlit", color: tier === 2 ? "#655333" : "#205559" });
    }
    for (const [id, tier, x, z] of sites.slice().reverse()) {
      objects.push({ id: `${id}-mark`, icon: stops[tier][0], color: stops[tier][2],
        position: [x, .83, z], scale: [.94, .94, 1] });
    }
    const { el, readout, scene3D } = study(h, 1, "Infrastructure", "Two servers.", "One store.",
      "Follow a write behind the gateway. Either server can take the request, but both depend on the same database.",
      "The gateway branches to two servers. Their routes converge on one database.",
      { camera: { type: "orthographic", height: 6 }, objects }, {
        total: 1,
        update({ camera, nodes }, { values }) {
          const first = values["--reveal-1"], last = values["--reveal-2"];
          camera.position.set([2 * (first - last), 3 + 3 * first, 7]);
          const focus = [1 - first, first - last, last];
          for (const [id, tier] of sites) nodes.get(`${id}-mark`).opacity = .48 + .52 * focus[tier];
        },
      });
    const { still, ...steps } = CracktroDeck.stepper(2, {
      el, describe: stops.slice(1).map(([, label]) => label),
      onStep(i) {
        const [icon, label, color] = stops[i];
        readout.replaceChildren(CracktroDeck.icons.svg(icon, { size: 44, color, mode: "spatial", label: "" }), label);
      },
    });
    return { group: "dark", el, ...steps, graph: {
      scene3D, operators: { tour: { op: "StepRise", params: { count: 2 } } },
      tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
        reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 850, value: 1 }],
      } },
      stepMs: 850, stillMs: 0,
    } };
  },
});
