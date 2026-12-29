window.CracktroDeck.slide({
  id: "title",
  scope: true,
  css: `
    .title-slide { display:flex; flex-direction:column; }
    .title-slide .title-head { color:var(--ink); font:700 56px/1.12 Georgia,serif; letter-spacing:-.03em;
      margin:14px 0 0; max-width:1636px; animation:title-land .7s cubic-bezier(.2,.68,.2,1) both paused; }
    .title-slide .title-brand { display:block; color:var(--blue); font-size:124px; line-height:1; letter-spacing:-.05em; }
    .title-body { flex:1; min-height:0; display:grid; grid-template-columns:900px minmax(0,1fr); gap:44px;
      align-items:center; margin-top:22px; }
    .title-meta { display:grid; gap:16px; align-content:center; }
    .title-authors { color:var(--ink); font:680 38px/1.2 var(--sans); }
    .title-authors sup { color:var(--blue); font-size:.6em; margin-left:2px; }
    .title-affil { color:var(--muted); font-size:26px; line-height:1.3; }
    .title-affil sup { color:var(--blue); margin-right:6px; }
    .title-link { color:var(--blue); font:650 24px/1.3 var(--mono); text-decoration:none; overflow-wrap:anywhere; }
    .title-link:hover { text-decoration:underline; }
    .title-tagline { color:var(--ink); font:400 40px/1.2 Georgia,serif; margin-top:14px; max-width:880px; }
    .title-tagline em { color:var(--amber); font-style:normal; font-weight:700; }
    .title-tree { display:block; width:100%; height:auto; max-height:540px; }
    .title-zone { fill:none; stroke:var(--rule); stroke-width:3; stroke-dasharray:10 12; }
    .title-band { fill:color-mix(in srgb,var(--blue) 16%,var(--paper)); stroke:var(--blue); stroke-width:2; stroke-opacity:.45; }
    .title-edge { fill:none; stroke:var(--blue); stroke-width:6; stroke-linecap:round; }
    .title-node { fill:var(--paper); stroke:var(--blue); stroke-width:5; transform-box:fill-box; transform-origin:center; }
    .title-root { fill:var(--blue); }
    .title-stub { fill:none; stroke:var(--muted); stroke-width:4; stroke-linecap:round; stroke-dasharray:4 10; }
    .title-stub-end { fill:var(--paper); stroke:var(--muted); stroke-width:3; }
    .title-zone-label { fill:var(--muted); font:650 21px var(--mono); letter-spacing:.06em; }
    .title-band-label { fill:var(--blue); font:750 21px var(--mono); letter-spacing:.06em; }
    .title-b0 { fill:var(--ink); font:italic 700 30px Georgia,serif; }
    .title-probe { fill:var(--amber); stroke:var(--paper); stroke-width:3; transform:translate(600px,138px);
      animation:title-probe 4.2s cubic-bezier(.45,0,.55,1) 1.8s infinite both paused; }
    .title-edge, .title-band { transform-origin:50px 260px; }
    .title-grow { animation:title-grow .5s cubic-bezier(.2,.68,.2,1) both paused; }
    .title-fade { opacity:.38; animation:title-fade 1.6s ease-out both paused; }
    .title-slide .sarsop-foot { margin-top:16px; }
    .title-cue { color:var(--muted); font:650 22px var(--mono); letter-spacing:.08em; margin-top:8px; }
    .title-t100 { animation-delay:100ms; } .title-t200 { animation-delay:200ms; } .title-t350 { animation-delay:350ms; } .title-t500 { animation-delay:500ms; } .title-t620 { animation-delay:620ms; }
    .title-t650 { animation-delay:650ms; } .title-t760 { animation-delay:760ms; } .title-t800 { animation-delay:800ms; } .title-t950 { animation-delay:950ms; } .title-t1100 { animation-delay:1100ms; }
    @keyframes title-land { from { opacity:0; transform:translateY(22px); } to { opacity:1; transform:none; } }
    @keyframes title-grow { from { opacity:0; transform:scale(.4); } to { opacity:1; transform:none; } }
    @keyframes title-fade { 0% { opacity:0; } 35% { opacity:.9; } 100% { opacity:.38; } }
    @keyframes title-probe {
      0% { transform:translate(50px,260px); opacity:0; }
      8% { opacity:1; }
      30% { transform:translate(230px,232px); }
      58% { transform:translate(410px,184px); }
      86%, 92% { transform:translate(600px,138px); opacity:1; }
      100% { transform:translate(600px,138px); opacity:0; }
    }
    .cr-still .title-slide :is(.title-head,.title-grow,.title-fade,.title-probe) { animation:none; }
    @media (prefers-reduced-motion: reduce) {
      .title-slide :is(.title-head,.title-grow,.title-fade,.title-probe) { animation:none; }
    }
  `,
  build: ({ h, s, hbib, preview, svgLabel, stepper, uid }) => {
    const text = svgLabel({});
    const node = (x, y, ms, extra = "") =>
      s("circle", { cx: x, cy: y, r: 15, class: `title-node title-grow title-t${ms} ${extra}` });
    const edge = (d, ms) => s("path", { d, class: `title-edge title-grow title-t${ms}` });
    const stub = (d, x, y, ms) => s("g", { class: `title-fade title-t${ms}` },
      s("path", { d, class: "title-stub" }),
      s("circle", { cx: x, cy: y, r: 10, class: "title-stub-end" }));
    const tree = preview(s("svg", {
      class: "title-tree", viewBox: "0 0 720 520", role: "img",
      "aria-labelledby": uid("tree-title"), "aria-describedby": uid("tree-desc"),
    },
      s("title", { id: uid("tree-title") }, "A belief tree growing toward optimally reachable beliefs"),
      s("desc", { id: uid("tree-desc") }, "From the initial belief b0, branches inside the optimally reachable band grow three levels deep while branches outside it stop early and fade. A marker travels along one deep branch. Illustrative schematic."),
      s("path", { class: "title-zone", d: "M50 260 C190 110 400 34 704 24 V496 C400 486 190 410 50 260 Z" }),
      text(690, 448, "R(b₀) · REACHABLE", { class: "title-zone-label", "text-anchor": "end" }),
      s("path", { class: "title-band title-grow title-t200", d: "M50 260 C220 196 420 116 704 98 V306 C420 304 220 290 50 260 Z" }),
      text(696, 84, "R*(b₀) · OPTIMALLY REACHABLE", { class: "title-band-label", "text-anchor": "end" }),
      stub("M50 260 L210 150 L330 104", 330, 104, 500),
      stub("M50 260 L215 370 L340 420", 340, 420, 620),
      stub("M215 370 L330 352", 330, 352, 760),
      edge("M50 260 L230 232", 350),
      edge("M230 232 L410 184 M230 232 L410 264", 650),
      edge("M410 184 L600 138 M410 184 L600 208 M410 264 L600 282", 950),
      node(230, 232, 500), node(410, 184, 800), node(410, 264, 800),
      node(600, 138, 1100), node(600, 208, 1100), node(600, 282, 1100),
      s("circle", { cx: 50, cy: 260, r: 19, class: "title-node title-root title-grow title-t100" }),
      text(36, 312, "b₀", { class: "title-b0" }),
      s("circle", { cx: 0, cy: 0, r: 11, class: "title-probe", "aria-hidden": "true" })), "visual");

    const doi = "10.15607/RSS.2008.IV.009";
    const code = "https://github.com/AdaCompNUS/sarsop/tree/d9141104392fd0a7b35327fdf7d40ef4b71a13ca";
    const ext = { target: "_blank", rel: "noopener noreferrer" };
    const el = h("section", { class: "slide sarsop title-slide" },
      h("p", { class: "sarsop-kicker" }, "Robotics: Science and Systems IV · 2008"),
      preview(h("h1", { class: "title-head" },
        h("span", { class: "title-brand" }, "SARSOP:"),
        "Efficient Point-Based POMDP Planning by Approximating Optimally Reachable Belief Spaces"), "title"),
      h("div", { class: "title-body" },
        h("div", { class: "title-meta" },
          h("p", { class: "title-authors" },
            "Hanna Kurniawati", h("sup", {}, "1"), " · David Hsu", h("sup", {}, "1"), " · Wee Sun Lee", h("sup", {}, "1")),
          h("p", { class: "title-affil" }, h("sup", {}, "1"),
            "Department of Computer Science, National University of Singapore, Singapore 117590, Singapore"),
          h("a", { class: "title-link", href: `https://doi.org/${doi}`, ...ext }, `RSS 2008 · doi:${doi} ↗`),
          h("a", { class: "title-link", href: code, ...ext }, "Code: APPL toolkit, later NUS release ↗"),
          h("p", { class: "title-tagline" },
            "Don’t sample every belief. Sample the ones an ", h("em", {}, "optimal policy can reach"), "."),
          h("p", { class: "title-cue" }, "Press → to start")),
        tree),
      h("footer", { class: "sarsop-foot" },
        hbib("sarsop-2008", "Kurniawati, Hsu & Lee · PDF p. 1"),
        hbib("appl-code", "APPL repository")));
    return {
      group: "title",
      el,
      notes: "What: The paper's title, authors, affiliation and venue, beside a belief tree that grows only inside the optimally reachable band.\nWhy: SARSOP's central idea is to sample near beliefs an optimal policy can reach instead of the whole belief space.\nWhen: Open the talk; ask which beliefs are worth visiting before advancing.",
      ...stepper(0, { el }),
    };
  },
});
