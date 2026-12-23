window.CracktroDeck.slide({
  id: "look-at-the-samples",
  scope: true,
  css: `
    .gan-samples .samples-field { opacity:0; transition:opacity 400ms ease; }
    .gan-samples .samples-neighbor { opacity:.88; transition:opacity 400ms ease; }
    .gan-samples .samples-paths { transform:translate(990px,166px) scale(1.7);
      transform-origin:0 0; transition:transform 660ms cubic-bezier(.2,.75,.28,1); }
    .gan-samples[data-beat="1"] .samples-field { opacity:1; }
    .gan-samples[data-beat="1"] .samples-neighbor { opacity:.62; }
    .gan-samples[data-beat="1"] .samples-paths { transform:translate(1218px,295px) scale(.78); }
    .gan-samples:not([data-beat="1"]) .samples-wide,
    .gan-samples[data-beat="1"] .samples-close { visibility:hidden; }
    .cr-still .gan-samples *, html.motion-off .gan-samples * { animation:none !important; transition:none !important; }
    @media (prefers-reduced-motion:reduce) {
      .gan-samples * { animation:none !important; transition:none !important; }
    }
  `,
  build({ h, s, stepper, uid, url, frame }) {
    const model = "var(--gan-model)", data = "var(--gan-data)", gold = "var(--gan-gold)";
    const rule = "var(--gan-rule)", ink = "var(--gan-ink)", muted = "var(--gan-muted)";
    const panel = "var(--gan-panel)", bg = "var(--gan-bg)";
    const text = (x, y, label, size, fill, extra = {}) => s("text", {
      x, y, fill, style:`font-size:${size}px`, ...extra,
    }, label);
    const mono = (x, y, label, size, fill, extra) => text(x, y, label, size, fill, { class:"gan-mono", ...extra });
    const line = (d, stroke, width, extra = {}) => s("path", {
      d, fill:"none", stroke, "stroke-width":width, "stroke-linecap":"round", ...extra,
    });
    const swatch = (x, y, color, bend) => s("g", { transform:`translate(${x} ${y})` },
      s("rect", { x:-119, y:-99, width:238, height:198, rx:6, fill:panel, stroke:color, "stroke-width":3 }),
      line(`M-49 49 Q-39 -61 ${bend} -57 Q57 -55 46 -5 Q38 25 -38 47 H49`, color, 8));
    const strip = (i, y) => s("g", {},
      line(`M${i*27} ${y}h242`, model, 4),
      ...[0, 1, 2, 3, 4].map(j => s("circle", { cx:i*27+j*60.5, cy:y, r:5, fill:model, stroke:bg, "stroke-width":1.8 })));
    const outputs = [
      "M-10 -5 Q-8 -15 5 -11 Q15 -7 4 2 L-9 12 H13",
      "M-10 -4 Q-4 -15 8 -11 Q15 -7 4 1 L-8 12 H11",
      "M-11 -5 Q-5 -14 10 -11 L-5 12 H14",
    ];
    const stage = s("svg", { class:"gan-art gan-samples", viewBox:"0 0 1600 580", role:"img", "data-cr-chart":"" },
      s("defs", {},
        s("marker", { id:uid("neighbor-tip"), refX:10, refY:6, viewBox:"0 0 12 12", markerWidth:5, markerHeight:5, orient:"auto" },
          s("path", { d:"M0 0 L12 6 0 12Z", fill:data })),
        s("pattern", { id:uid("field-dots"), width:31, height:31, patternUnits:"userSpaceOnUse" },
          s("circle", { cx:15, cy:15, r:1.8, fill:muted, opacity:.55 }))),
      mono(25, 40, "FIG. 2 / ONE PAIR, UP CLOSE", 25, data),
      mono(734, 40, "FIG. 3 / TWO PATHS, THEN PULL BACK", 25, model),
      line("M25 60H1575 M697 80V480 M25 494H1575", rule, 2),
      s("g", { class:"samples-neighbor" },
        swatch(160, 240, model, 6),
        swatch(520, 240, data, 14),
        mono(160, 378, "GENERATED SAMPLE", 22, model, { "text-anchor":"middle" }),
        mono(520, 378, "NEAREST IN TRAINING", 22, data, { "text-anchor":"middle" }),
        line("M297 240H383", data, 5, { "marker-end":url("neighbor-tip") }),
        text(25, 455, "One comparison, not a test for all memorization.", 27, ink)),
      s("g", { class:"samples-field", "aria-hidden":"true" },
        s("rect", { x:735, y:90, width:839, height:386, rx:12, fill:url("field-dots"), stroke:rule, "stroke-width":2 })),
      s("g", { class:"samples-paths", "data-cr-chart-mark":"" }, strip(0, 20), strip(1, 104)),
      s("g", { class:"samples-close" },
        text(765, 125, "Start with two MNIST interpolation paths.", 31, ink, { "font-weight":730 }),
        mono(752, 207, "PATH A", 23, model),
        mono(752, 296, "NEW OUTPUTS", 23, model),
        ...outputs.map((shape, i) => s("g", { transform:`translate(${990+i*205.7} 190)` },
          line("M0 22V54", model, 2), s("rect", { x:-28, y:54, width:56, height:50, rx:5, fill:panel, stroke:model, "stroke-width":2 }),
          s("g", { transform:"translate(0 79)" }, line(shape, model, 3)))),
        mono(752, 350, "PATH B", 23, model),
        text(765, 435, "Mix inputs; run G at each stop. No pixel blending.", 27, muted)),
      s("g", { class:"samples-wide" },
        s("rect", { x:754, y:109, width:638, height:93, rx:6, fill:bg }),
        text(772, 151, "What outputs are missing?", 37, ink, { "font-weight":760 }),
        mono(772, 184, "LATENT INPUT SPACE / NOT TO SCALE", 22, muted),
        s("rect", { x:1176, y:404, width:354, height:42, rx:6, fill:bg }),
        mono(1190, 434, "TWO PATHS SHOWN", 22, model),
        text(772, 377, "These paths can’t tell us.", 27, ink, { "font-weight":730 })),
      mono(25, 550, "READ THE EVIDENCE", 22, gold),
      text(285, 550, "Compare neighbors in image space; mix inputs, not pixels, along the paths.", 30, ink));
    stage.setAttribute("data-beat", "0");
    const el = frame("Figure protocols / schematics, not paper images",
      "Two paths can’t establish global coverage.",
      "A nearest neighbor checks one output. An interpolation checks only the inputs along its path.",
      stage, h("span", {}, "Illustrative protocol · Goodfellow et al. (2014) · ",
        h("a", { href:"https://arxiv.org/pdf/1406.2661v1#page=6" }, "Fig. 2, p. 6"), " · ",
        h("a", { href:"https://arxiv.org/pdf/1406.2661v1#page=7" }, "Fig. 3, p. 7")));
    const descriptions = [
      "Schematic, not paper images. Figure 2 compares a generated sample to its nearest training example, which does not test all memorization. Figure 3 mixes two endpoint inputs for each MNIST path and generates new outputs, rather than blending pixels.",
      "Pull back from the two Figure 3 paths. They probe only those paths and cannot establish global coverage. The drawn field is conceptual, not to scale.",
    ];
    return {
      el, group:"limits", stepNav:true, experience:{ soundtrack:false },
      ...stepper(1, {
        el, describe:descriptions.slice(1),
        onStep(i) {
          stage.dataset.beat = i;
          stage.setAttribute("aria-label", descriptions.slice(0, i+1).join(" "));
        },
      }),
      notes:"What: Figure 2 places a nearest training example beside a generated sample; Figure 3 computes new outputs along two straight paths in generator input space. These diagrams are illustrative.\nWhy: A neighbor check and a smooth path give local evidence, not proof of nonmemorization or global coverage.\nWhen: Point to the pair, then pull back to show what two paths leave untested.",
    };
  },
});
