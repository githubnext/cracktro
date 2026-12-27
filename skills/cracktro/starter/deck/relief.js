window.CracktroDeck.slide({
  id: "relief",
  css: `
    .ct-relief-preview { position:absolute; right:36px; top:194px; width:1100px; height:702px; opacity:0; pointer-events:none; }
  `,
  build({ h, s, preview, reveal, shaderPlate, shaderBase = "." }) {
    const { el, host, reading } = shaderPlate(h, 3, "Native GLSL  /  Relief", "Same map.", "More relief.",
      "Stretch the vertical axis and both peaks look steeper. Their locations and the contour values stay fixed.",
      "An oblique view of the two hills. Both summits rise together as the vertical scale increases.",
      "Analytic field   /   Interval 0.1");
    preview(el.querySelector("h1"), "title", [.04, .05, .92, .25]);
    el.append(preview(s("svg", {
      class: "ct-relief-preview", viewBox: "0 0 800 520", role: "img",
      "aria-label": "An oblique terrain surface with two peaks and a saddle, crossed by contours.",
    },
      s("path", { d: "M45 339L380 460L755 339L421 219Z", fill: "#0b2136", stroke: "#4b9d9c", "stroke-width": 5 }),
      s("path", { d: "M79 336C129 310 152 228 214 159C252 116 279 119 310 168C334 205 351 257 386 264C425 272 447 226 487 185C522 148 551 154 579 202C610 255 642 302 721 337L380 435Z", fill: "#168c8a", stroke: "#76f2cf", "stroke-width": 6, "stroke-linejoin": "round" }),
      s("path", { d: "M111 344C166 324 175 254 222 204C251 172 273 175 298 213C329 259 340 297 386 301C432 305 456 264 490 230C521 198 542 205 564 239C592 282 620 318 682 344", fill: "none", stroke: "#b1f3dc", "stroke-width": 5 }),
      s("path", { d: "M150 358C200 342 207 287 235 256C253 237 269 238 285 262C311 301 340 330 386 333C432 336 463 307 490 279C511 256 531 261 548 284C577 324 605 344 641 358", fill: "none", stroke: "#b1f3dc", "stroke-width": 5 }),
      s("path", { d: "M205 377C257 365 318 358 386 359C455 360 516 365 584 377", fill: "none", stroke: "#b1f3dc", "stroke-width": 5 }),
      s("circle", { cx: 257, cy: 157, r: 8, fill: "#ffce81" }),
      s("circle", { cx: 526, cy: 183, r: 8, fill: "#ffce81" })
    ), "visual", [.05, .34, .90, .60]));
    const slide = {
      el, group: "features",
      notes: "What: Find the same two illustrative hills and the saddle from an angle.\nWhy: One shader lifts the grid while another draws lines at the original heights. Increasing vertical scale makes the slopes look steeper without changing the underlying field.\nWhen: Use a custom material for this kind of displacement. Show the scale so viewers can distinguish a change of view from a change in data.",
    };
    if (window.location?.protocol === "file:") return slide;
    const scene = {
      camera: { type: "orthographic", height: 4.7, position: [0, 8, .01] },
      // Build the grid only when Cracktro3D enters this slide.
      get geometries() {
        const positions = [], indices = [], n = 128;
        for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) {
          const i = positions.length / 3, j = i + n + 1;
          positions.push(x/n, y/n, 0);
          if (x < n && y < n) indices.push(i, i+1, j, j, i+1, j+1);
        }
        return { grid: { positions, indices } };
      },
      materials: { land: { program: "hills" } },
      objects: [{ id: "field", geometry: "grid", material: "land" }],
    };
    const shaders = new Map([["hills", {
      shader: { vertex: `${shaderBase}/assets/shaders/land.vert`, fragment: `${shaderBase}/assets/shaders/land.frag` },
      bind: { gain: "--reveal-2" },
    }]]);
    const options = { shaders, antialias: false,
      update({ camera }, { values }) {
        const tilt = values["--reveal-1"];
        camera.position.set([tilt, 8 - 4.3 * tilt, .01 + 6 * tilt]);
      },
    };
    const steps = reveal(el, 2, {
      describe: ["Tilt the contour map", "Raise both peaks without changing their contours"] });
    return {
      ...slide, ...steps,
      graph: {
        scene3D: { ...scene, host, options },
        render(frame) {
          reading.textContent = `Vertical scale   ${frame.values["--reveal-2"].toFixed(2)}×`;
        },
        operators: { map: { op: "StepRise", params: { count: 2 } } },
        tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
          reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 900, value: 1 }],
        } },
        stepMs: 900, stillMs: 0,
      },
    };
  },
});
