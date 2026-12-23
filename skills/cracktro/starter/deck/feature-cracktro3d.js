window.CracktroDeck.slide({
  id: "feature-cracktro3d",
  css: `
    .slide.ct.ct-cubes { display: block; padding: 176px 140px;
      background: radial-gradient(ellipse 640px 580px at 70% 46%, #19344c, transparent), #080f1b; }
    .ct-cubes .ct-cubes-kicker { font: 500 23px var(--mono); letter-spacing: .12em; text-transform: uppercase; color: #83f3cd; }
    .ct-cubes h2 { margin: 36px 0; font-size: 100px; letter-spacing: -.04em; }
    .ct-cubes p { margin: 0; width: 670px; min-height: 140px; font: 400 36px/1.35 var(--sans); color: #d3deef; }
    .ct-cubes code { display: block; width: fit-content; font-size: 26px; color: #83f3cd; padding-top: 24px; border-top: 2px solid #476579; }
    .ct-cubes-grid { position: absolute; left: 940px; top: 94px; }
    .ct-cubes[data-rendered] .ct-cubes-grid { display: none; }
  `,
  build({ h, s, steps }) {
    const colors = ["#75ffcc", "#64bcff", "#b19aff"];
    const cells = Array.from({ length: 9 }, (_, i) => [i % 3 - 1, Math.floor(i / 3) - 1]);
    const layers = colors.map((color, i) => ({
      id: `layer${i}`, position: [0, 0, 1 - i], rotation: [0, i === 0 ? Math.PI : 0, 0],
      children: [{
        id: `plane${i}`, bind: i === 1 ? {} : { "position.z": "--reveal-2" },
        children: cells.map(([x, y], j) => ({
          id: `cube${i}-${j}`, color, position: [x, y, 0], scale: [.94, .94, .94],
        })),
      }],
    }));
    const scene = {
      camera: { type: "orthographic", height: 8.4, position: [0, 0, 10] },
      light: [.5, .9, .8],
      objects: [{ id: "stack", position: [3, .3, 0], bind: { "rotation.x": "--reveal-1" },
        children: [{ id: "grid", rotation: [0, 0, Math.PI / 4], children: layers }] }],
    };
    const labels = [
      "From above, nine squares hide the depth of the stack.",
      "Tilt the stack. Two more layers come into view.",
      "Three layers of nine make 27 cubes. Even the center cube counts.",
    ];
    const caption = h("p", { "aria-hidden": "true" });
    const planes = colors.map(color => s("g", { fill: color },
      cells.map(([x, y]) => s("rect", { x: 118 * x - 55, y: 118 * y - 55, width: 110, height: 110 }))));
    const figure = h("div", { role: "img" },
      s("svg", { class: "ct-cubes-grid", width: 810, height: 810, viewBox: "-405 -405 810 810", "aria-hidden": "true" }, [...planes].reverse()));
    const el = h("section", { class: "slide ct features ct-cubes" },
      h("div", { class: "ct-cubes-kicker" }, "Features · Cracktro3D"),
      h("h2", {}, "How many", h("br", {}), "cubes?"), caption,
      h("code", {}, "CracktroDeck.scene3D(el, scene)"), figure);
    const controls = steps(el, 2, {
      figure: { el: figure, labels }, describe: labels.slice(1),
      onStep(i) {
        caption.textContent = labels[i];
        const gap = [0, 105, 260][i];
        planes.forEach((plane, j) => plane.setAttribute("transform",
          `translate(0 ${(j - 1) * gap}) scale(1 ${i ? .52 : 1}) rotate(45)`));
      },
    });
    const file = window.location?.protocol === "file:";
    const view = file ? null : window.CracktroDeck.scene3D(el, scene);
    return {
      id: "feature-cracktro3d", group: "features", el, ...view, ...controls,
      ...(file ? { loop: "legacy" } : { graph: {
        operators: { layers: { op: "StepRise", params: { count: 2 } } },
        tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
          reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 800, value: -1.28 }],
        } },
        stepMs: 800,
      } }),
      enter(dir) { controls.enter(dir); return view?.enter(dir); },
      still() { controls.still(); return view?.still(); },
      reading: { blocks: [
        { type: "text", text: "The top view hides two layers. Tilting the stack reveals three layers of nine cubes, including one cube completely enclosed by its neighbors. The total is 27." },
        { type: "text", text: "CracktroDeck.scene3D(el, scene) puts a transparent canvas behind the whole slide. The first StepRise output tilts the stack. The second slides the outer layers in opposite directions. The camera stays fixed." },
        { type: "code", text: JSON.stringify(scene.objects[0].bind) },
      ] },
      notes: "What: Count the cubes in this illustrative stack, including the hidden center.\nWhy: A top view hides depth. Cracktro3D moves the whole group, then just its outer layers.\nWhen: Press right to tilt, then again to separate the layers. SVG shows the same steps without WebGL.",
    };
  },
});
