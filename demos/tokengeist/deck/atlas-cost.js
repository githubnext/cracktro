(() => {
  const svg = (tag, attrs, text) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (text) node.textContent = text;
    return node;
  };

  function depthChart() {
    const chart = svg("svg", { class: "cost-chart", viewBox: "0 0 1000 425", role: "img", "data-cr-chart": "",
      "aria-label": "Approximate Edge F1 from Figure 5 for average attention with Qwen. ConFETTI levels off near four hops; TauBench gains through eight hops. Neither shows further gain at twelve." });
    const x = hops => 100 + (hops - 1) * 67;
    const y = f1 => 331 - (f1 - .2) * 420;
    const label = (x, y, value, className = "cost-scale", anchor = "start") =>
      svg("text", { x, y, class: className, "text-anchor": anchor }, value);
    const depths = [1, 2, 4, 8, 12];
    chart.append(label(100, 28, "Edge F1", "cost-label"),
      ...[.2, .4, .6, .8].flatMap(f1 => [
        svg("line", { x1: x(1), x2: x(12), y1: y(f1), y2: y(f1), class: "cost-gridline" }),
        label(81, y(f1) + 8, f1.toFixed(1), "cost-scale", "end"),
      ]),
      ...depths.map(hops => label(x(hops), 371, String(hops), "cost-scale", "middle")),
      label(469, 412, "Maximum trace depth (hops)", "cost-scale", "middle"));

    for (const [name, points, stop, kind] of [
      ["ConFETTI", [.44, .63, .74, .74, .74], 4, "early"],
      ["TauBench", [.23, .38, .51, .55, .55], 8, "late"],
    ]) {
      const stopIndex = depths.indexOf(stop);
      const coords = points.map((f1, i) => `${x(depths[i])} ${y(f1)}`);
      const plateau = y(points[stopIndex]);
      const series = svg("g", { class: `cost-${kind}` });
      series.append(
        svg("path", { d: `M${x(stop)} ${plateau}V331`, class: "cost-budget", pathLength: 1, "data-cr-chart-mark": "" }),
        svg("path", { d: `M${coords.slice(stopIndex).join("L")}`, class: "cost-tail" }),
        svg("path", { d: `M${coords.slice(0, stopIndex + 1).join("L")}`, class: "cost-rise", pathLength: 1, "data-cr-chart-mark": "" }),
        svg("circle", { cx: x(stop), cy: plateau, r: 10, class: "cost-stop" }),
        label(x(stop) + 18, plateau - 18, `~${stop} hops`, "cost-stop-label"),
        label(x(12) + 15, plateau + 8, name, "cost-label"));
      chart.append(series);
    }
    return chart;
  }

  const beats = [
    { topic: "Depth", title: "Same scorer. Two stopping points.",
      detail: "ConFETTI flattens near four hops. TauBench still gains between four and eight.",
      figures: [[5, 17]] },
    { topic: "Cutoff + branching", title: "A plateau depends on the scorer.",
      detail: "Near the 0.85 cutoff, average attention is flat while AttnTrace falls. From two to three branches, AttnTrace still gains; average attention is flat.",
      figures: [[6, 17], [7, 17]] },
    { topic: "Segmentation", title: "Changing the unit can move the result.",
      detail: "On the Llama TauBench slice, words improve AttnTrace source recall but barely change average attention.",
      figures: [[9, 20]] },
    { topic: "Your trace budget", title: "Choose the shallowest useful trace.",
      detail: "Four and eight are examples, not defaults. Retest on held-out traces when the scorer or corpus changes." },
  ];

  window.CracktroDeck.slide({
    id: "atlas-cost", scope: true,
    css: `
      .cost-layout { display:grid; grid-template-columns:minmax(0, 2.1fr) minmax(0, 1fr); gap:42px;
        align-items:center; margin:40px 0 22px; }
      .cost-chart { display:block; width:100%; color:#102d48; }
      .cost-chart text { fill:#102d48; font:650 24px system-ui,sans-serif; }
      .cost-chart .cost-scale { fill:#435b70; }
      .cost-chart .cost-label,.cost-chart .cost-stop-label { font-weight:800; }
      .cost-gridline { stroke:#8297a9; opacity:.4; }
      .cost-early { color:#155276; }
      .cost-late { color:#9d4418; }
      .cost-chart .cost-stop-label { fill:currentColor; }
      .cost-rise,.cost-tail { stroke:currentColor; fill:none; stroke-linecap:round; }
      .cost-rise { stroke-width:7; stroke-dasharray:1; animation:cost-trace 680ms ease-out both; }
      .cost-tail { stroke-width:4; stroke-dasharray:7 10; opacity:.68; }
      .cost-budget { display:none; stroke:currentColor; stroke-width:3; stroke-dasharray:1; opacity:.65; }
      .cost-chart.cost-decided .cost-budget { display:block; animation:cost-trace 480ms ease-out both; }
      .cost-stop { fill:currentColor; }
      .cost-copy { border-left:2px solid #8297a9; padding:18px 0 18px 30px; }
      .cost-readout { animation:cost-read-in 260ms ease-out both; }
      .cost-copy h3 { color:#102d48; margin:12px 0 14px; font:700 43px/1.05 Georgia,serif; }
      .cost-topic { color:#9d4418; font:750 21px/1.2 system-ui,sans-serif; text-transform:uppercase; letter-spacing:.13em; }
      .cost-copy p { margin:0 0 16px; font-size:30px; line-height:1.27; }
      .cost-copy a,.cost-credit a { color:#155276; text-underline-offset:.18em; }
      .cost-figures { display:flex; flex-wrap:wrap; gap:9px 18px; }
      .cost-copy a,.cost-credit { font-size:22px; }
      .cost-credit { color:#435b70; }
      @keyframes cost-trace { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
      @keyframes cost-read-in { from { opacity:.45; transform:translateY(6px); } }
      .still .cost-rise,.motion-off .cost-rise,.still .cost-readout,.motion-off .cost-readout { animation:none; }
      .still .cost-chart.cost-decided .cost-budget,.motion-off .cost-chart.cost-decided .cost-budget { animation:none; }
      @media (prefers-reduced-motion:reduce) { .cost-rise,.cost-readout,.cost-chart.cost-decided .cost-budget { animation:none; } }
    `,
    build({ h, frame, stepper }) {
      const copy = h("aside", { class: "cost-copy", role: "status" });
      const chart = depthChart();
      const layout = h("div", { class: "cost-layout" }, chart, copy);
      const el = frame(h, "Evidence atlas / trace budget", "Trace deeper only while the evidence improves",
        "Qwen / average attention · Edge F1 on ConFETTI and TauBench",
        layout, h("p", { class: "cost-credit" }, "Approximate readings, not tabulated values · ",
          h("a", { href: "https://arxiv.org/pdf/2607.22610v2#page=17", target: "_blank", rel: "noopener noreferrer" },
            "Tang, Barke & Agarwal · Fig. 5")));
      return { group: "atlas-results", el,
        notes: "What: Compare where Edge F1 stops improving in the two depth sweeps.\nWhy: Extra hops and finer segments cost work; the added evidence depends on the scorer and source.\nWhen: Retune against held-out evidence when the scorer or corpus changes.",
        ...stepper(beats.length - 1, { el,
          describe: beats.slice(1).map(({ title, detail }) => `${title} ${detail}`),
          onStep(i) {
            const { topic, title, detail, figures = [] } = beats[i];
            chart.classList.toggle("cost-decided", i === beats.length - 1);
            copy.replaceChildren(h("div", { class: "cost-readout" },
              h("div", { class: "cost-topic" }, topic), h("h3", {}, title), h("p", {}, detail),
              h("div", { class: "cost-figures" }, ...figures.map(([figure, page]) =>
                h("a", { href: `./figures/figure-${figure}.png`, target: "_blank", rel: "noopener noreferrer" },
                  `Fig. ${figure} (p. ${page})`)))));
          },
        }),
      };
    },
  });
})();
