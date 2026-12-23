window.CracktroDeck.slide({
  id: "field",
  build({ h, shaderPlate }) {
    const { el, host, reading } = shaderPlate(h, 2, "Composition  /  Contours", "Two peaks.", "One saddle.",
      "Each line joins points of equal height. Above the saddle, the highlighted line splits into two loops.",
      "Two equal hills share a low saddle. The high contour circles each summit separately; lower contours surround both.",
      "Analytic field   /   Interval 0.1");
    const slide = {
      el, group: "features",
      notes: "What: Trace the highlighted contour around these two illustrative hills.\nWhy: The saddle connects the hills below a certain height. Above it the line splits, even though the terrain never changes. Distance, gradients and contours build this map without handwritten shader code.\nWhen: Compose operations when you need a specific shape. Ask where the loops will meet as the level drops.",
    };
    if (window.location?.protocol === "file:") return slide;
    const shader = {
      nodes: {
        uv: { op: "uv" },
        a: { op: "distance", inputs: ["uv", [.26, .43]] },
        b: { op: "distance", inputs: ["uv", [.74, .57]] },
        left: { op: "smoothstep", inputs: [0, .44, "a"] },
        right: { op: "smoothstep", inputs: [0, .44, "b"] },
        sum: { op: "add", inputs: ["left", "right"] },
        negative: { op: "multiply", inputs: ["sum", -1] },
        height: { op: "add", inputs: [2, "negative"] },
        ocean: { op: "gradient", inputs: ["height", "#0b2136", "#097e85"] },
        high: { op: "smoothstep", inputs: [.5, 1, "height"] },
        base: { op: "gradient", inputs: ["high", "ocean", "#76f2cf"] },
        lines: { op: "contours", inputs: ["height", 10] },
        map: { op: "gradient", inputs: ["lines", "base", "#236071"] },
        inverse: { op: "multiply", inputs: ["$level", -1] },
        offset: { op: "add", inputs: ["height", "inverse"] },
        distance: { op: "abs", inputs: ["offset"] },
        edge: { op: "smoothstep", inputs: [.013, .02, "distance"] },
        land: { op: "gradient", inputs: ["edge", "#ffce81", "map"] },
      },
      output: "land",
    };
    const view = window.CracktroDeck.shader(el, { shader, params: { level: .88 }, bind: { level: "--level" } }, { host });
    return {
      ...slide, ...view,
      loop: { bindings: { "--level": ".62 + .26 * sin(t * .785398163)" }, cycleMs: 8000, stillMs: 2000 },
      tick(t, frame) {
        reading.textContent = `Highlight   ${frame.values["--level"].toFixed(2)} / 1.00`;
        view.tick(t, frame);
      },
    };
  },
});
