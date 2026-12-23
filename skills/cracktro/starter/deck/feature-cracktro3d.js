window.CracktroDeck.slide({
  id: "feature-cracktro3d",
  css: `
    .slide.ct.ct-cubes { display: block; isolation: isolate; padding: 188px 128px; color: #f0f7ff;
      background: radial-gradient(ellipse 560px 490px at 72% 48%, #24275a, transparent),
        radial-gradient(ellipse 860px 740px at 80% 34%, #12384c, transparent), #080b19; }
    .ct-cubes .ct-cubes-reticle { position: absolute; left: 904px; top: 100px;
      z-index: -2; pointer-events: none; color: #8fb8db; }
    .ct-cubes .ct-cubes-kicker, .ct-cubes .ct-cubes-phase {
      font: 500 23px var(--mono); letter-spacing: .12em; text-transform: uppercase; color: #83f3cd; }
    .ct-cubes h2 { margin: 32px 0; font-size: 124px; line-height: .96; letter-spacing: -.06em; color: inherit; }
    .ct-cubes p { margin: 0; width: 670px; min-height: 146px; font: 400 36px/1.35 var(--sans); color: #d3deef; }
    .ct-cubes code { display: block; width: fit-content; font-size: 26px; color: #83f3cd; padding-top: 24px; border-top: 2px solid #476579; }
    .ct-cubes .ct-cubes-phase { margin-top: 54px; color: #bac9df; }
    .ct-cubes .ct-cubes-grid { position: absolute; left: 957px; top: 74px; }
    .ct-cubes[data-rendered] .ct-cubes-grid { display: none; }
    @media (forced-colors: active) {
      .ct-cubes .ct-cubes-reticle { display: none; }
      .ct-cubes .ct-cubes-grid rect { fill: Canvas; stroke: CanvasText; }
    }
  `,
  build({ h, s, steps }) {
    const colors = [[.38, 1, .77], [.34, .68, 1], [.77, .44, 1]];
    const cells = Array.from({ length: 9 }, (_, i) => [i % 3 - 1, Math.floor(i / 3) - 1]);
    const tint = (color, amount) => color.map(channel => channel + (1 - channel) * amount);
    const brackets = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [
      1.65 * x, 1.65 * y, .49, 1.32 * x, 1.65 * y, .49,
      1.65 * x, 1.65 * y, .49, 1.65 * x, 1.32 * y, .49,
    ]));
    const layers = colors.map((color, i) => ({
      id: `layer${i}`, position: [0, 0, 1 - i],
      children: [
        ...cells.map(([x, y], j) => ({
          id: `cube${i}-${j}`, color: tint(color, j === 4 ? .24 : 0),
          position: [x, y, 0], scale: [.89, .89, .89],
        })),
        { id: `brackets${i}`, geometry: "brackets", material: "trace", color },
      ],
    }));
    const anchor = [3.47, .28, 0];
    const faceFov = 3.5;
    const stepMs = 1750;
    const scene = {
      camera: { fov: faceFov, position: [0, 0, 143] },
      light: [-.45, .8, 1],
      geometries: { brackets: { mode: "lines", positions: brackets } },
      materials: { trace: { program: "unlit", opacity: .46 } },
      objects: [{ id: "stack", position: anchor, rotation: [0, 0, .28], children: layers }],
    };
    function update({ camera, nodes }, frame) {
      const tilt = frame?.values?.["--reveal-1"] ?? 0;
      const split = frame?.values?.["--reveal-2"] ?? 0;
      const turn = Math.sin(Math.PI * tilt);
      const fan = Math.sin(Math.PI * split);
      const yaw = .62 * tilt - .8 * split;
      const pitch = .10 * tilt + .18 * turn + .13 * split + .14 * fan;
      const height = 8.74 - .66 * tilt - .32 * turn + 3.64 * split;
      camera.fov = faceFov + 36.5 * tilt - 14 * split;
      const distance = height / (2 * Math.tan(camera.fov * Math.PI / 360));
      const sinY = Math.sin(yaw), cosY = Math.cos(yaw);
      const sinP = Math.sin(pitch), cosP = Math.cos(pitch);
      // Offset the look target in camera space to keep the stack framed on the right.
      const right = [cosY, 0, -sinY], up = [-sinY * sinP, cosP, -cosY * sinP];
      camera.target.set(anchor.map((v, i) => v - height * (.394 * right[i] + (.032 - .018 * split) * up[i])));
      const back = [sinY * cosP, sinP, cosY * cosP];
      camera.position.set(back.map((v, i) => camera.target[i] + distance * v));
      nodes.get("stack").rotation.set([.35 * tilt - .12 * split, -.10 * tilt, .28 - .35 * tilt + .04 * split]);
      layers.forEach((layer, i) => {
        const offset = 1 - i;
        const node = nodes.get(layer.id);
        node.position.set([-.73 * offset * split, 3.10 * offset * split, offset * (1 - split)]);
        node.rotation.set([.40 * split, .26 * offset * fan, -.09 * offset * split]);
        const sweep = Math.max(0, 1 - Math.abs(split * 4 - i - 1)) * (1 - split);
        nodes.get(`brackets${i}`).opacity = .46 + .25 * turn + .45 * sweep;
        cells.forEach(([x, y], j) => {
          const scan = Math.max(0, 1 - Math.abs(tilt * 6 - x - y - 3));
          nodes.get(`cube${i}-${j}`).color.set(tint(colors[i], (j === 4 ? .24 : 0) + .4 * scan + .45 * sweep));
        });
      });
    }
    const reticle = s("svg", { class: "ct-cubes-reticle", width: 916, height: 860,
      viewBox: "-458 -430 916 860", "aria-hidden": "true", fill: "none", stroke: "currentColor" },
      s("rect", { x: -457, y: -429, width: 914, height: 858, opacity: .20 }),
      s("path", { d: "M-457 -397v-32h32 M425 -429h32v32 M457 397v32h-32 M-425 429h-32v-32", opacity: .55 }),
      s("path", { d: "M-430 0h860 M0 -408v816", "stroke-dasharray": "2 12", opacity: .24 }),
      ...[88, 160, 247, 345, 394].map((r, i) =>
        s("circle", { r, opacity: i % 2 ? .23 : .12, "stroke-dasharray": i % 2 ? "1 7" : null })),
      ...Array.from({ length: 60 }, (_, i) => {
        const a = i * Math.PI / 30;
        const inner = i % 5 ? 355 : 348;
        return s("line", { x1: inner * Math.cos(a), y1: inner * Math.sin(a),
          x2: 366 * Math.cos(a), y2: 366 * Math.sin(a), opacity: i % 5 ? .17 : .43 });
      }),
      ...Array.from({ length: 42 }, (_, i) =>
        s("circle", { cx: (i * 197 % 861) - 430, cy: (i * 317 % 801) - 400,
          r: i % 7 ? 1 : 2, fill: "currentColor", stroke: "none", opacity: i % 7 ? .24 : .55 })));
    const labels = [
      "From above, nine squares hide the depth of the stack.",
      "Tilt the stack. Two more layers come into view.",
      "Three layers of nine make 27 cubes. Even the center cube counts.",
    ];
    const caption = h("p", { "aria-hidden": "true" });
    const phase = h("div", { class: "ct-cubes-phase", "aria-hidden": "true" });
    const planes = colors.map(color => s("g", { fill: `rgb(${color.map(v => Math.round(v * 255)).join(",")})` },
      cells.map(([x, y]) => s("rect", { x: 123 * x - 54, y: 123 * y - 54, width: 108, height: 108 }))));
    const figure = h("div", { role: "img" },
      s("svg", { class: "ct-cubes-grid", width: 860, height: 860, viewBox: "-430 -430 860 860", "aria-hidden": "true" }, [...planes].reverse()));
    const el = h("section", { class: "slide ct features ct-cubes" },
      reticle, h("div", { class: "ct-cubes-kicker" }, "Features · Cracktro3D"),
      h("h2", {}, "How many", h("br", {}), "cubes?"), caption,
      h("code", {}, "CracktroDeck.scene3D(el, scene)"), figure, phase);
    const controls = steps(el, 2, {
      figure: { el: figure, labels }, describe: labels.slice(1),
      onStep(i) {
        caption.textContent = labels[i];
        phase.textContent = ["01 / Face on", "02 / Tilt", "03 / Exploded"][i];
        const gap = [0, 79, 284][i];
        planes.forEach((plane, j) => plane.setAttribute("transform", i === 0
          ? "rotate(16)"
          : `translate(${(j - 1) * 28} ${(j - 1) * gap}) skewX(-17) scale(1 ${i === 1 ? .7 : .48})`));
      },
    });
    const file = window.location?.protocol === "file:";
    const view = file ? null : window.CracktroDeck.scene3D(el, scene, { update });
    return {
      id: "feature-cracktro3d", group: "features", el, ...view, ...controls,
      ...(file ? { loop: "legacy" } : { graph: {
        operators: { layers: { op: "StepRise", params: { count: 2 } } },
        tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
          reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: stepMs, value: 1 }],
        } },
        stepMs,
      } }),
      enter(dir) { controls.enter(dir); return view?.enter(dir); },
      still() { controls.still(); return view?.still(); },
      reading: { blocks: [
        { type: "text", text: "The top view hides two layers. Tilting the stack reveals three layers of nine cubes, including one cube completely enclosed by its neighbors. The total is 27." },
        { type: "text", text: "CracktroDeck.scene3D(el, scene) puts a transparent canvas behind the whole slide. The first StepRise channel orbits the camera and sweeps a highlight across the cubes. The second pulls the camera back as the layers fan out. The camera holds between steps." },
      ] },
      notes: "What: Count the cubes in this illustrative stack, including the hidden center.\nWhy: A top view hides depth. Cracktro3D moves the whole group, then just its outer layers.\nWhen: Press right to tilt, then again to separate the layers. SVG shows the same steps without WebGL.",
    };
  },
});
