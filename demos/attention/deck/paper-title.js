window.CracktroDeck.slide({
  id: "paper-title",
  graph: {
    soundtrack: {
      bed: { instrument: "pad", notes: [45, 52], gain: .011, cutoff: 760 },
      question: { instrument: "glass", motif: "query", everyBars: 2, gain: .009, cutoff: 2200 },
    },
  },
  scope: true,
  css: `
    .att-title.paper-front { display:grid; grid-template-columns:minmax(0,1fr) 640px; gap:44px;
      align-items:center; align-content:center; justify-items:stretch; padding:64px 100px; box-sizing:border-box; }
    .paper-front .pf-front-text { display:grid; gap:18px; align-content:center; min-width:0; box-sizing:border-box;
      padding:40px 44px; background:#081624; border-radius:24px; }
    .paper-front .kicker { color:light-dark(#18314a,#61dafb); background:light-dark(#eaf5ff,#102740);
      width:max-content; border-radius:4px; padding:5px 8px; }
    .paper-front h1 { --lg:#61dafb; font-size:112px; line-height:1; max-width:none; text-wrap:balance; }
    .paper-front h1 .line { display:inline-block; white-space:nowrap; }
    .paper-front .pf-tagline { color:light-dark(#18314a,#cbe0ea); font-size:36px; line-height:1.25; max-width:980px; text-wrap:pretty; }
    .paper-front .pf-tagline strong { color:light-dark(#0b6d8c,#61dafb); font-weight:700; }
    .paper-front .pf-authors { color:light-dark(#0d2133,#edf8ff); font-size:29px; line-height:1.45; font-weight:600; }
    .paper-front .pf-authors span { white-space:nowrap; }
    .paper-front sup { color:light-dark(#8a5a00,#ffd166); font:700 .6em/1 var(--mono); margin-left:2px; }
    .paper-front .pf-affils { display:flex; flex-wrap:wrap; gap:6px 28px; color:light-dark(#18314a,#cbe0ea); font-size:26px; }
    .paper-front .pf-notes { color:light-dark(#40566a,#9bc1d4); font-size:20px; line-height:1.4; max-width:1000px; }
    .paper-front .pf-venue { color:light-dark(#8a5a00,#ffd166); font:600 21px/1.4 var(--mono); }
    .paper-front .pf-venue a { color:inherit; }
    .paper-front .fan-stage { width:640px; height:840px; background:#102740; border-radius:24px; }
    .paper-front .fan-stage svg { display:block; width:100%; height:100%; }
    .paper-front .fan-link { opacity:var(--w); animation: fan-in 700ms ease-out both paused; }
    .paper-front .fan-token { animation: fan-rise 500ms ease-out both paused; }
    @keyframes fan-in { from { opacity:0; } to { opacity:var(--w); } }
    @keyframes fan-rise { from { opacity:0; transform:translateY(14px); } to { opacity:1; transform:translateY(0); } }
    :is(.still,.cr-still,.motion-off) .paper-front :is(.fan-link,.fan-token) { animation:none; }
    @media (prefers-reduced-motion:reduce) { .paper-front :is(.fan-link,.fan-token) { animation:none; } }
  `,
  build: ({ h, s, hbib, letters, resetIndex, preview }) => {
    resetIndex();
    const cyan = "#61dafb", gold = "#ffd166", ink = "#edf8ff", muted = "#9bc1d4";
    const words = ["Attention", "Is", "All", "You", "Need"];
    // Illustrative link strengths for the drawing only; not attention weights from the paper.
    const weight = [
      [.9, .2, .3, .2, .6],
      [.5, .9, .2, .2, .3],
      [.3, .3, .9, .4, .5],
      [.2, .2, .4, .9, .6],
      [.7, .2, .5, .5, .9],
    ];
    const ys = words.map((_, i) => 190 + i * 135);
    const qx = 196, kx = 444;
    const token = (x, y, word, anchor, delay) => s("g", { class:"fan-token", style:`animation-delay:${delay}ms` },
      s("circle", { cx:anchor === "end" ? x + 18 : x - 18, cy:y, r:9, fill:anchor === "end" ? gold : cyan }),
      s("text", { x, y:y + 11, fill:ink, "font-size":32, "font-weight":700, "text-anchor":anchor }, word));
    const links = weight.flatMap((row, q) => row.map((w, k) => s("path", {
      class:"fan-link", d:`M${qx + 18} ${ys[q]} C${qx + 130} ${ys[q]} ${kx - 130} ${ys[k]} ${kx - 18} ${ys[k]}`,
      fill:"none", stroke:q === 4 ? gold : cyan, "stroke-width":2 + w * 10, "stroke-linecap":"round",
      style:`--w:${(q === 4 ? .35 : .15) + w * .55};animation-delay:${300 + q * 260 + k * 50}ms`,
    })));
    const fan = s("svg", {
      viewBox:"0 0 640 840", role:"img",
      "aria-label":"Each word of the title, as a query on the left, fans out links to every word of the title as a key on the right. Link thickness is illustrative.",
    },
      s("text", { x:qx, y:92, fill:gold, "font-size":22, "font-weight":750, "text-anchor":"end", "letter-spacing":2 }, "QUERIES"),
      s("text", { x:kx, y:92, fill:cyan, "font-size":22, "font-weight":750, "letter-spacing":2 }, "KEYS"),
      s("g", {}, ...links),
      ...words.map((word, i) => token(qx - 2, ys[i], word, "end", i * 120)),
      ...words.map((word, i) => token(kx + 2, ys[i], word, "start", 150 + i * 120)),
      s("text", { x:320, y:808, fill:muted, "font-size":20, "text-anchor":"middle" }, "Every word links to every word · illustrative"));
    const author = (name, marks) => h("span", {}, name, h("sup", {}, marks));
    const authors = [
      author("Ashish Vaswani", "1∗"), author("Noam Shazeer", "1∗"), author("Niki Parmar", "2∗"),
      author("Jakob Uszkoreit", "2∗"), author("Llion Jones", "2∗"), author("Aidan N. Gomez", "3∗†"),
      author("Łukasz Kaiser", "1∗"), author("Illia Polosukhin", "∗‡"),
    ].flatMap((a, i) => i ? ["\u00a0· ", a] : [a]);
    return {
      group:"intro",
      notes:"What: Attention Is All You Need, by Vaswani, Shazeer, Parmar, Uszkoreit, Jones, Gomez, Kaiser and Polosukhin, NIPS 2017, arXiv:1706.03762v7.\nWhy: Name the paper and its authors before the walkthrough starts.\nWhen: Open the deck here, then move to the relay race.",
      el:h("section", { class:"slide attention att-title paper-front" },
        h("div", { class:"pf-front-text" },
          h("p", { class:"kicker" }, "A paper walkthrough · NIPS 2017"),
          preview(h("h1", {}, ...words.flatMap((w, i) => i ? [" ", letters(w, "l-grad")] : [letters(w, "l-grad")])), "title", [.05, .1, .55, .3]),
          h("p", { class:"pf-tagline" }, "A network built ", h("strong", {}, "solely on attention"), ", with no recurrence or convolutions, can transduce one sequence into another."),
          h("p", { class:"pf-authors" }, ...authors),
          h("p", { class:"pf-affils" },
            h("span", {}, h("sup", {}, "1"), " Google Brain"),
            h("span", {}, h("sup", {}, "2"), " Google Research"),
            h("span", {}, h("sup", {}, "3"), " University of Toronto")),
          h("p", { class:"pf-notes" }, h("sup", {}, "∗"), " Equal contribution. Listing order is random. ", h("sup", {}, "†"), " Work performed while at Google Brain. ",
            h("sup", {}, "‡"), " Work performed while at Google Research. No affiliation is printed for Illia Polosukhin."),
          h("p", { class:"pf-venue" },
            "31st Conference on Neural Information Processing Systems (NIPS 2017), Long Beach, CA, USA · ",
            hbib("transformer-paper", "arXiv:1706.03762v7 [cs.CL]"), h("br"),
            "Code: ", h("a", { href:"https://github.com/tensorflow/tensor2tensor", target:"_blank", rel:"noopener noreferrer" }, "github.com/tensorflow/tensor2tensor"))),
        preview(h("div", { class:"fan-stage" }, fan), "visual", [.64, .06, .33, .78])),
    };
  },
});
