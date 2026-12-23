/* global CracktroDeck, plate */
CracktroDeck.slide({
  id: "relief",
  loop: { bindings: { "--gain": ".85 + .45 * sin(t * .785398163)", "--eye": "1.6 * cos(t * .785398163)" },
    cycleMs: 8000, stillMs: 1200 },
  build({ h }) {
    const { el, host, reading } = plate(h, 3, "Native GLSL  /  Relief", "Same map.", "More relief.",
      "Stretch the vertical axis and both peaks look steeper. Their locations and the contour values stay fixed.",
      "An oblique view of the two hills. Both summits rise together as the vertical scale increases.",
      "Analytic field   /   Interval 0.1");
    const positions = [], indices = [], n = 128;
    for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) {
      const i = positions.length / 3, j = i + n + 1;
      positions.push(x/n, y/n, 0);
      if (x < n && y < n) indices.push(i, i+1, j, j, i+1, j+1);
    }
    const scene = {
      camera: { type: "orthographic", height: 4.15, position: [1, 3.7, 6], target: [0, .48, 0], bind: { "position.x": "--eye" } },
      geometries: { grid: { positions, indices } },
      materials: { land: { program: "hills" } },
      objects: [{ id: "field", geometry: "grid", material: "land" }],
    };
    const shaders = new Map([["hills", {
      shader: { vertex: "./land.vert", fragment: "./land.frag" }, bind: { gain: "--gain" },
    }]]);
    const view = CracktroDeck.scene3D(el, scene, { host, shaders, antialias: false });
    return { el, group: "dark", ...view, tick(t, frame) {
      reading.textContent = `Vertical scale   ${frame.values["--gain"].toFixed(2)}×`;
      view.tick(t, frame);
    } };
  },
});
