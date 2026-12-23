window.CracktroDeck.slide({
  id: "look-at-the-samples",
  scope: true,
  css: `
    .gan-samples .samples-map { transform-origin:800px 294px; transform:scale(1.48);
      transition:transform 840ms cubic-bezier(.2,.76,.26,1); }
    .gan-samples[data-beat="1"] .samples-map { transform:scale(1); }
    .gan-samples .samples-wide { opacity:0; transition:opacity 460ms ease; }
    .gan-samples[data-beat="1"] .samples-wide { opacity:1; }
    .cr-still .gan-samples *, html.motion-off .gan-samples * { transition:none !important; }
    @media (prefers-reduced-motion:reduce) { .gan-samples * { transition:none !important; } }
  `,
  build({ h, s, stepper, uid, url, frame }) {
    const gold = "var(--gan-gold)", data = "var(--gan-data)", model = "var(--gan-model)";
    const rule = "var(--gan-rule)", ink = "var(--gan-ink)", muted = "var(--gan-muted)", bg = "var(--gan-bg)";
    const mono = (x, y, label, size, fill, extra = {}) => s("text", {
      x, y, fill, class:"gan-mono", style:`font-size:${size}px`, ...extra,
    }, label);
    const line = (d, stroke, width, extra = {}) => s("path", {
      d, fill:"none", stroke, "stroke-width":width, "stroke-linecap":"round", ...extra,
    });
    const shapes = [
      ["M-9 -6 Q-5 -14 5 -10 Q14 -6 4 2 L-9 12 H12",
        "M-9 -7 Q-5 -14 6 -10 Q15 -6 5 1 L-9 12 H12",
        "M-11 -7 Q-4 -15 7 -10 Q15 -7 4 1 L-8 12 H12"],
      ["M-9 -11 H8 L-2 -2 Q13 -4 9 5 Q6 14 -8 10",
        "M-10 -11 H9 L-1 -2 Q13 -4 9 6 Q5 14 -9 10",
        "M-10 -10 H9 L1 -2 Q14 -3 9 6 Q4 15 -10 9"],
    ];
    const route = (x, y, rise, color, gradient, i) => s("g", { transform:`translate(${x} ${y})` },
      s("path", { d:`M-25 -14 L625 ${rise - 93} V${rise + 93} L-25 14 Z`, fill:url(gradient) }),
      line(`M0 0 L540 ${rise}`, color, 3),
      ...[0, .5, 1].map((t, j) => s("g", { transform:`translate(${t*540} ${t*rise})` },
        s("circle", { r:8, fill:color, stroke:bg, "stroke-width":3 }),
        line("M0 9 V22", color, 2),
        s("rect", { x:-27, y:22, width:54, height:50, rx:6, fill:bg, stroke:color, "stroke-width":2 }),
        s("g", { transform:"translate(0 47) scale(1.34)" }, line(shapes[i][j], color, 2.8)))),
      mono(17, -15, `PATH ${i === 0 ? "A" : "B"}`, 19, color));
    const glow = (id, color) => s("linearGradient", { id:uid(id) },
      s("stop", { offset:0, "stop-color":color, "stop-opacity":.28 }),
      s("stop", { offset:1, "stop-color":color, "stop-opacity":.03 }));
    const stage = s("svg", { class:"gan-art gan-samples", viewBox:"0 0 1600 588", role:"img", "data-cr-chart":"" },
      s("defs", {}, glow("beam-a", gold), glow("beam-b", data),
        s("pattern", { id:uid("unprobed"), width:32, height:32, patternUnits:"userSpaceOnUse" },
          s("path", { d:"M0 32 L32 0 M-4 4 L4 -4 M28 36 L36 28", stroke:rule, "stroke-width":1 }))),
      s("g", { class:"samples-map", "data-cr-chart-mark":"" },
        s("rect", { x:8, y:8, width:1584, height:572, fill:bg, stroke:rule, "stroke-width":2 }),
        s("rect", { x:8, y:8, width:1584, height:572, fill:url("unprobed"), opacity:.44 }),
        ...[
          "M27 504 Q195 379 263 190 T569 49 Q721 77 785 29",
          "M20 459 Q170 355 227 174 T509 27",
          "M124 557 Q284 453 333 236 T699 75 Q813 92 923 30",
          "M1531 44 Q1465 178 1484 255 T1374 438 Q1262 489 1244 552",
          "M1577 178 Q1537 226 1549 321 T1420 531",
          "M1451 35 Q1382 118 1400 240 T1294 414 Q1180 472 1145 554",
          "M484 544 Q535 468 660 462 T850 483 Q932 505 1040 476",
        ].map(d => line(d, rule, 2, { opacity:.66 })),
        route(414, 170, -45, gold, "beam-a", 0), route(530, 311, 54, data, "beam-b", 1)),
      s("g", { "aria-hidden":"true" },
        s("rect", { x:27, y:25, width:516, height:46, rx:4, fill:bg, stroke:rule }),
        mono(44, 56, "LATENT INPUT MAP · SCHEMATIC", 23, muted),
        s("rect", { x:27, y:511, width:797, height:52, rx:4, fill:bg, stroke:rule }),
        mono(45, 545, "EACH LIT STOP RUNS THE GENERATOR, NOT A PIXEL BLEND", 21, ink)),
      s("g", { class:"samples-wide", "aria-hidden":"true" },
        s("rect", { x:1096, y:85, width:405, height:89, rx:6, fill:bg, stroke:model, "stroke-width":2 }),
        mono(1121, 123, "UNPROBED INPUTS", 30, model),
        mono(1121, 152, "OUTPUTS UNKNOWN", 21, ink),
        line("M1287 175 V232 H1235", model, 2),
        s("circle", { cx:1235, cy:232, r:5, fill:model })));
    const el = frame("PAPER AUDIT / QUALITATIVE EVIDENCE",
      "Two paths leave the rest of the map unseen.",
      "Smooth digit changes along a path tell us nothing about inputs off it.",
      stage, h("span", {}, "Goodfellow et al. (2014) · ",
        h("a", { href:"https://arxiv.org/pdf/1406.2661v1#page=7" }, "Interpolation figure"), " · ",
        h("a", { href:"https://arxiv.org/pdf/1406.2661v1#page=6" }, "Nearest-neighbor figure")));
    const descriptions = [
      "Two straight paths through generator input space. Each lit stop is a fresh generated output, not a blend of output pixels. Drawn symbols illustrate the method; they are not paper images.",
      "Pull back to the same two lit paths on a larger map. Inputs outside the paths remain unprobed by this test, so their outputs are unknown. The map is schematic and not to scale.",
    ];
    return {
      el, group:"limits", stepNav:true, experience:{ soundtrack:false },
      ...stepper(1, {
        el, describe:descriptions.slice(1),
        onStep(i) {
          stage.dataset.beat = String(i);
          stage.setAttribute("aria-label", descriptions.slice(0, i+1).join(" "));
        },
      }),
      notes:"What: Figure 3 runs the generator along two straight paths between pairs of MNIST generator inputs.\nWhy: Smooth changes along those paths don't tell us what the generator does elsewhere. Figure 2's training-neighbor comparison is another local check, not a global test for memorization.\nWhen: Follow the lit stops, then pull back to see what the paths leave untested.",
    };
  },
});
