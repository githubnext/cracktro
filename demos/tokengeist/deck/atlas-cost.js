(() => {
  const svg = (tag, attrs, text) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (text) node.textContent = text;
    return node;
  };
  const depths = [1, 2, 4, 8, 12, 16];
  const series = [
    { name: "ConFETTI", values: [.44, .63, .74, .735, .735], gates: [2, 3, 2] },
    { name: "TauBench", values: [.23, .38, .51, .55, .55, .55], gates: [2, 3, 3] },
  ];
  const beats = [
    { heading: "Is four enough?", detail: "ConFETTI is already near its best. Compare TauBench’s next sample.",
      tags: ["Near its best", "Check next sample"] },
    { heading: "Keep going on TauBench", detail: "At eight hops, TauBench gains about 0.04 Edge F1. ConFETTI does not improve.",
      tags: ["No gain at 8", "Gain at 8"] },
    { heading: "Use the shallowest useful depth", detail: "Later samples show no discernible gain. Retune on held-out traces when conditions change.",
      tags: ["Stop near 4 hops", "Stop near 8 hops"] },
  ];

  function staircase() {
    const chart = svg("svg", { class: "cost-chart", viewBox: "0 0 1640 455", role: "img", "data-cr-chart": "" });
    const description = svg("desc", {});
    const label = (x, y, value, className = "", anchor = "start") =>
      svg("text", { x, y, class: className, "text-anchor": anchor }, value);
    chart.append(description);
    const gates = series.map(({ name, values }, row) => {
      const origin = row * 850;
      const x = i => origin + 135 + i * 113;
      const y = f1 => 397 - f1 * 360;
      chart.append(label(origin + 83, 30, name, "cost-corpus"),
        label(origin + 83, 74, "Edge F1", "cost-scale"));
      for (const f1 of [0, .2, .4, .6, .8]) {
        chart.append(svg("line", { x1: origin + 83, x2: origin + 752, y1: y(f1), y2: y(f1), class: "cost-gridline" }),
          label(origin + 69, y(f1) + 8, f1.toFixed(1), "cost-scale", "end"));
      }
      depths.forEach((depth, i) => {
        chart.append(label(x(i), 431, String(depth), "cost-scale", "middle"));
        if (i >= values.length) {
          chart.append(label(x(i), 378, "Not tested", "cost-scale", "middle"));
          return;
        }
        const f1 = values[i];
        const sample = svg("g", {});
        sample.append(svg("title", {}, `${name}, ${depth} hops: about ${f1} Edge F1`),
          svg("rect", { x: x(i) - 36, y: y(f1), width: 72, height: y(0) - y(f1), rx: 3, class: "cost-tread" }),
          svg("line", { x1: x(i) - 36, x2: x(i) + 36, y1: y(f1), y2: y(f1), class: "cost-edge" }));
        chart.append(sample);
      });
      // The gate is an editorial overlay, not a measurement or interval estimate.
      const gate = svg("g", { class: "cost-gate", "data-cr-chart-mark": "", "aria-hidden": "true" });
      const tag = label(0, 2, "", "cost-tag", "middle");
      gate.append(svg("path", { d: "M-46 24V12H46V24" }), tag);
      chart.append(gate);
      return (i, text) => {
        gate.style.transform = `translate(${x(i)}px, ${y(values[i]) - 35}px)`;
        tag.textContent = text;
      };
    });
    return { chart, paint(i) {
      const { heading, detail, tags } = beats[i];
      chart.setAttribute("aria-label", heading);
      description.textContent = `${detail} Approximate Figure 5 Edge F1 readings at sampled hop limits. ` +
        series.map(({ name, values }) => `${name}: ${values.map((v, j) => `${depths[j]} hops, about ${v}`).join("; ")}.`).join(" ");
      gates.forEach((move, row) => move(series[row].gates[i], tags[row]));
      chart.classList.toggle("cost-stop", i === beats.length - 1);
    } };
  }

  window.CracktroDeck.slide({
    id: "atlas-cost", scope: true,
    css: `
      .cost-chart { display:block; width:100%; margin:24px 0 0; }
      .cost-chart text { fill:#102d48; font:650 24px system-ui,sans-serif; }
      .cost-chart .cost-corpus { font-size:32px; font-weight:800; }
      .cost-chart .cost-scale { fill:#435b70; font-size:22px; }
      .cost-gridline { stroke:#8297a9; opacity:.4; }
      .cost-tread { fill:#155276; opacity:.22; }
      .cost-edge { stroke:#155276; stroke-width:7; }
      .cost-gate { color:#9d4418; --cr-tween:transform 440ms ease-in-out; }
      .cost-gate path { fill:none; stroke:currentColor; stroke-width:4; }
      .cost-chart .cost-tag { fill:currentColor; font-weight:800; }
      .cost-stop .cost-gate path { stroke-width:7; }
      .cost-meta { display:flex; align-items:baseline; justify-content:space-between; gap:24px;
        color:#435b70; font-size:23px; }
      .cost-meta a { color:#155276; text-underline-offset:.18em; }
      .cost-readout { margin:12px 0 0; padding:12px 0 0; border-top:2px solid #8297a9;
        color:#102d48; font-size:29px; }
      .cost-readout span { display:block; font-size:24px; }
      .still .cost-gate,.cost-still .cost-gate,.motion-off .cost-gate { --cr-tween:none; }
      @media (prefers-reduced-motion:reduce) { .cost-gate { --cr-tween:none; } }
    `,
    build({ h, frame, stepper, preview }) {
      const { chart, paint } = staircase();
      const readout = h("div", { class: "cost-readout", role: "status" });
      const el = frame(h, "Evidence atlas / trace budget", "Stop at the last useful hop",
        "Qwen / average attention · Edge F1 measures trace edges, not answer correctness.",
        preview(chart, "visual"), h("div", { class: "cost-meta" },
          h("span", {}, "Sampled maximum trace depths (hops)"),
          h("span", {}, h("a", { href: "./figures/figure-5.png", target: "_blank", rel: "noopener noreferrer" },
            "Fig. 5 (p. 17)"), " · Approximate readings; gates are guidance")),
        readout);
      return { group: "atlas-results", el,
        notes: "What: Compare the Edge F1 steps, then move the TauBench gate one tested depth farther.\nWhy: A deeper trace can recover more annotated edges without making an answer more correct.\nWhen: Retune the depth on held-out traces when the scorer, corpus, cutoff, branching or segmentation changes.",
        ...stepper(beats.length - 1, { el, stillClass: "cost-still",
          describe: beats.slice(1).map(({ heading, detail }) => `${heading}. ${detail}`),
          onStep(i) {
            paint(i);
            readout.replaceChildren(h("strong", {}, beats[i].heading), h("span", {}, beats[i].detail));
          },
        }),
      };
    },
  });
})();
