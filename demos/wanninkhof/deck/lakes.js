window.CracktroDeck.slide({
  id: "lakes",
  scope: true,
  css: `
    svg .lake-mast { fill: none; stroke: var(--mist); stroke-width: 3; }
  `,
  build({ hbib, h, art, slide, label, text, line, dot, rect, reveal, plot, plotMark, graph, trace }) {
    const { x, y, axes } = graph({
      left: 80, top: 94, width: 1030, height: 342, xmax: 8, ymax: 10,
      xticks: [0, 2, 4, 6, 8], yticks: [0, 2, 4, 6, 8, 10],
    });
    const lakes = [
      [2.8, 2.2, "ELA 302N", -16, 25], [3.3, 3.6, "Mono", 17, 15],
      [3.3, 4, "Crowley", 17, -8], [3, 5.6, "Pyramid", 17, -13],
      [4.3, 3.7, "Rockland", 17, 8], [7, 8.6, "Siblyback", -15, -16],
    ];
    const descriptions = [
      "Figure 3, six approximate one-to-three-month lake tracer averages, with gas transfer normalized to Schmidt number 600. Four lakes near 3 meters per second span about 2 to 6 centimeters per hour.",
      "Schematic of the separate six-week comparison at Pyramid Lake. Five instruments stand on land and one on a raft. Ribbons start at the selected instruments and share a scale: 3.6 meters per second on shore and 1.9 on the raft. This comparison did not establish why the tracer points spread.",
    ];
    const perMs = 117;
    const mast = (cx, base, height, cls = "lake-mast") => {
      const top = base - height;
      return line(`M${cx} ${base}V${top - 14}m-13 9h26m-26 0l-7 -6m33 6l7 -6`, cls);
    };
    const sites = [
      { key: "shore", name: "Shore station", wind: 3.6, cx: 237, base: 337, color: "lime" },
      { key: "raft", name: "Raft", wind: 1.9, cx: 1002, base: 378, color: "foam" },
    ];
    const title = h("span", {}, "Similar winds, different lake transfer.");
    const lead = h("span", {}, "Near 3 m/s, tracer averages span about 2 to 6 cm/h.");
    const visual = art(descriptions[0], [
      plot("lake-averages", [
        reveal(0, [
          label(80, 31, "FIG. 3 · SIX APPROXIMATE 1–3 MONTH SF₆ TRACER AVERAGES", "mist"),
          label(80, 72, "TRANSFER k₆₀₀ / cm/h", "mist"),
          rect(x(2.6), y(10), x(3.5) - x(2.6), y(0) - y(10), "shelf"),
          ...axes,
          ...lakes.flatMap(([u, k, name, dx, dy], i) => {
            const color = i < 4 ? "lime" : "mist";
            return [
              dot(x(u), y(k), 7, color),
              text(x(u) + dx, y(k) + dy, name, `axis-label ${color}`, dx < 0 ? "end" : "start"),
            ];
          }),
          label(x(8), 506, "WIND AT 10 m / m/s", "mist", "end"),
          label(1197, y(5.6) - 25, "NEAR 3 m/s", "lime"),
          trace(`M1177 ${y(5.6)}h-17V${y(2.2)}h17`),
          text(1197, y(5.6) + 32, "≈2–6", "value lime"),
          text(1197, y(5.6) + 65, "cm/h", "lime"),
          text(1197, y(2.2), "across 4 lakes", "mist"),
        ], 0),
      ]),
      plot("pyramid-wind", [
        reveal(1, [
          label(80, 31, "PYRAMID LAKE · SEPARATE SIX-WEEK MEAN WINDS · P. 7375", "mist"),
          label(1360, 31, "SCHEMATIC", "mist", "end"),
          line("M80 337H473L650 422H80Z", "shelf"),
          line("M569 383H1360V422H650Z", "deep"),
          line("M569 383H1360"),
          line("M80 337H473L569 383"),
          ...[118, 167, 368, 433].map(cx => mast(cx, 337, 57)),
          rect(949, 378, 106, 8, "foam", 3),
          ...sites.flatMap(({ key, name, wind, cx, base, color }) => [
            text(cx, 113, name, color),
            text(cx, 172, `${wind} m/s`, `value ${color}`),
            mast(cx, base, base - 224, color === "lime" ? "wind" : "steady"),
            rect(cx, 211, wind * perMs, 26, `${color} grow`, 2, { ...plotMark, "data-wind-site": key }),
          ]),
          label(96, 402, "5 SHORE INSTRUMENTS", "mist"),
          label(1002, 413, "1 RAFT INSTRUMENT", "mist", "middle"),
          line(`M${1360 - perMs} 280v-7h${perMs}v7`, "lake-mast"),
          label(1360, 307, "1 m/s", "mist", "end"),
          line("M80 453H1360"),
          text(80, 493, "This comparison did not explain the tracer spread.", "mist"),
          label(1360, 528, "ONLY THE REPORTED ENDPOINTS ARE SHOWN", "mist", "end"),
        ]),
      ]),
    ]);
    return { ...slide({
      tag: "06 / Check the instrument", title, lead, visual, focus: [0, 0, .78, 1],
      source: [hbib("wanninkhof-1992", "WANNINKHOF (1992)"), ", P. 7375 · FIG. 3 AND SEPARATE MEASUREMENT-SITE COMPARISON"],
      steps: [descriptions[1]],
      onStep(n) {
        title.textContent = n ? "The shore wind was nearly twice the raft’s." : "Similar winds, different lake transfer.";
        lead.textContent = n ? "Check where wind was measured before using it as model input." : "Near 3 m/s, tracer averages span about 2 to 6 cm/h.";
        visual.setAttribute("aria-label", descriptions[n]);
      },
    }), group: "Field checks",
    notes: "What: Four approximate Figure 3 tracer averages near 3 m/s span about 2 to 6 cm/h.\nWhy: The separate six-week Pyramid Lake comparison found 3.6 m/s at the shore station and 1.9 m/s at the raft; it did not explain the tracer spread.\nWhen: Check the wind measurement site before choosing a wind input." };
  },
});
