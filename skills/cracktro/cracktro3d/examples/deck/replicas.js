/* global CracktroDeck, study */
CracktroDeck.slide({
  id: "replicas",
  build({ h }) {
    const gold = "#ffbe60", mint = "#63f6df";
    function store(id, position, color, channel) {
      const children = [
        { id: `${id}-base`, geometry: "cylinder", scale: [1.52,.1,1.52], position: [0,-.45,0], color: "#203e55" },
        { id: `${id}-rim`, geometry: "cylinder", scale: [1.45,.02,1.45], position: [0,-.39,0], color, material: "unlit" },
      ];
      for (let i = 0; i < 3; i++) {
        children.push({ id: `${id}-disk${i}`, geometry: "cylinder", color: "#557995",
          position: [0,i*.24-.22,0], scale: [1.2,.22,1.2] },
        { id: `${id}-band${i}`, geometry: "cylinder", color, material: "unlit",
          position: [0,i*.24-.118,0], scale: [1.205,.035,1.205], bind: channel ? { opacity: channel } : {} });
      }
      children.push({ id: `${id}-record`, geometry: "cylinder", color, position: [0,.395,0],
        scale: [.54,.05,.54], bind: channel ? { opacity: channel } : {} });
      return { id, position, children };
    }
    const scene = {
      camera: { position: [0,2.8,5.45], target: [0,.23,0], bind: { "position.x": "--reveal-1" } },
      geometries: {
        rails: { mode: "lines", positions: [0,1,-1, -1.34,0,.62, 0,1,-1, 1.34,0,.62] },
      },
      objects: [
        { id: "rails", geometry: "rails", color: "#7fadc6" },
        store("primary", [0,1,-1], gold),
        store("west", [-1.34,0,.62], mint, "--reveal-1"),
        store("east", [1.34,0,.62], mint, "--reveal-2"),
        ...[-1,1].map((side, i) => ({
          id: `route${i}`, position: [0,1,-1], bind: { "scale.x": `--reveal-${i+1}`, "scale.y": `--reveal-${i+1}`, "scale.z": `--reveal-${i+1}` },
          children: [{ id: `path${i}`, geometry: "cylinder", material: "unlit", color: mint,
            position: [side*.67,-.5,.81], scale: [.035,2.33,.035], rotation: [2.015,side*.691,0] }],
        })),
      ],
    };
    const { el, host, readout } = study(h, 1, "Replication", "One write.", "Three copies.",
      "The primary accepts a write. Each replica stores its own copy, so losing one disk need not erase the record.",
      "One primary disk sends the same record to two separate replicas.");
    const labels = ["Primary written", "First replica written", "Both replicas written"];
    const { still, ...steps } = CracktroDeck.stepper(2, { el, onStep: i => { readout.textContent = labels[i]; }, describe: labels.slice(1) });
    return { group: "dark", el, ...steps,
      graph: {
        scene3D: { ...scene, host },
        soundtrack: {
          reflection: { instrument: "drone", notes: [66], bind: {
            gain: { source: "--reveal-1", range: [0, .023] },
            pan: { source: "--reveal-2", range: [-.55, .55] },
          } },
        },
        operators: { copies: { op: "StepRise", params: { count: 2 } } },
        tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
          reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 850, value: 1 }],
        } },
        stepMs: 850, stillMs: 0,
      },
    };
  },
});
