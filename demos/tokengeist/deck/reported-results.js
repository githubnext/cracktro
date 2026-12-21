window.CracktroDeck.slide({
  id: "reported-results", scope: true,
  css: `
    .result-body { margin:18px 0 10px; }
    .result-map { width:100%; height:285px; display:block; }
    .result-map .result-wire { fill:none; stroke:#155276; stroke-width:12; stroke-linecap:round; }
    .result-map .result-unknown { fill:none; stroke:#7b8fa1; stroke-width:7; stroke-dasharray:22 14; }
    .result-map .result-root { fill:#fff0dc; stroke:#9d4418; stroke-width:6; }
    .result-map .result-ink { stroke-dasharray:1; animation:result-ink 640ms ease-out both; }
    @keyframes result-ink { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    .motion-off .result-map .result-ink { animation:none; }
    @media (prefers-reduced-motion:reduce) { .result-map .result-ink { animation:none; } }
    .result-map text { fill:#102d48; font:700 25px system-ui,sans-serif; }
    .result-map .result-amount { fill:#9d4418; font:700 74px Georgia,serif; }
    .result-schematic { color:#435b70; font-size:20px; }
    .result-chart { display:grid; grid-template-columns:1fr 1fr; gap:36px; margin-top:17px; }
    .result-chart .tg-comparison { min-height:118px; grid-template-columns:138px 1fr; gap:16px; }
    .result-chart .tg-metric { font-size:24px; }
    .result-chart .tg-axis { grid-column:1 / -1; margin:0; text-align:center; font-size:20px; }
    .result-chart .tg-track { height:4px; background:#8296a7; }
    .result-chart .tg-dot { top:-10px; }
    .result-chart .tg-mark { top:-4px; }
    .result-chart .tg-dot-label { text-align:center; top:-70px; }
    .result-chart .tg-dot-label small { display:block; font-size:18px; font-weight:500; color:#435b70; }
    .result-body .tg-status { min-height:0; }
    .result-scope { display:grid; grid-template-columns:1fr 1fr; gap:35px; margin-top:12px;
      border-top:2px solid #9db0bf; padding-top:16px; font-size:23px; color:#435b70; }
    .result-scope b { display:block; color:#102d48; }
    .result-scope a { color:#155276; }
  `,
  build: ({ h, frame, stepper }) => {
    const plot = h("div", { class: "result-chart", "data-cr-chart": "", "aria-label": "Flat and recursive percentages on a shared scale" });
    const schematic = h("div", {});
    const status = h("p", { class: "tg-status", role: "status" });
    const metrics = [
      { title: "Source recall", flat: 16.0, rec: 88.5 },
      { title: "Edge F1", flat: 20.6, rec: 55.0 },
    ];
    const svg = (tag, attrs, text) => {
      const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
      if (text) node.textContent = text;
      return node;
    };
    const drawMap = revealed => {
      const el = svg("svg", { class: "result-map", viewBox: "0 0 1668 285", role: "img",
        "aria-label": revealed ? "Illustrative graph: reaching a source does not establish every edge. Reported gains: 72.5 points in source recall and 34.4 points in edge F1." :
          "Illustrative graph: the nearest match lies between the answer and original source." });
      el.append(
        svg("path", { class: "result-wire", d: "M1560 135H1270" }),
        svg("path", { class: revealed ? "result-wire result-ink" : "result-unknown", d: "M1270 135H1040L870 72H538", ...(revealed ? { pathLength: 1 } : {}) }),
        svg("path", { class: "result-unknown", d: "M1270 135L1080 222H916M860 222H538" }),
        svg("circle", { cx: 1560, cy: 135, r: 46, fill: "#155276" }),
        svg("circle", { cx: 1270, cy: 135, r: 19, fill: "#155276" }),
        svg("circle", { cx: 538, cy: 72, r: 42, class: revealed ? "result-root" : "result-unknown" }),
        svg("circle", { cx: 538, cy: 222, r: 33, class: "result-unknown" }),
        svg("text", { x: 1560, y: 219, "text-anchor": "middle" }, "Answer"),
        svg("text", { x: 1270, y: 99, "text-anchor": "middle" }, "Near match"));
      if (revealed) {
        el.append(svg("text", { x: 0, y: 88, class: "result-amount" }, "+72.5 pp"),
          svg("text", { x: 4, y: 124 }, "Source recall"),
          svg("text", { x: 0, y: 237, class: "result-amount" }, "+34.4 pp"),
          svg("text", { x: 4, y: 273 }, "Edge F1"));
      } else {
        el.append(svg("text", { x: 4, y: 80 }, "Where did the fact enter?"),
          svg("text", { x: 4, y: 231 }, "Which links connect the turns?"));
      }
      schematic.replaceChildren(el, h("p", { class: "result-schematic" },
        "Branching trace is conceptual; percentage-point changes are paper-reported (Table 2)."));
    };
    const marker = (value, rec) => [
      h("span", { class: rec ? "tg-dot rec" : "tg-dot", style: `left:${value}%`, "aria-hidden": "true" }),
      h("span", { class: "tg-dot-label", style: `left:${value}%` },
        h("span", {}, `${value.toFixed(1)}%`), h("small", {}, rec ? "Recursive" : "Flat")),
    ];
    const paint = (i) => plot.replaceChildren(...metrics.map(({ title, flat, rec }) =>
      h("div", { class: "tg-comparison" }, h("span", { class: "tg-metric" }, title),
        h("div", { class: "tg-track" },
          ...(i ? [h("span", { class: "tg-mark", "data-cr-chart-mark": "", style: `left:${flat}%;width:${rec - flat}%`, "aria-hidden": "true" })] : []),
          ...marker(flat, false), ...(i ? marker(rec, true) : [])))),
      h("p", { class: "tg-axis" }, "Both tracks run from 0% to 100%."));
    const el = frame(h, "03 / reported by the authors", "Roots recovered, links still missing",
      "Two metrics, one matched-scorer comparison: reaching sources and recovering links.",
      h("div", { class: "result-body" }, schematic, plot, status),
      h("div", { class: "result-scope" },
        h("p", {}, h("b", {}, "Same reader and scorer in both traces"), "Qwen2.5-7B-Instruct with average attention. A different model generated the transcript."),
        h("p", {}, h("b", {}, "One evaluation comparison"), "TauBench, 3,099 targets as printed · Mean of three runs · ",
          h("a", { href: "https://arxiv.org/pdf/2607.22610v2#page=7", target: "_blank", rel: "noopener noreferrer" }, "v2, Table 2"))));
    return { group: "story", el,
      notes: "What: Show a fixed slice of Table 2, not a rerun or a model-wide range.\nWhy: Identifying source nodes differs from recovering all directed edges.\nWhen: Ask which metric will improve more before building the recursive bars.",
      ...stepper(1, { el, describe: ["With recursion, source recall is 88.5 percent and edge F1 is 55 percent."],
        onStep(i) { drawMap(i > 0); paint(i); status.textContent = i ? "" :
          "Predict: will the gain be larger for finding sources or for wiring the graph?"; } }),
    };
  },
});
