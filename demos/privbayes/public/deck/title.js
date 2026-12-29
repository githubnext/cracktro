window.CracktroDeck.slide({
  id: "title",
  scope: true,
  css: `
    .pbt { display:grid; grid-template-columns:900px 1fr; gap:40px; align-items:center;
      padding:70px 96px 64px; box-sizing:border-box; height:100%; }
    .pbt-text { display:grid; gap:22px; align-content:center; }
    .pbt-kicker { color:var(--blue); font:750 23px/1.2 var(--mono); letter-spacing:.1em; text-transform:uppercase; }
    .pbt h1 { color:var(--ink); font:700 86px/1.02 Georgia,serif; letter-spacing:-.035em; margin:0; }
    .pbt-action { color:var(--blue); font:italic 700 41px/1.15 Georgia,serif; margin:4px 0 6px; white-space:nowrap; }
    .pbt-authors { color:var(--ink); font:650 28px/1.35 var(--sans); margin:8px 0 0; }
    .pbt-foot { display:grid; gap:8px; margin-top:14px; padding-top:16px; border-top:2px solid var(--rule); }
    .pbt-authors sup, .pbt-affil sup { color:var(--amber); font-weight:800; font-size:.62em; margin-left:2px; }
    .pbt-affil { color:var(--muted); font:500 20px/1.4 var(--sans); margin:0; }
    .pbt-venue { display:flex; flex-wrap:wrap; gap:8px 20px; align-items:center; color:var(--muted); font-size:20px; }
    .pbt-venue a { color:var(--blue); }
    .pbt-note { color:var(--amber); font:700 16px/1.2 var(--mono); letter-spacing:.05em; }
    .pbt-art svg { display:block; width:100%; height:880px; overflow:hidden; }
    .pbt-halo { paint-order:stroke; stroke:var(--paper); stroke-width:7px; stroke-linejoin:round; }
    .pbt-wave { animation:pbt-wave 4200ms linear infinite; }
    .pbt-slab { transform:translate(0,-230px) rotate(-2deg); transform-box:view-box; transform-origin:400px 600px;
      animation:pbt-sink 3600ms cubic-bezier(.5,0,.6,1) 500ms both, pbt-sway 5200ms ease-in-out 4100ms infinite; }
    .pbt .pbt-late { animation:pbt-sink 3600ms cubic-bezier(.5,0,.6,1) 500ms both, pbt-show 4100ms linear both, pbt-sway 5200ms ease-in-out 4100ms infinite; }
    .pbt-float { animation:pbt-bob 3400ms ease-in-out infinite; }
    .pbt-speck { fill:var(--amber); animation:pbt-speck 2600ms ease-in-out infinite; }
    .pbt-bub { fill:var(--paper); stroke:var(--ink); stroke-width:2.5; animation:pbt-rise 2400ms ease-in infinite; }
    .pbt-ripple { fill:none; stroke:var(--ink); stroke-width:2.5; opacity:.7; }
    .pbt-gauge { stroke:var(--ink); stroke-width:3; stroke-dasharray:7 6; fill:none; }
    .pbt-edge { fill:none; stroke:var(--blue); stroke-width:3.5; stroke-linecap:round; opacity:.75; }
    @keyframes pbt-wave { from { transform:translate(0,0); } to { transform:translate(-230px,0); } }
    @keyframes pbt-sink { from { transform:translate(0,-230px) rotate(-2deg); } to { transform:translate(0,0) rotate(2deg); } }
    @keyframes pbt-sway { 0%,100% { transform:translate(0,0) rotate(2deg); } 50% { transform:translate(0,10px) rotate(1deg); } }
    @keyframes pbt-show { 0%,80% { opacity:0; } 100% { opacity:1; } }
    @keyframes pbt-bob { 0%,100% { transform:translate(0,0); } 50% { transform:translate(0,-10px); } }
    @keyframes pbt-rise { 0% { transform:translate(0,14px); opacity:.5; } 60% { opacity:1; } 100% { transform:translate(0,-10px); opacity:.6; } }
    @keyframes pbt-speck { 0%,100% { opacity:.2; } 50% { opacity:1; } }
    :is(.still,.cr-still,.motion-off) .pbt :is(.pbt-wave,.pbt-float,.pbt-speck,.pbt-bub) { animation:none; transform:none; opacity:1; }
    :is(.still,.cr-still,.motion-off) .pbt .pbt-slab { animation:none; transform:rotate(2deg); opacity:1; }
    @media (prefers-reduced-motion:reduce) {
      .pbt :is(.pbt-wave,.pbt-float,.pbt-speck,.pbt-bub) { animation:none; transform:none; opacity:1; }
      .pbt .pbt-slab { animation:none; transform:rotate(2deg); opacity:1; }
    }
  `,
  build({ h, s, uid, url, paperUrl, preview }) {
    const doi = "https://doi.org/10.1145/2588555.2588573";
    const surface = 420, A = 6, L = 230;
    const wavePts = [];
    for (let x = -10; x <= 1050; x += 10) wavePts.push(`${x} ${(surface + A * Math.sin(x / L * 2 * Math.PI)).toFixed(1)}`);
    const crestD = `M${wavePts.join(" L")}`;
    const water = s("pattern", { id: uid("water"), width: 14, height: 14, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" },
      s("rect", { width: 14, height: 14, fill: "var(--amber)", opacity: .26 }),
      s("line", { x1: 0, y1: 0, x2: 0, y2: 14, stroke: "var(--amber)", "stroke-width": 3, opacity: .45 }));
    const sx = 130, sy = 500, sw = 540, sh = 330, cell = 27;
    const grid = [];
    for (let x = sx + cell; x < sx + sw; x += cell) grid.push(s("line", { x1: x, x2: x, y1: sy, y2: sy + sh, stroke: "#9aa7b4", "stroke-width": 1.5 }));
    for (let yy = sy + cell; yy < sy + sh; yy += cell) grid.push(s("line", { x1: sx, x2: sx + sw, y1: yy, y2: yy, stroke: "#9aa7b4", "stroke-width": 1.5 }));
    const slab = s("g", { class: "pbt-slab cr-motion", "data-cr-chart-mark": "" },
      s("rect", { x: sx, y: sy, width: sw, height: sh, rx: 6, fill: "#e3e7ec", stroke: "var(--ink)", "stroke-width": 4 }), grid);
    const slabText = s("g", { class: "pbt-slab pbt-late cr-motion" },
      s("text", { x: sx + sw / 2, y: sy + 140, "text-anchor": "middle", fill: "var(--ink)", "font-size": 40, "font-weight": 800,
        "font-family": "Georgia,serif", class: "pbt-halo" }, "the whole joint table"),
      s("text", { x: sx + sw / 2, y: sy + 214, "text-anchor": "middle", fill: "var(--ink)", "font-size": 30, "font-weight": 700,
        class: "pbt-halo" }, "20¹⁰ ≈ 10¹³ cells, drowned"));
    const tables = { age: [400, 92], education: [190, 210], workclass: [610, 210], title: [300, 336], income: [530, 336] };
    const edges = [["age", "education"], ["age", "workclass"], ["age", "title"], ["education", "title"],
      ["workclass", "title"], ["workclass", "income"], ["title", "income"]];
    const T = 66, half = T / 2;
    const edgeEls = edges.map(([a, b]) => {
      const [x1, y1] = tables[a], [x2, y2] = tables[b];
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, pad = 52;
      return s("path", { d: `M${x1 + ux * pad} ${y1 + uy * pad} L${x2 - ux * (pad + 6)} ${y2 - uy * (pad + 6)}`,
        class: "pbt-edge", "marker-end": url("arrow") });
    });
    const marker = s("marker", { id: uid("arrow"), viewBox: "0 0 12 12", markerWidth: 13, markerHeight: 13,
      markerUnits: "userSpaceOnUse", refX: 11, refY: 6, orient: "auto" }, s("path", { d: "M1 1 L11 6 L1 11 Z", fill: "var(--blue)" }));
    const shades = [.95, .35, .7, .5, .85, .25, .6, .4, .9];
    const tableEls = Object.entries(tables).map(([name, [x, y]], i) => s("g", { class: "pbt-float cr-motion", "data-cr-chart-mark": "",
      style: `animation-delay:${-i * 680}ms` },
      s("rect", { x: x - half - 4, y: y - half - 4, width: T + 8, height: T + 8, rx: 8, fill: "white", stroke: "var(--ink)", "stroke-width": 3 }),
      shades.map((o, j) => s("rect", { x: x - half + (j % 3) * 22 + 1, y: y - half + Math.floor(j / 3) * 22 + 1, width: 20, height: 20, rx: 2,
        fill: "var(--blue)", opacity: shades[(j + i * 2) % 9] })),
      [0, 1].map(j => s("circle", { cx: x - half + 12 + j * 40, cy: y - half + 14 + j * 34, r: 5, class: "pbt-speck cr-motion",
        style: `animation-delay:${-((i * 2 + j) * 530)}ms` })),
      s("text", { x, y: y + half + 34, "text-anchor": "middle", fill: "var(--ink)", "font-size": 25, "font-weight": 700, class: "pbt-halo" }, name)));
    const bubbles = [[404, 486, 8], [392, 464, 6], [410, 446, 5], [398, 432, 4], [560, 492, 7], [572, 470, 5], [564, 452, 4]]
      .map(([cx, cy, r], i) => s("circle", { cx, cy, r, class: "pbt-bub cr-motion", style: `animation-delay:${-i * 340}ms` }));
    const sinkCue = s("g", {},
      s("ellipse", { cx: 400, cy: surface + 4, rx: 70, ry: 7, class: "pbt-ripple" }),
      s("ellipse", { cx: 400, cy: surface + 4, rx: 120, ry: 11, class: "pbt-ripple", opacity: .45 }),
      s("path", { d: `M84 ${surface + 8} L84 ${sy - 4}`, class: "pbt-gauge" }),
      s("path", { d: `M76 ${sy - 16} L84 ${sy - 2} L92 ${sy - 16}`, fill: "none", stroke: "var(--ink)", "stroke-width": 3 }),
      s("path", { d: `M70 ${surface + 8} L98 ${surface + 8}`, stroke: "var(--ink)", "stroke-width": 3 }),
      s("text", { x: 104, y: surface + 50, fill: "var(--ink)", "font-size": 22, "font-weight": 800, class: "pbt-halo" }, "sunk"),
      bubbles);
    const art = s("svg", { viewBox: "0 0 800 880", role: "img", "aria-labelledby": uid("t"), "aria-describedby": uid("d") },
      s("title", { id: uid("t") }, "A huge joint table sinking under the noise sea while five small network tables float above it"),
      s("desc", { id: uid("d") }, "A grey slab labelled the whole joint table, 20 to the 10th cells, sinks beneath a wavy amber noise sea, leaving ripples on the surface, a trail of bubbles and a depth marker labelled sunk. Above the waterline, five small blue tables for age, education, workclass, title and income bob on the surface, linked by Bayesian-network arrows, each with a few amber noise specks. Illustrative of the method, not data."),
      s("defs", {}, water, marker),
      s("g", { "data-cr-chart": "" }, slab),
      s("g", { class: "pbt-wave" },
        s("path", { d: `${crestD} L1050 900 L-10 900 Z`, fill: url("water") }),
        s("path", { d: crestD, fill: "none", stroke: "var(--amber)", "stroke-width": 6, "stroke-linecap": "round" })),
      s("g", { "data-cr-chart": "" },
        slabText, sinkCue, edgeEls, tableEls,
        s("text", { x: 790, y: surface + 52, "text-anchor": "end", fill: "var(--amber)", "font-size": 26, "font-weight": 800,
          "letter-spacing": "0.14em", class: "pbt-halo" }, "NOISE SEA"),
        s("text", { x: 10, y: 24, "text-anchor": "start", fill: "var(--amber)", "font-size": 19, "font-weight": 750,
          "font-family": "ui-monospace,monospace", "letter-spacing": "0.06em", class: "pbt-halo" }, "ILLUSTRATIVE")));

    const sup = n => h("sup", {}, String(n));
    const el = h("section", { class: "slide pb pbt" },
      h("div", { class: "pbt-text" },
        h("p", { class: "pbt-kicker" }, "SIGMOD 2014 · Snowbird, Utah"),
        preview(h("h1", {}, "PrivBayes: Private Data Release via Bayesian Networks"), "title"),
        h("p", { class: "pbt-action" }, "Blur a few small tables, not the whole joint."),
        h("p", { class: "pbt-authors" }, "Jun Zhang", sup(1), " · Graham Cormode", sup(2), " · Cecilia M. Procopiuc", sup(3),
          " · Divesh Srivastava", sup(3), " · Xiaokui Xiao", sup(1)),
        h("div", { class: "pbt-foot" },
        h("p", { class: "pbt-affil" }, sup(1), "Nanyang Technological University   ", sup(2), "University of Warwick   ",
          sup(3), "AT&T Labs – Research"),
        h("div", { class: "pbt-venue" },
          h("a", { href: doi }, "doi:10.1145/2588555.2588573"),
          h("a", { href: paperUrl(1) }, "PDF"),
          h("span", { class: "pbt-note" }, "NO OFFICIAL CODE · A LATER SLIDE AUDITS AN UNOFFICIAL REIMPLEMENTATION")))),
      preview(h("div", { class: "pbt-art" }, art), "visual"));

    return {
      group: "hook", el,
      notes: "What: PrivBayes: Private Data Release via Bayesian Networks, by Jun Zhang, Graham Cormode, Cecilia M. Procopiuc, Divesh Srivastava and Xiaokui Xiao (Nanyang Technological University, University of Warwick, AT&T Labs – Research), SIGMOD 2014.\nWhy: Illustrative picture of the whole idea: the full joint table sinks under the privacy noise, while the small tables a Bayesian network needs float above it; learn which attributes depend on which, blur only those small tables, then sample synthetic rows.\nWhen: Introduce the paper and authors, then move to the problem with publishing a full table.",
    };
  },
});
