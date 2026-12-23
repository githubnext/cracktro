window.CracktroDeck.slide({
  id: "title",
  experience: {
    soundtrack: {
      bed: { instrument: "pad", notes: [45, 52], gain: .011, cutoff: 760 },
      question: { instrument: "glass", motif: "query", everyBars: 4, gain: .009, cutoff: 2200 },
    },
  },
  scope: true,
  css: `
    .att-title.title-remake { display:grid; grid-template-columns: 790px 1fr; align-items:center;
      gap:64px; padding:100px 110px; box-sizing:border-box; }
    .title-copy { display:grid; gap:30px; align-content:center; }
    .title-copy h1 { font-size:112px; line-height:1.04; }
    .title-copy .title-question { color:#cbe0ea; font-size:38px; line-height:1.25; max-width:760px; }
    .title-copy .paper { font-size:23px; line-height:1.5; background:#102740;
      padding:8px 14px; border-radius:8px; }
    .title-visual { width:100%; background:#102740; border-radius:32px; }
    .title-visual svg { width:100%; height:auto; display:block; overflow:visible; }
    .title-visual .title-link { stroke-dasharray:900; animation:title-draw 1.4s ease-out both; }
    .title-visual .title-chain { animation-delay:1.1s; }
    @keyframes title-draw { from { stroke-dashoffset:900; } to { stroke-dashoffset:0; } }
    .still .title-visual .title-link, .cr-still .title-visual .title-link,
    .motion-off .title-visual .title-link { animation:none; }
    @media (prefers-reduced-motion:reduce) { .title-visual .title-link { animation:none; } }
  `,
  build: ({ h, s, TITLE }) => {
    const xs = [100, 260, 420, 580, 740];
    const text = (x, y, value, size, fill, weight = 600, anchor = "start") =>
      s("text", { x, y, fill, "font-size":size, "font-weight":weight, "text-anchor":anchor }, value);
    const chainXs = [420, 500, 580, 660, 740];
    const chain = chainXs.slice(0, -1).map((x, i) => s("path", {
      d:`M${x + 15} 600 H${chainXs[i + 1] - 17} m-9 -7 9 7 -9 7`,
      fill:"none", stroke:"#ffd166", "stroke-width":4, "stroke-linecap":"round",
      "stroke-linejoin":"round", class:"title-link title-chain", "data-cr-chart-mark":"",
    }));
    const direct = xs.map(x => s("path", {
      d:`M${x} 386 Q${x} 255 420 214`, fill:"none", stroke:"#61dafb",
      "stroke-width":6, "stroke-linecap":"round", class:"title-link", "data-cr-chart-mark":"",
    }));
    const visual = s("svg", {
      viewBox:"0 0 840 690", role:"img",
      "aria-label":"In unmasked self-attention, one query connects directly to five input positions. In a recurrent layer, state passes from one position to the next.",
    },
      s("rect", { x:0, y:0, width:840, height:690, rx:32, fill:"#102740", "fill-opacity":".65", stroke:"#45657a", "stroke-width":2 }),
      text(58, 68, "UNMASKED SELF-ATTENTION", 26, "#61dafb", 800),
      text(58, 108, "One query connects directly", 32, "#edf8ff"),
      s("circle", { cx:420, cy:214, r:82, fill:"#61dafb", "fill-opacity":".09" }),
      ...direct,
      s("circle", { cx:420, cy:214, r:43, fill:"#102740", stroke:"#61dafb", "stroke-width":5 }),
      text(420, 228, "Q", 40, "#edf8ff", 800, "middle"),
      ...xs.map((x, i) => s("g", {},
        s("circle", { cx:x, cy:420, r:32, fill:"#102740", stroke:"#61dafb", "stroke-width":4 }),
        text(x, 430, String(i + 1), 28, "#edf8ff", 700, "middle"))),
      text(420, 492, "FIVE INPUT POSITIONS", 23, "#cbe0ea", 700, "middle"),
      s("path", { d:"M58 530 H782", stroke:"#45657a", "stroke-width":2 }),
      text(58, 591, "RECURRENT", 24, "#ffd166", 800),
      text(58, 626, "State passes along a chain", 23, "#cbe0ea"),
      ...chain,
      ...chainXs.map(x => s("circle", { cx:x, cy:600, r:12, fill:"#102740", stroke:"#ffd166", "stroke-width":3 })));
    return {
      group: "intro",
      notes: "What: The 2017 Transformer replaces recurrent layers with attention.\nWhy: Direct links let positions exchange context without a chain of recurrent state updates; autoregressive output is still sequential.\nWhen: Open on the query and its direct links, then point to the recurrent chain.",
      el: h("section", { class:"slide attention att-title title-remake" },
        h("div", { class:"title-copy" },
          h("p", { class:"kicker" }, "Vaswani, Shazeer, Parmar, Uszkoreit et al."),
          h("h1", {}, TITLE),
          h("p", { class:"title-question" }, "Self-attention connects positions without recurrent handoffs."),
          h("p", { class:"paper" }, "NeurIPS 2017 · arXiv:1706.03762v7", h("br"), " 2 August 2023 version"),
        ),
        h("div", { class:"title-visual", "data-cr-chart":"" }, visual),
      ),
    };
  },
});
