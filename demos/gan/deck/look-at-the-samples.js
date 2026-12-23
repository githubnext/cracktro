window.CracktroDeck.slide({
  id: "look-at-the-samples",
  scope: true,
  css: `
    .gan-samples .samples-pair { opacity: 0; stroke-dasharray: 1; }
    .gan-samples[data-beat="1"] .samples-pair { opacity: 1; animation: samples-compare .5s ease-out both; }
    .gan-samples[data-beat="2"] .samples-pair { opacity: .7; }
    .gan-samples .samples-mix { visibility: hidden; }
    .gan-samples[data-beat="2"] .samples-mix { visibility: visible; }
    .gan-samples[data-beat="2"] .samples-prompt { visibility: hidden; }
    .gan-samples .samples-midmark { opacity: 0; transition: opacity .32s ease; }
    .gan-samples[data-beat="2"] .samples-midmark { opacity: 1; }
    .gan-samples[data-beat="2"] .samples-head { transform: translateX(266px); }
    @keyframes samples-compare { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    html.motion-off .gan-samples :is(.samples-pair,.samples-midmark,.samples-head),
    .cr-still .gan-samples :is(.samples-pair,.samples-midmark,.samples-head) { animation: none !important; transition: none !important; }
    @media (prefers-reduced-motion: reduce) {
      .gan-samples :is(.samples-pair,.samples-midmark,.samples-head) { animation: none !important; transition: none !important; }
    }
  `,
  build({ h, s, stepper, uid, url, frame }) {
    const text = (x, y, label, size, className = "", extra = {}) => s("text", {
      x, y, class: className, style: `font-size:${size}px`, ...extra,
    }, label);
    const mono = (x, y, label, size = 22, color = "", extra = {}) =>
      text(x, y, label, size, `gan-mono ${color}`, extra);
    const center = { "text-anchor": "middle" };
    const model = "var(--gan-model)", data = "var(--gan-data)", rule = "var(--gan-rule)";
    const stroke = (d, color, width = 4) => s("path", {
      d, stroke: color, fill: "none", "stroke-width": width, "stroke-linejoin": "round", "stroke-linecap": "round",
    });
    const swatch = (panel, variant, ink) => {
      const v = variant;
      if (panel === 0) return s("g", {},
        stroke(`M-22 16 Q${-24+v*5} ${-20-v} ${-4+v*4} -16 Q${7-v*2} ${-12+v} 19 -19 M-13 12 Q5 ${4-v*5} 21 14`, ink, 5),
        s("circle", { cx: 5+v*4, cy: 20-v*2, r: 3, fill: ink }));
      if (panel === 1) return s("g", {},
        stroke(`M-18 -9 Q${-12+v*2} -24 9 -20 Q24 -13 20 3 Q${16-v*2} 21 3 21 Q-16 21 -18 -9Z`, ink, 3),
        s("circle", { cx: -6, cy: -4+v, r: 2.8, fill: ink }),
        s("circle", { cx: 9, cy: -5+v, r: 2.8, fill: ink }),
        stroke(`M-6 10 Q${2+v} ${17-v*3} 10 8`, ink, 3));
      if (panel === 2) return s("g", {},
        s("path", { d: `M-25 16L${-14-v*4} ${-2-v*6} 0 7 ${10+v*2} ${-7-v*2} 25 16Z`, fill: ink }),
        s("circle", { cx: 14+v*3, cy: -15+v*2, r: 5, fill: ink }),
        stroke("M-25 22H25", ink, 2));
      return s("g", {},
        s("path", { d: `M-23 19V${-5+v*3}H-10V-19H7V${-5-v*4}H22V19Z`, fill: ink }),
        s("path", { d: "M-3 -10H3V-4H-3Z M-15 5H-9V11H-15Z M12 4H18V10H12Z", fill: "var(--gan-panel)" }));
    };
    const tile = (panel, x, y, variant, neighbor = false) => {
      const ink = neighbor ? data : model;
      return s("g", { transform: `translate(${x} ${y})` },
        s("rect", { x: -40, y: -34, width: 80, height: 68, rx: 5, fill: "var(--gan-panel)", stroke: ink, "stroke-opacity": neighbor ? 1 : .55, "stroke-width": 2 }),
        swatch(panel, variant, ink));
    };
    const panels = [
      ["MNIST", "Handwritten digits"],
      ["TFD", "Toronto Face Database"],
      ["CIFAR-10", "Fully connected"],
      ["CIFAR-10", "Conv D · upsampling G"],
    ];
    const panelRow = ([name, detail], i) => {
      const y = 154+i*96;
      return s("g", {},
        mono(24, y-2, String.fromCharCode(65+i), 25, "gan-muted"),
        text(69, y-4, name, 29, "", { "font-weight": 780 }),
        text(69, y+25, detail, 23, "gan-muted"),
        ...[365, 461, 557].map((x, j) => tile(i, x, y, j)),
        tile(i, 755, y, 2.4, true),
        s("path", { d: `M606 ${y}H704`, fill: "none", stroke: data, "stroke-width": 3,
          class: "samples-pair", pathLength: 1, "marker-end": url("neighbor-tip"), "data-cr-chart-mark": "" }));
    };
    const positions = [972, 1105, 1238, 1371, 1504];
    const fractions = ["0", "¼", "½", "¾", "1"];
    const drawnOutput = (strip, t) => {
      const bend = t * t;
      return strip === 0
        ? stroke(`M-22 12 Q${-14+30*bend} ${-29+12*t} ${7+11*t} -14 Q${24-8*t} ${-9+29*bend} 21 12`, model, 5)
        : stroke(`M-21 ${-8+14*t} Q${-12+20*bend} 21 6 13 Q24 7 ${23-11*t} ${-17+6*t} L${3+15*bend} ${-13+27*bend}`, model, 5);
    };
    const strip = (i, y) => s("g", {},
      mono(930, y+7, i === 0 ? "A" : "B", 23, "gan-muted", center),
      s("path", { d: `M${positions[0]} ${y}H${positions.at(-1)}`, stroke: rule, "stroke-width": 3 }),
      s("path", { d: `M${positions[0]} ${y}H${positions.at(-1)}`, stroke: model, "stroke-width": 3,
        class: "samples-midmark", "data-cr-chart-mark": "" }),
      ...positions.map((x, j) => {
        const mid = j > 0 && j < positions.length-1;
        const hot = j === 2;
        return s("g", { transform: `translate(${x} ${y})` },
          s("path", { d: "M0 5V24", stroke: mid ? rule : model, "stroke-width": 2 }),
          s("circle", { cy: 0, r: 5, fill: mid ? rule : model }),
          s("rect", { x: -51, y: 27, width: 102, height: 57, rx: 5, fill: "var(--gan-panel)", stroke: rule, "stroke-width": 2 }),
          s("g", { class: mid ? "samples-midmark" : "", ...(mid ? { "data-cr-chart-mark": "" } : {}) },
            hot ? s("rect", { x: -51, y: 27, width: 102, height: 57, rx: 5, fill: "none", stroke: model, "stroke-width": 3 }) : null,
            s("g", { transform: "translate(0 56)" }, drawnOutput(i, j / (positions.length-1)))));
      }),
      s("circle", { cx: positions[0], cy: y, r: 10, class: "gan-move samples-head",
        fill: model, stroke: "var(--gan-bg)", "stroke-width": 3, "data-cr-chart-mark": "" }));
    const stage = s("svg", {
      class: "gan-art gan-samples", viewBox: "0 0 1600 580", role: "img", "data-cr-chart": "",
    },
      s("defs", {}, s("marker", { id: uid("neighbor-tip"), refX: 9, refY: 6, viewBox: "0 0 12 12", markerWidth: 5, markerHeight: 5, orient: "auto" },
        s("path", { d: "M0 0 L12 6 0 12Z", fill: data }))),
      mono(20, 35, "FIG. 2 / CHECK THE SAMPLE AGAINST TRAINING", 23, "gan-data"),
      mono(911, 35, "FIG. 3 / WALK BETWEEN NOISE INPUTS", 23, "gan-model"),
      s("path", { d: "M20 58H1580 M871 77V500 M20 518H1580", fill: "none", stroke: rule, "stroke-width": 2 }),
      mono(23, 99, "DATASET / MODEL", 19, "gan-muted"),
      mono(461, 99, "GENERATED", 20, "gan-model", center),
      mono(755, 99, "NEAREST IN TRAINING", 18, "gan-data", center),
      ...panels.map(panelRow),
      text(24, 497, "One schematic row per panel; compare the two rightmost tiles.", 23, "gan-muted"),
      s("g", { class: "samples-prompt" },
        text(911, 115, "What happens between two inputs?", 33, "", { "font-weight": 760 }),
        text(911, 151, "Only the endpoint outputs are shown at first.", 24, "gan-muted")),
      s("g", { class: "samples-mix" },
        mono(911, 115, "z(t) = (1 − t) z₀ + t z₁", 32, "gan-model"),
        text(911, 151, "Run G at each mixed input. No pixel blending.", 25, "", { "font-weight": 650 })),
      ...positions.map((x, i) => mono(x, 191, i === 0 ? "t = 0" : fractions[i], 20, "gan-muted", center)),
      strip(0, 234),
      strip(1, 368),
      text(911, 497, "Two MNIST digit strips, shown as abstract marks.", 23, "gan-muted"),
      mono(20, 557, "LIMIT", 23, "gan-gold"),
      text(127, 557, "Examples alone don’t rule out memorization or establish global coverage.", 30, "", { "font-weight": 680 }));
    const el = frame("Figure protocols / schematics, not paper images", "What do the samples actually show?",
      "Compare a sample to training data, then change the noise input and run G again.", stage,
      h("span", {}, "Illustrative protocol · Goodfellow et al. (2014) · ",
        h("a", { href: "https://arxiv.org/pdf/1406.2661v1#page=6" }, "Fig. 2, p. 6"), " · ",
        h("a", { href: "https://arxiv.org/pdf/1406.2661v1#page=7" }, "Fig. 3, p. 7")));
    const descriptions = [
      "Original schematic, with no paper images. Figure 2 contains MNIST digits, Toronto Face Database faces, fully connected CIFAR-10, and CIFAR-10 with a convolutional discriminator and upsampling generator. Figure 3 contains two MNIST digit strips.",
      "In each Figure 2 panel, the far-right training tile is the nearest neighbor of the generated sample immediately to its left. The examples do not establish nonmemorization.",
      "In Figure 3, each strip mixes two latent endpoint inputs linearly, z of t equals one minus t times z zero plus t times z one. The generator is run at each input rather than blending endpoint pixels. Two paths do not establish global coverage, and examples alone cannot rule out memorization.",
    ];
    return {
      el, group: "limits", stepNav: true,
      experience: { soundtrack: false },
      ...stepper(2, {
        el,
        describe: descriptions.slice(1),
        onStep(i) {
          stage.dataset.beat = i;
          stage.setAttribute("aria-label", descriptions.slice(0, i+1).join(" "));
        },
      }),
    };
  },
});
