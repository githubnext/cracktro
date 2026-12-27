window.CracktroDeck.slide({
  id: "field",
  css: `
    .ct-field-preview { position:absolute; right:190px; top:174px; width:740px; height:740px; opacity:0; pointer-events:none; }
  `,
  build({ h, s, preview, shaderPlate }) {
    const { el, host, reading } = shaderPlate(h, 2, "Composition  /  Contours", "Two peaks.", "One saddle.",
      "Each line joins points of equal height. Above the saddle, the highlighted line splits into two loops.",
      "Two equal hills share a low saddle. The high contour circles each summit separately; lower contours surround both.",
      "Analytic field   /   Interval 0.1");
    preview(el.querySelector("h1"), "title", [.04, .05, .92, .25]);
    el.append(preview(s("svg", {
      class: "ct-field-preview", viewBox: "0 0 600 600", role: "img",
      "aria-label": "Contours encircle two peaks together at low heights and separately at a higher level.",
    },
      s("rect", { width: 600, height: 600, rx: 12, fill: "#0b2136" }),
      s("path", { d: "M54 247C54 127 129 76 211 81C306 86 319 153 394 162C485 173 553 237 546 350C540 454 470 521 390 519C302 517 283 452 207 443C115 433 54 363 54 247Z", fill: "#096675", stroke: "#4b9d9c", "stroke-width": 5 }),
      s("path", { d: "M94 248C94 155 150 118 211 122C284 126 303 194 383 202C455 209 508 261 506 350C504 433 453 480 390 478C320 476 299 411 216 403C143 396 94 339 94 248Z", fill: "#168c8a", stroke: "#66bfb0", "stroke-width": 5 }),
      s("circle", { cx: 156, cy: 258, r: 58, fill: "#55c8ad", stroke: "#ffce81", "stroke-width": 8 }),
      s("circle", { cx: 444, cy: 342, r: 58, fill: "#55c8ad", stroke: "#ffce81", "stroke-width": 8 }),
      s("circle", { cx: 156, cy: 258, r: 8, fill: "#e5fff2" }),
      s("circle", { cx: 444, cy: 342, r: 8, fill: "#e5fff2" })
    ), "visual", [.08, .34, .84, .60]));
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
    return {
      ...slide,
      graph: {
        signals: { level: ".62 + .26 * sin(t * .785398163)" }, cycleMs: 8000, stillMs: 2000,
        shader: { host, shader, params: { level: .88 }, bind: { level: "--level" } },
      },
      tick(t, frame) {
        reading.textContent = `Highlight   ${frame.values["--level"].toFixed(2)} / 1.00`;
      },
    };
  },
});
