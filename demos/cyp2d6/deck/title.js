window.CracktroDeck.slide({
  id:"title",
  experience:{ soundtrack:{
    bed:{ instrument:"pad", notes:[50, 57], gain:.011, cutoff:760 },
    question:{ instrument:"glass", motif:"footnote", everyBars:2, gain:.009, cutoff:2200 },
  } },
  scope:true,
  css:`
    .cyp-cover { grid-row:1/3; display:grid; grid-template-columns:720px 1fr; gap:40px; align-items:center; }
    .cyp-cover h1 { font:700 150px/.92 Helvetica,Arial,sans-serif; letter-spacing:-.045em; color:var(--ink); }
    .cyp-cover h1 i { color:var(--blue); }
    .cyp-cover .cyp-tag { margin-top:26px; font:400 46px/1.12 Helvetica,Arial,sans-serif; color:var(--ink); max-width:640px; }
    .cyp-cover .cyp-tag b { color:var(--verm-ink); }
    .cyp-cover svg { width:100%; height:100%; max-height:760px; overflow:visible; }
    .cyp-dot { offset-rotate:0deg; animation:cyp-flow var(--dur) linear infinite; animation-delay:var(--delay); }
    .cyp-pile { animation:cyp-pile 2.4s ease-in-out infinite alternate; transform-box:fill-box; transform-origin:center bottom; }
    .cyp.cr-still .cyp-dot, .motion-off .cyp-dot { offset-distance:var(--pos); }
    @media (prefers-reduced-motion:reduce) { .cyp-dot { animation:none; offset-distance:var(--pos); } .cyp-pile { animation:none; } }
    @keyframes cyp-flow { from { offset-distance:0%; opacity:0; } 8% { opacity:1; } 92% { opacity:1; } to { offset-distance:100%; opacity:0; } }
    @keyframes cyp-pile { from { transform:scaleY(.7); } to { transform:scaleY(1.06); } }
  `,
  build({ h, s, cypFoot }) {
    const lanes = [
      { y:110, label:"Ultrarapid", code:"UM", color:"var(--purple)", ink:"var(--purple-ink)", dur:"1.1s", n:7, end:840 },
      { y:250, label:"Normal", code:"NM", color:"var(--blue)", ink:"var(--blue-ink)", dur:"2.2s", n:5, end:840 },
      { y:390, label:"Intermediate", code:"IM", color:"var(--orange)", ink:"var(--orange-ink)", dur:"4.4s", n:4, end:840 },
      { y:530, label:"Poor", code:"PM", color:"var(--verm)", ink:"var(--verm-ink)", dur:"0s", n:0, end:500 },
    ];
    const fork = 250;
    const lane = l => {
      const d = `M190 ${fork} C 330 ${fork}, 360 ${l.y}, 470 ${l.y} L ${l.end} ${l.y}`;
      const dots = Array.from({ length:l.n }, (_, i) => s("circle", {
        class:"cyp-dot", r:13, fill:l.color,
        style:`offset-path:path('${d}'); --dur:${l.dur}; --delay:${(-i * parseFloat(l.dur) / l.n).toFixed(2)}s; --pos:${Math.round(100 * (i + .5) / l.n)}%`,
      }));
      return s("g", {},
        s("path", { d, fill:"none", stroke:"var(--gene)", "stroke-width":44, "stroke-linecap":"round" }),
        s("path", { d, fill:"none", stroke:l.color, "stroke-width":3, "stroke-dasharray":"2 12", opacity:".7" }),
        ...dots,
        l.code === "PM"
          ? s("g", {},
              s("rect", { x:520, y:l.y - 44, width:22, height:88, rx:6, fill:l.ink }),
              s("g", { class:"cyp-pile" }, ...[0, 1, 2, 3, 4, 5].map(i =>
                s("circle", { cx:494 - (i % 3) * 26, cy:l.y + 14 - Math.floor(i / 3) * 24, r:13, fill:l.color })))) : null,
        s("text", { x:880, y:l.y - 6, fill:l.ink, "font-size":40, "font-weight":700, "font-family":"Helvetica,Arial,sans-serif" }, l.label),
        s("text", { x:880, y:l.y + 34, fill:"var(--muted)", "font-size":24, "font-family":"ui-monospace,Menlo,monospace" }, `${l.code} · metabolizer`));
    };
    const exons = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => s("rect", { x:40 + i * 42, y:672, width:26, height:44, rx:3, fill:"var(--blue)" }));
    return {
      group:"intro",
      el:h("section", { class:"slide cyp" },
        h("div", { class:"cyp-cover" },
          h("header", {},
            h("p", { class:"cyp-kicker" }, "PharmVar GeneFocus"),
            h("h1", {}, h("i", {}, "CYP2D6")),
            h("p", { class:"cyp-tag" }, "One gene. ", h("b", {}, "Four"), " ways to handle the same pill.")),
          s("svg", { viewBox:"0 0 1160 760", role:"img",
            "aria-label":"A single pill feeds four lanes. In the ultrarapid lane drug dots stream quickly; normal moves steadily; intermediate moves slowly; in the poor metabolizer lane a barrier stops the dots and they pile up. Below, the CYP2D6 gene is drawn as nine exons." },
            s("g", { transform:"translate(70 250) rotate(-28)" },
              s("rect", { x:-80, y:-36, width:160, height:72, rx:36, fill:"#fff", stroke:"var(--ink)", "stroke-width":4 }),
              s("path", { d:"M0 -36 A36 36 0 0 1 0 36 L 44 36 A36 36 0 0 0 44 -36 Z", fill:"var(--blue)" }),
              s("rect", { x:0, y:-36, width:44, height:72, fill:"var(--blue)" }),
              s("path", { d:"M44 -36 A36 36 0 0 1 44 36", fill:"var(--blue)" })),
            ...lanes.map(lane),
            s("path", { d:"M40 694H440", stroke:"var(--ink)", "stroke-width":3 }),
            ...exons,
            s("text", { x:470, y:704, fill:"var(--muted)", "font-size":24, "font-family":"ui-monospace,Menlo,monospace" }, "9 exons · ~4.4 kb · chromosome 22q13"))),
        cypFoot(h, "An interactive reading of Nofziger, Turner … Gaedigk · Clin Pharmacol Ther 107(1) · 2020")),
      notes:"What: One pill splits into four lanes, one per CYP2D6 metabolizer group. Drug moves fast in the ultrarapid lane and stops in the poor lane.\nWhy: The review explains how PharmVar names CYP2D6 variation so labs, CPIC and PharmGKB can turn a genotype into one of these four groups consistently.\nWhen: Ask the room which lane they think they are in, and how a lab would know.",
    };
  },
});
