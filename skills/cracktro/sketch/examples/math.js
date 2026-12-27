CracktroDeck.slide({
  id: "math", scope: true,
  css: `
    .paper {
      position:absolute; inset:0; color:#172f48; background-color:#fffdf5;
      background-image:linear-gradient(#336c9a0e 1px, transparent 1px),
        linear-gradient(90deg, #336c9a0e 1px, transparent 1px);
      background-size:24px 24px; font:38px/1.35 system-ui, sans-serif;
    }
    .paper header { position:absolute; inset:90px 96px auto; display:flex; align-items:baseline;
      justify-content:space-between; border-bottom:3px solid #172f48; padding-bottom:24px }
    .paper h1 { font:700 82px/1.1 Georgia, serif; letter-spacing:-.035em; margin:0 }
    .paper em, .formula { color:#144fa1 }
    .paper small { font:600 28px/1.25 var(--mono, monospace); letter-spacing:.08em }
    .drawing { position:absolute; left:72px; top:240px; width:1200px; height:720px }
    .drawing text { font:600 32px var(--mono, monospace); text-anchor:middle; fill:#172f48;
      paint-order:stroke; stroke:#fffdf5; stroke-width:12px; stroke-linejoin:round }
    .drawing .query { fill:#a9360b; font:italic bold 70px Georgia, serif }
    .drawing .guide { opacity:calc(1 - var(--reveal-2, 0)) }
    .drawing .dimensions { opacity:var(--reveal-1, 0) }
    .drawing .axes { opacity:var(--reveal-2, 0) }
    .drawing .sample { opacity:var(--reveal-3, 0) }
    .notes { position:absolute; left:1296px; right:96px; top:285px; min-height:570px;
      border-left:2px solid #abbac1; padding:18px 0 0 48px }
    .notes small { color:#a9360b }
    .notes h2 { font:700 60px/1.08 Georgia, serif; margin:24px 0 36px; letter-spacing:-.02em }
    .notes p { margin:24px 0 0 }
    .formula { font:italic 52px/1.2 Georgia, serif; white-space:nowrap }
    .answer { color:#a9360b; font:700 56px/1.2 Georgia, serif }
  `,
  build({ h, s, stepper }) {
    const blue = "#144fa1", ink = "#172f48", rust = "#a9360b";
    const height = x => x * (8 - x) / 4;
    const X = x => 120 + 120 * x, Y = y => 600 - 120 * y;
    // Pin the feet and crown while the rest of the freehand stroke changes shape.
    const exact = Array.from({ length: 97 }, (_, i) => [X(i / 12), Y(height(i / 12))]);
    const sketch = exact.map(([x, y], i) => [x, y - Math.sin(i * Math.PI / 48) * (32 + 7 * Math.sin(i / 3))]);
    const rim = sketch.map(([x, y]) => [600 + (x - 600) * 1.12, 600 + (y - 600) * 1.12]);
    const masonry = frame => 1 - frame.values["--reveal-2"];
    const drawing = s("svg", { viewBox: "0 0 1200 720" });
    const bridge = [
      { id: "deck", kind: "rect", x: 20, y: 24, width: 1160, height: 21, color: ink, fill: "hatch" },
      { id: "wall", kind: "path", d: `M28 45V600L${rim.map(p => p.join(" ")).join("L")}H1172V45Z`,
        fill: "hatch", fillOpacity: .28, spacing: 15 },
      { id: "rim", kind: "polyline", points: rim },
      { id: "stones", kind: "path", d: sketch.map(([x, y], i) =>
        i % 6 ? "" : `M${x} ${y}L${rim[i].join(" ")}`).join("") },
      { id: "water", kind: "path", color: blue,
        d: "M65 602H1130 M162 622l90 -4 84 4 M427 615h142 M834 623l95 -4 81 3 M690 641h96 M218 648h71" },
    ];
    const shapes = [
      ...bridge.map(shape => ({ brush: "pencil", weight: 3, roughness: 1.5, color: "#627786", opacity: masonry, ...shape })),
      { id: "arch", kind: "polyline", points: sketch, brush: "pencil", color: blue, weight: 9, roughness: 2,
        morph: { to: { points: exact, roughness: 0, weight: 7 }, progress: "--reveal-2" } },
      { id: "clearance", kind: "arrow", points: [[X(2), Y(0)], sketch[24]], color: rust, weight: 4,
        brush: "pencil", opacity: masonry },
      { id: "reading", kind: "polyline", points: [[X(2), Y(0)], exact[24], [X(0), Y(height(2))]],
        brush: "pen", color: rust, weight: 4, roughness: 0, progress: "--reveal-3" },
    ];

    const label = (x, y, text, attrs) => s("text", { x, y, ...attrs }, text);
    const grid = [1, 2, 3, 4].map(i => s("path", {
      d: `M120 ${Y(i)}H1080 M${X(2 * i)} 120V600`, stroke: "#b8cbd8", "stroke-width": 2,
    }));
    const chart = s("svg", { class: "drawing", viewBox: "0 0 1200 720", role: "img" },
      s("g", { class: "axes" }, grid,
        s("path", { d: "M120 64V600H1150 M110 78l10 -15 10 15 M1136 590l15 10 -15 10",
          fill: "none", stroke: ink, "stroke-width": 4 }),
        [0, 2, 4, 6, 8].map(x => label(X(x), 650, String(x))),
        [1, 2, 3, 4].map(y => label(82, Y(y) + 10, String(y))),
        label(120, 36, "h (m)"), label(600, 704, "Distance from the left bank, x (m)")),
      drawing,
      s("g", { class: "guide" },
        label(416, 436, "?", { class: "query" }),
        s("g", { class: "dimensions" },
          s("path", { d: "M120 600V696 M360 600V650 M1080 600V696 M120 636H360 M120 684H1080 M600 120V600 M580 120H620 M580 600H620",
            stroke: ink, "stroke-width": 3, fill: "none" }),
          label(240, 646, "2 m"), label(600, 694, "8 m"), label(600, 370, "4 m"))),
      s("g", { class: "sample" },
        s("circle", { cx: X(2), cy: Y(height(2)), r: 14, fill: rust, stroke: "#fffdf5", "stroke-width": 5 }),
        label(X(2) + 86, Y(height(2)) + 52, "(2, 3)")));

    const steps = [
      ["Intuition", "The arch rises from each bank. The sketch shows where it peaks, but not how high it is here."],
      ["Dimensions", "The arch spans 8 m and rises 4 m at the center. Measure x from the left bank."],
      ["Parabola", "Assume a parabola. The two factors give zero height at each bank. Dividing by 4 puts the peak at 4 m."],
      ["Clearance", "At x = 2, the arch is one metre lower than its peak."],
    ];
    const phase = h("small"), explanation = h("p"), result = h("p", { class: "answer" }, `h(2) = ${height(2)} m`);
    const formula = h("p", { class: "formula", role: "math", "aria-label": "Height equals x times the quantity eight minus x, divided by four." },
      "h(x) = x(8 − x) / 4");
    const el = h("section", { class: "slide" }, h("div", { class: "paper" },
      h("header", {}, h("h1", {}, "From Doodle to ", h("em", {}, "Mathematics")), h("small", {}, "ARCH STUDY")),
      chart, h("div", { class: "notes" }, phase, h("h2", {}, "How high is the arch 2 m in?"), formula, explanation, result)));
    const count = steps.length - 1;
    return {
      el, group: "light",
      ...stepper(count, {
        el, describe: [steps[1][1], "The sketch becomes a parabola with height x times the quantity eight minus x, divided by four.",
          "Two metres from the left bank, the arch is three metres high."],
        onStep(i) {
          phase.textContent = `0${i + 1} / ${steps[i][0].toUpperCase()}`;
          explanation.textContent = steps[i][1];
          formula.hidden = i < 2;
          result.hidden = i < 3;
          chart.setAttribute("aria-label", [
            "A pencil sketch of a bridge. An arrow marks the clearance above the water two metres from the left bank.",
            "The arch spans eight metres and reaches four metres at its center.",
            "A parabola through the points (0, 0), (4, 4) and (8, 0). Both axes are in metres.",
            "The point (2, 3) on the parabola shows three metres of clearance two metres from the left bank.",
          ][i]);
        },
      }),
      graph: {
        operators: { stages: { op: "StepRise", params: { count } } },
        stepMs: 750, stillMs: 0,
        tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
          reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 750, value: 1 }],
        } },
        sketch: { host: drawing, shapes },
      },
    };
  },
});
