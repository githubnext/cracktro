window.CracktroDeck.slide({
  id: "hook",
  scope: true,
  css: `
    .slide.pd.pd-hook { grid-template: auto minmax(0, 1fr) auto / minmax(0, 820px) minmax(0, 1fr); column-gap: 60px; row-gap: 0; padding: 70px 100px 70px 120px; }
    .pd-hook .hk-copy { grid-row: 1 / 3; display: flex; flex-direction: column; gap: 30px; min-height: 0; }
    .pd-hook h2 { font-size: 104px; line-height: .96; letter-spacing: -.05em; }
    .pd-hook h2 em { font-style: normal; color: var(--pd-path); }
    .pd-hook .hk-read { position: relative; flex: 1; min-height: 0; }
    .pd-hook .hk-r { position: absolute; inset: 0 0 auto 0; display: grid; gap: 12px; }
    .slide.pd.pd-hook .hk-big { margin: 0 0 10px; font: 850 150px/1.05 var(--display); letter-spacing: -.05em; color: var(--pd-path); }
    .slide.pd.pd-hook .hk-r1 .hk-big { color: var(--pd-lock); font-size: 120px; margin-bottom: 14px; }
    .pd-hook .hk-label { font: 650 30px/1.2 var(--sans); }
    .pd-hook .hk-meta { font: 600 22px/1.45 var(--mono); color: var(--pd-muted); letter-spacing: .02em; }
    .pd-hook blockquote { margin: 4px 0 0; padding-left: 22px; border-left: 6px solid var(--pd-lock); font: 500 29px/1.3 var(--sans); color: var(--pd-ink); }
    .pd-hook .hk-r1 { opacity: 0; visibility: hidden; transform: translateY(50px); }
    .pd-hook .hk-r0, .pd-hook .hk-r1 { transition: opacity .5s ease, transform .7s cubic-bezier(.2,.8,.25,1), visibility 0s linear .5s; }
    .pd-hook[data-beat="1"] .hk-r0 { opacity: 0; visibility: hidden; transform: translateY(-50px); }
    .pd-hook[data-beat="1"] .hk-r1 { opacity: 1; visibility: visible; transform: none; transition-delay: 0s; }
    .pd-hook .hk-grid { grid-column: 2; grid-row: 1 / 3; align-self: center; width: 100%; height: auto; max-height: 100%; overflow: visible; }
    .pd-hook .hk-tile { transform-box: fill-box; transform-origin: center; }
    .pd-hook.active .hk-tile { animation: hk-drop .7s cubic-bezier(.2,.9,.3,1.2) both; animation-delay: var(--d); }
    @keyframes hk-drop { from { transform: translateY(-120px) rotate(-8deg); opacity: 0; } to { transform: none; opacity: 1; } }
    .pd-hook .hk-q { opacity: 0; transform-box: fill-box; transform-origin: center; transform: scale(0); transition: transform .45s cubic-bezier(.3,1.6,.5,1), opacity .2s; transition-delay: var(--q); }
    .pd-hook[data-beat="1"] .hk-q { opacity: 1; transform: none; }
    .pd-hook .hk-scan { transform: translateY(-40px); opacity: 0; transition: transform 1.5s linear, opacity .3s; }
    .pd-hook[data-beat="1"] .hk-scan { transform: translateY(880px); opacity: 1; }
    .pd-hook .pd-foot { grid-column: 1 / 3; }
    .pd-hook.cr-still *, html.motion-off .pd-hook * { animation: none !important; transition: none !important; }
    .pd-hook.cr-still .hk-scan, html.motion-off .pd-hook .hk-scan { opacity: 0 !important; }
    @media (prefers-reduced-motion: reduce) { .pd-hook * { animation: none !important; transition: none !important; } .pd-hook .hk-scan { opacity: 0 !important; } }
  `,
  build({ h, s, stepper }) {
    const cols = 10, rows = 8, w = 78, hgt = 96, gap = 14;
    const tiles = [];
    for (let i = 0; i < cols * rows; i++) {
      const c = i % cols, r = Math.floor(i / cols), x = c * (w + gap), y = r * (hgt + gap) + 20;
      const hl = 30 + ((i * 7) % 4) * 14;
      tiles.push(s("g", { class: "hk-tile", style: `--d:${(r * 70 + c * 25)}ms` },
        s("path", { d: `M${x} ${y} H${x + w - 18} L${x + w} ${y + 18} V${y + hgt} H${x} Z`, fill: "var(--pd-panel-2)", stroke: "var(--pd-rule)", "stroke-width": 2 }),
        s("path", { d: `M${x + w - 18} ${y} V${y + 18} H${x + w}`, fill: "none", stroke: "var(--pd-rule)", "stroke-width": 2 }),
        ...[14, 30, 44, 58, 72, 86].filter(dy => dy !== hl).map((dy, k) =>
          s("path", { d: `M${x + 10} ${y + dy} H${x + (k % 2 ? 54 : 64)}`, stroke: "var(--pd-muted)", "stroke-width": 3, opacity: .45 })),
        s("rect", { x: x + 8, y: y + hl - 6, width: 58, height: 12, rx: 3, fill: "var(--pd-path)" }),
        s("g", { class: "hk-q", style: `--q:${r * 180 + 60}ms` },
          s("circle", { cx: x + w - 12, cy: y + hgt - 14, r: 22, fill: "var(--pd-lock)", stroke: "var(--pd-bg)", "stroke-width": 3 }),
          s("path", { d: `M${x + w - 20} ${y + hgt - 20} a8 8 0 1 1 8 8 v5`, fill: "none", stroke: "var(--pd-bg)", "stroke-width": 4.5, "stroke-linecap": "round" }),
          s("circle", { cx: x + w - 12, cy: y + hgt - 1, r: 2.8, fill: "var(--pd-bg)" }))));
    }
    const W = cols * (w + gap) - gap, H = rows * (hgt + gap) - gap + 40;
    const grid = s("svg", {
      class: "hk-grid", viewBox: `-10 -10 ${W + 30} ${H + 60}`, role: "img", "data-cr-chart": "",
      "aria-label": "Eighty paper icons, each with an amber highlight standing for a mention of path dependence.",
    },
      s("text", { x: 0, y: 0, "font-size": 22, fill: "var(--pd-muted)", class: "pd-mono" }, "1 ICON = 1 PAPER · 80 SHOWN, “MORE THAN EIGHTY” REPORTED"),
      ...tiles,
      s("g", { class: "hk-scan", "aria-hidden": "true" },
        s("rect", { x: -10, y: 0, width: W + 30, height: 8, rx: 4, fill: "var(--pd-blue)" }),
        s("rect", { x: -10, y: -40, width: W + 30, height: 40, fill: "var(--pd-blue)", opacity: .18 })),
      s("text", { x: W, y: H + 40, "text-anchor": "end", "font-size": 30, "font-weight": 800, fill: "var(--pd-path)" }, "+ more"));

    const el = h("section", { class: "slide pd pd-hook" },
      h("div", { class: "hk-copy" },
        h("p", { class: "pd-kicker" }, "Organization research · 1995–2008"),
        h("h2", {}, "Everyone says ", h("em", {}, "“path dependent.”"), " Nobody could test it."),
        h("div", { class: "hk-read" },
          h("div", { class: "hk-r hk-r0" },
            h("p", { class: "hk-big" }, "80+"),
            h("p", { class: "hk-label" }, "papers referred to path dependence"),
            h("p", { class: "hk-meta" }, "ASQ · Organization Science · Organization Studies", h("br"), "≈4.3% of their articles · 0.3 per issue", h("br"), "Authors’ quick search; method not reported")),
          h("div", { class: "hk-r hk-r1" },
            h("p", { class: "hk-big" }, "No test."),
            h("blockquote", {}, "“No indicators are available that allow for examining whether or not the organizational phenomena in question are actually path dependent.”"),
            h("p", { class: "hk-meta" }, "The usage is “more metaphorical than theoretical.”")))),
      grid,
      h("div", { class: "pd-foot" }, "Sydow, Schreyögg & Koch (2009) · PDF p. 1 and footnote 1"));

    const descriptions = [
      "Eighty paper icons drop in, each with an amber highlight for a mention of path dependence: more than eighty papers in three leading journals, 1995 to 2008, about 4.3 percent of articles.",
      "A blue scan sweeps down the grid and every paper gets a coral question mark. The readout becomes No test: no indicators are available to examine whether the phenomena are actually path dependent.",
    ];
    return {
      el, group: "hook",
      notes: "What: More than eighty papers in three top journals invoked path dependence, yet the authors found no indicators to check whether anything actually was.\nWhy: The gap motivates the whole talk: by the end the audience gets a test.\nWhen: Open cold; pause on the question marks before moving to the first band.",
      ...stepper(1, {
        el,
        describe: descriptions.slice(1),
        onStep(i) {
          el.dataset.beat = String(i);
          grid.setAttribute("aria-label", descriptions[i]);
        },
      }),
    };
  },
});
