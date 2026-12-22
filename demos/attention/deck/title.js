window.CracktroDeck.slide({
  id: "title",
  scope: true,
  css: `
    .att-title.title-remake { display:grid; grid-template-columns: 790px 1fr; align-items:center;
      gap:64px; padding:100px 110px; box-sizing:border-box; }
    .title-copy { display:grid; gap:30px; align-content:center; }
    .title-copy h1 { font-size:112px; line-height:1.04; }
    .title-copy .title-question { color:#cbe0ea; font-size:38px; line-height:1.25; max-width:760px; }
    .title-copy .paper { font-size:23px; line-height:1.5; }
    .title-visual { width:100%; }
    .title-visual svg { width:100%; height:auto; display:block; overflow:visible; }
    .title-visual .title-link { stroke-dasharray:900; animation:title-draw 1.4s ease-out both; }
    .title-visual .title-direct { animation-delay:.35s; }
    @keyframes title-draw { from { stroke-dashoffset:900; } to { stroke-dashoffset:0; } }
    .still .title-visual .title-link, .cr-still .title-visual .title-link,
    .motion-off .title-visual .title-link { animation:none; }
    @media (prefers-reduced-motion:reduce) { .title-visual .title-link { animation:none; } }
  `,
  build: ({ h, s, TITLE }) => {
    const xs = [100, 260, 420, 580, 740];
    const text = (x, y, value, size, fill, weight = 600, anchor = "start") =>
      s("text", { x, y, fill, "font-size":size, "font-weight":weight, "text-anchor":anchor }, value);
    const nodes = (y, fill) => xs.map((x, i) => s("g", {},
      s("circle", { cx:x, cy:y, r:26, fill:"#102740", stroke:fill, "stroke-width":4 }),
      text(x, y + 9, String(i + 1), 25, "#edf8ff", 700, "middle")));
    const chain = xs.slice(0, -1).map((x, i) => s("path", {
      d:`M${x + 32} 190 H${xs[i + 1] - 34} m-12 -9 12 9 -12 9`,
      fill:"none", stroke:"#ffd166", "stroke-width":5, "stroke-linecap":"round",
      "stroke-linejoin":"round", class:"title-link",
    }));
    const direct = xs.map(x => s("path", {
      d:`M${x} 517 Q${x} 448 420 425`, fill:"none", stroke:"#61dafb",
      "stroke-width":4, "stroke-linecap":"round", class:"title-link title-direct",
    }));
    const visual = s("svg", {
      viewBox:"0 0 840 690", role:"img",
      "aria-label":"Recurrent layers pass state from one position to the next. In self-attention, one position can connect directly to every input position.",
    },
      s("rect", { x:0, y:0, width:840, height:690, rx:32, fill:"#102740", "fill-opacity":".65", stroke:"#45657a", "stroke-width":2 }),
      text(58, 74, "RECURRENCE", 26, "#ffd166", 800),
      text(58, 115, "A chain of handoffs", 30, "#edf8ff"),
      ...chain, ...nodes(190, "#ffd166"),
      s("path", { d:"M58 282 H782", stroke:"#45657a", "stroke-width":2 }),
      text(58, 335, "SELF-ATTENTION", 26, "#61dafb", 800),
      text(58, 375, "One query reads every input", 30, "#edf8ff"),
      ...direct,
      s("circle", { cx:420, cy:425, r:27, fill:"#61dafb" }),
      text(420, 434, "Q", 27, "#091c31", 800, "middle"),
      ...nodes(545, "#61dafb"),
      text(420, 630, "CONTEXT WITHOUT RECURRENT HANDOFFS", 22, "#cbe0ea", 700, "middle"));
    return {
      group: "intro",
      notes: "What: The 2017 Transformer replaces recurrent layers with attention.\nWhy: Direct links let positions exchange context without a chain of recurrent state updates; autoregressive output is still sequential.\nWhen: Open with the contrast, then ask what the recurrent chain costs.",
      el: h("section", { class:"slide attention att-title title-remake" },
        h("div", { class:"title-copy" },
          h("p", { class:"kicker" }, "Vaswani, Shazeer, Parmar, Uszkoreit et al."),
          h("h1", {}, TITLE),
          h("p", { class:"title-question" }, "Self-attention connects positions without recurrent handoffs."),
          h("p", { class:"paper" }, "NeurIPS 2017 · arXiv:1706.03762v7", h("br"), " 2 August 2023 version"),
        ),
        h("div", { class:"title-visual" }, visual),
      ),
    };
  },
});
