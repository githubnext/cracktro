window.CracktroDeck.slide({
  id: "title",
  graph: {
    soundtrack: {
      bed: { instrument: "pad", notes: [45, 52], gain: .011, cutoff: 760 },
      question: { instrument: "glass", motif: "query", everyBars: 2, gain: .009, cutoff: 2200 },
    },
  },
  scope: true,
  css: `
    .att-title.title-race { display:grid; grid-template-columns:1fr; gap:20px;
      align-content:start; padding:72px 110px; box-sizing:border-box; }
    .title-race .kicker { color:light-dark(#18314a,#61dafb);
      background:light-dark(#eaf5ff,#102740); width:max-content; border-radius:4px; padding:5px 8px; }
    .title-race h1 { font-size:104px; max-width:none; }
    .title-race .race-stage { width:100%; background:#102740; border-radius:24px; }
    .title-race svg { display:block; width:100%; height:575px; }
    .title-race .race-path { stroke-dasharray:1; animation: race-draw 600ms ease-out both paused; }
    .title-race .race-arc { animation: race-draw 1000ms ease-out 480ms both paused; }
    @keyframes race-draw { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    :is(.still,.cr-still,.motion-off) .title-race .race-path { animation:none; }
    @media (prefers-reduced-motion:reduce) { .title-race .race-path { animation:none; } }
  `,
  build: ({ h, hbib, s, uid, url, TITLE, preview }) => {
    const cyan = "#61dafb", gold = "#ffd166", ink = "#edf8ff";
    const text = (x, y, label, size, fill, anchor = "start") =>
      s("text", { x, y, fill, "font-size":size, "font-weight":750, "text-anchor":anchor }, label);
    const gates = [110, 475, 840, 1205, 1570];
    const diagram = s("svg", {
      viewBox:"0 0 1700 575", role:"img",
      "aria-label":"The same two positions are linked by one attention arc above a relay track. The recurrent route has to pass through each intervening position.",
    },
      s("defs", {}, s("marker", { id:uid("race-arrow"), viewBox:"0 0 12 12", markerWidth:22, markerHeight:22,
        markerUnits:"userSpaceOnUse", refX:10, refY:6, orient:"auto" },
      s("path", { d:"M1 1 L11 6 L1 11 Z", fill:cyan }))),
      s("rect", { x:80, y:421, width:1520, height:48, rx:24, fill:"#102740", stroke:"#658da1", "stroke-width":2 }),
      s("path", { d:"M110 445 C445 -28 1235 -28 1570 445", fill:"none", stroke:cyan,
        "stroke-width":12, "stroke-linecap":"round", "marker-end":url("race-arrow"), pathLength:1,
        class:"race-path race-arc", "data-cr-chart-mark":"" }),
      text(840, 58, "SELF-ATTENTION", 30, cyan, "middle"),
      text(840, 276, "One hop within a layer", 59, ink, "middle"),
      text(840, 323, "Where the attention mask allows", 25, ink, "middle"),
      ...gates.slice(0, -1).map((x, i) => s("path", {
        d:`M${x} 445 H${gates[i+1]-19} m-16 -9 16 9 -16 9`, fill:"none", stroke:gold,
        "stroke-width":5, "stroke-linecap":"round", pathLength:1, class:"race-path",
        style:`animation-delay:${i*250}ms`, "data-cr-chart-mark":"",
      })),
      ...gates.map(x => s("path", { d:`M${x-12} 460 l24 -30`, stroke:gold, "stroke-width":7,
        "stroke-linecap":"round" })),
      text(110, 521, "SOURCE POSITION", 25, ink),
      text(840, 521, "RECURRENCE  /  HANDOFF BY HANDOFF", 29, gold, "middle"),
      text(1570, 521, "DESTINATION", 25, ink, "end"));
    return {
      group:"intro",
      notes:"What: Between two positions, self-attention replaces a relay of recurrent updates with one direct link.\nWhy: Crossing fewer intermediate positions does not mean the decoder writes all output tokens at once.\nWhen: Open with the shortcut, then ask what the recurrent model has to wait for.",
      el:h("section", { class:"slide attention att-title title-race" },
        h("p", { class:"kicker" }, "A Transformer paper walkthrough"),
        preview(h("h1", {}, "Self-attention skips the relay race"), "title", [.06, .07, .88, .24]),
        preview(h("div", { class:"race-stage", "data-cr-chart":"" }, diagram), "visual", [.04, .34, .92, .60]),
        h("p", { class:"paper" }, hbib("transformer-paper", TITLE), " · Vaswani et al. · NeurIPS 2017 · arXiv:1706.03762v7")),
    };
  },
});
