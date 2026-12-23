window.CracktroDeck.slide({
  id: "atlas-gains", scope: true,
  css: `
    .ag-chart { display:block; width:100%; height:540px; margin:18px 0 0; overflow:visible; }
    .ag-chart text { fill:#102d48; font:700 23px system-ui,sans-serif; }
    .ag-chart .ag-corpus { font:700 30px Georgia,serif; }
    .ag-chart .ag-tau { fill:#9d4418; }
    .ag-chart .ag-con { fill:#155276; }
    .ag-chart .ag-small { fill:#435b70; font-weight:500; font-size:20px; }
    .ag-chart .ag-gain { font:700 31px Georgia,serif; }
    .ag-chart .ag-wall { font:700 52px Georgia,serif; }
    .ag-chart .ag-tiny { font:700 26px Georgia,serif; }
    .ag-chart .ag-ask { fill:#9d4418; font:700 92px Georgia,serif; }
    .ag-chart .ag-share { fill:#102d48; font-size:24px; }
    .ag-axis { stroke:#7f93a5; stroke-width:2; }
    .ag-grid { stroke:#c9d6e0; stroke-width:2; stroke-dasharray:4 8; }
    .ag-divider { stroke:#102d48; stroke-width:3; stroke-dasharray:10 8; }
    .ag-col { stroke:#fff; stroke-width:2; transform-box:fill-box; transform-origin:50% 100%; }
    .ag-col.ag-rise { animation:ag-rise 820ms cubic-bezier(.2,.8,.25,1) both; }
    .ag-ghost { fill:none; stroke:#9d4418; stroke-width:3; stroke-dasharray:9 7; }
    .ag-fade { animation:ag-fade 420ms ease-out both; }
    @keyframes ag-rise { from { transform:scaleY(0); } to { transform:scaleY(1); } }
    @keyframes ag-fade { from { opacity:0; } to { opacity:1; } }
    .cr-still .ag-rise,.cr-still .ag-fade,.motion-off .ag-rise,.motion-off .ag-fade { animation:none; }
    @media (prefers-reduced-motion:reduce) { .ag-rise,.ag-fade { animation:none; } }
    .ag-status:empty { visibility:hidden; }
    .ag-status { min-height:40px; margin:4px 0 0; color:#102d48; font-size:29px; font-weight:690; }
    .ag-note { max-width:1380px; margin:6px 0 0; color:#435b70; font-size:21px; line-height:1.35; }
    .ag-note a { color:#155276; }
  `,
  build: ({ h, frame, stepper }) => {
    const corpora = [
      { name: "TauBench", cls: "ag-tau", wide: "2,381", fill: "#9d4418", base: 226, total: 2958, past: 93,
        buckets: [[1, 146, 0.6], [2, 56, 0.3], [3, 269, 20.5], [4, 106, 28.0], ["5+", 2381, 43.5]] },
      { name: "ConFETTI", cls: "ag-con", wide: "114", fill: "#155276", base: 482, total: 486, past: 74,
        buckets: [[1, 61, 0.0], [2, 64, 9.4], [3, 195, 20.0], [4, 52, 33.3], ["5+", 114, 41.4]] },
    ];
    const x0 = 214, width = 1444, k = 3.4;
    const svg = (tag, attrs, text) => {
      const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
      if (text !== undefined) node.textContent = text;
      return node;
    };
    const label = (x, y, text, cls = "", anchor = "middle") => svg("text", { x, y, class: cls, "text-anchor": anchor }, text);
    const chart = svg("svg", { class: "ag-chart", viewBox: "0 0 1668 540", role: "img", "data-cr-chart": "" });
    const status = h("p", { class: "ag-status", role: "status" });
    const prompts = [
      "Width shows where targets sit. Predict the height over the widest TauBench bucket.",
      "",
      "",
      "",
    ];
    const layout = ({ buckets, total }) => {
      let x = x0;
      return buckets.map(([hop, n, gain]) => {
        const w = width * n / total, cell = { hop, n, gain, x, w, mid: x + w / 2 };
        x += w;
        return cell;
      });
    };
    const strip = (corpus, revealed, fresh) => {
      const { name, cls, fill, base, past } = corpus;
      const cells = layout(corpus);
      const g = svg("g", { "data-corpus": name });
      g.append(label(0, base - 120, name, `ag-corpus ${cls}`, "start"),
        label(0, base - 88, `${corpus.total === 2958 ? "2,958" : corpus.total} targets`, "ag-small", "start"),
        label(0, base - 62, "= full width", "ag-small", "start"),
        ...[25, 50].flatMap(v => [svg("path", { d: `M${x0} ${base - v * k}H${x0 + width}`, class: "ag-grid" }),
          label(x0 - 14, base - v * k + 8, v === 50 ? "50 pp" : String(v), "ag-small", "end")]),
        label(x0 - 14, base + 8, "0", "ag-small", "end"));
      cells.forEach((cell, i) => {
        const shown = revealed(i);
        const h0 = Math.max(cell.gain * k, 3);
        if (shown) {
          g.append(svg("rect", { x: cell.x, y: base - h0, width: cell.w, height: h0, fill,
            opacity: i < 2 ? .55 : 1, class: `ag-col${fresh(i) ? " ag-rise" : ""}`, "data-cr-chart-mark": "",
            style: fresh(i) ? `animation-delay:${(i % 3) * 120}ms` : "" }));
        } else {
          g.append(svg("rect", { x: cell.x + 2, y: base - 12, width: cell.w - 4, height: 12, class: "ag-ghost" }));
        }
      });
      g.append(svg("path", { d: `M${x0} ${base}H${x0 + width}`, class: "ag-axis" }));
      const [one, two, ...deep] = cells;
      const shallow = one.w + two.w;
      if (name === "TauBench") {
        g.append(label(x0 + shallow / 2, base + 30, "1 · 2 hops", "ag-small"), label(x0 + shallow / 2, base + 54, "146 · 56", "ag-small"));
        if (revealed(0)) g.append(label(x0 + shallow / 2 - 2, base - 14, "< 1 pp", `ag-tiny ${cls}`));
      } else {
        for (const cell of [one, two]) {
          g.append(label(cell.mid, base + 30, `${cell.hop} hop${cell.hop === 1 ? "" : "s"}`, "ag-small"),
            label(cell.mid, base + 54, String(cell.n), "ag-small"));
          if (revealed(0)) g.append(label(cell.mid, base - Math.max(cell.gain * k, 3) - 12, `+${cell.gain.toFixed(1)}`, `ag-gain ${cls}${fresh(0) ? " ag-fade" : ""}`));
        }
      }
      deep.forEach((cell, j) => {
        const i = j + 2, wide = cell.hop === "5+";
        g.append(label(cell.mid, base + 30, wide ? `5+ hops · ${corpus.wide} targets` : `${cell.hop} hops`, "ag-small"));
        if (!wide) g.append(label(cell.mid, base + 54, String(cell.n), "ag-small"));
        if (revealed(i)) {
          const big = wide && name === "TauBench", inside = !wide && name === "TauBench";
          const text = `+${cell.gain.toFixed(1)}${big ? " pp" : ""}`, fade = fresh(i) ? " ag-fade" : "";
          if (inside) {
            g.append(label(cell.w < 90 ? cell.x + cell.w + 2 : cell.mid - 14, base - cell.gain * k - 10, text,
              `ag-tiny ${cls}${fade}`, cell.w < 90 ? "end" : "middle"));
          } else if (big) {
            g.append(label(cell.mid, base - cell.gain * k - 14, text, `ag-wall ${cls}${fade}`));
          } else {
            g.append(label(cell.mid, base - cell.gain * k - 12, text, `ag-gain ${cls}${fade}`));
          }
        } else if (wide) {
          g.append(label(cell.mid, base - 60, "?", "ag-ask"));
        }
      });
      if (revealed(4)) {
        const xd = x0 + shallow;
        g.append(svg("path", { d: `M${xd} ${base}V${base - 56 * k}`, class: `ag-divider${fresh(4) ? " ag-fade" : ""}` }),
          label(xd + 14, base - 52 * k + 6, `${past}% of ${name} targets sit past two hops`, `ag-share${fresh(4) ? " ag-fade" : ""}`, "start"));
      }
      return g;
    };
    let shown = -1;
    const paint = (step, instant) => {
      const before = instant ? step : shown;
      const tau = [0, 0, 1, 1, 2];
      const tauFresh = i => tau[i] === step && before < step;
      const tauShown = i => tau[i] <= step;
      const groups = [strip(corpora[0], tauShown, tauFresh)];
      if (step >= 3) groups.push(strip(corpora[1], () => true, () => before < 3));
      chart.replaceChildren(...groups);
      chart.setAttribute("aria-label", [
        "TauBench: column width is targets per gold depth, height is semantic source-recall gain.",
        "1 hop +0.6 points (146 targets), 2 hops +0.3 (56).",
        ...(step >= 1 ? ["3 hops +20.5 (269), 4 hops +28.0 (106)."] : []),
        ...(step >= 2 ? ["5 or more hops +43.5 (2,381 targets); 93% of targets sit past two hops."] : []),
        ...(step >= 3 ? ["ConFETTI: +0.0 (61), +9.4 (64), +20.0 (195), +33.3 (52), +41.4 (114); 74% past two hops."] : []),
      ].join(" "));
      status.textContent = prompts[step];
      shown = step;
    };
    const el = frame(h, "Evidence atlas / redrawn from paper figure 11", "Past two hops: most targets, most gain",
      "Width counts targets at each gold depth; height is the source-recall gain from recursion.",
      chart, status,
      h("p", { class: "ag-note" }, "Reported in Fig. 11 (semantic scorer, recursive minus flat); n = targets per bucket. Fig. 11 plots 2,958 TauBench targets; Table 2 lists 3,099. ",
        "Buckets differ in content, so depth is not shown to cause the gain. ",
        h("a", { href: "https://arxiv.org/pdf/2607.22610v2#page=21", target: "_blank", rel: "noopener noreferrer" }, "Show evidence: v2 PDF, Fig. 11"),
        " · Tang, Barke & Agarwal · ",
        h("a", { href: "https://creativecommons.org/licenses/by/4.0/", target: "_blank", rel: "noopener noreferrer" }, "CC BY 4.0")));
    return { group: "atlas-results", el,
      notes: "What: Redraw Figure 11 so width shows where targets sit and height shows the source-recall gain.\nWhy: An average gain hides that the deep buckets hold most targets and most of the lift.\nWhen: Let the audience guess the height of the wide bucket before it rises.",
      ...stepper(3, { el,
        describe: [
          "Three and four hops gain 20.5 and 28.0 points of source recall on TauBench.",
          "Five or more hops gain 43.5 points across 2,381 targets; 93 percent of TauBench targets sit past two hops.",
          "ConFETTI gains 0.0, 9.4, 20.0, 33.3 and 41.4 points by depth; 74 percent of its targets sit past two hops, and its deepest buckets still gain most.",
        ],
        onStep(i, n, { instant }) { paint(i, instant); } }),
    };
  },
});
