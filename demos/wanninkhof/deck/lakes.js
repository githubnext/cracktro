window.CracktroDeck.slide({
  id: "lakes",
  scope: true,
  build({ h, art, slide, label, text, line, dot, rect, reveal, plot, plotMark, graph }) {
    const { x, y, axes } = graph({
      left: 80, top: 70, width: 960, height: 370, xmax: 8, ymax: 10,
      xticks: [0, 2, 4, 6, 8], yticks: [0, 2, 4, 6, 8, 10],
    });
    const inset = graph({
      left: 66, top: 155, width: 394, height: 205, xmax: 8, ymax: 10,
      xticks: [0, 2, 4, 6, 8], yticks: [0, 5, 10],
    });
    const lakes = [
      [2.8, 2.2, "302N", -14, 30, "foam"], [3.3, 3.6, "Mono", 18, 8, "lime"],
      [3.3, 4, "Crowley", 18, -10, "lime"], [3, 5.6, "Pyramid", 18, -12, "lime"],
      [4.3, 3.7, "Rockland", 18, 8, "foam"], [7, 8.6, "Siblyback", -12, -18, "foam"],
    ];
    const zero = 560;
    const perMs = 200;
    const sites = [
      { key: "A", name: "Shore station", wind: 3.6, row: 285, cx: 707, base: 219, color: "pink", stroke: "caution" },
      { key: "B", name: "Raft", wind: 1.9, row: 380, cx: 1152, base: 231, color: "foam", stroke: "steady" },
    ];
    const mast = (cx, base, height, cls) => line(`M${cx} ${base}v-${height}m-12 0h24`, cls);
    const band = ({ x, y }) => rect(x(2.6), y(10), x(3.5) - x(2.6), y(0) - y(10), "shelf", 8);
    const title = h("span", {}, "Similar winds, different lake transfer.");
    const lead = h("span", {}, "Near 3 m/s, tracer averages span about 2 to 6 cm/h.");
    const visual = art("First build: six approximate Figure 3 lake tracer averages, normalized to Schmidt number 600, plotted against wind. A band near 3 meters per second highlights four lakes with transfer velocities of about 2 to 6 centimeters per hour. Second build: the scatter becomes a compact context plot, with both axes still labeled. In a separate schematic of Pyramid Lake, A marks one of five shore instruments, and B marks the raft. Matching labels identify their reported six-week mean winds on two bars from a shared zero: 3.6 meters per second at the shore station and 1.9 at the raft. These readings do not explain the Figure 3 scatter.", [
      plot("lake-averages", [
        reveal(0, [
          label(80, 40, "FIG. 3 APPROX.  /  1–3 MONTH LAKE TRACER AVERAGES  /  k₆₀₀ cm/h", "mist"),
          band({ x, y }),
          ...axes,
          ...lakes.flatMap(([u, k, name, dx, dy, cls]) => [
            dot(x(u), y(k), 10, cls), text(x(u) + dx, y(k) + dy, name, `axis-label ${cls}`, dx < 0 ? "end" : "start"),
          ]),
          label(x(8), y(0) + 62, "WIND AT 10 m  /  m/s", "mist", "end"),
          label(80, y(0) + 62, "LIME: LARGE LAKES  /  TEAL: SMALL", "mist"),
          label(1100, 120, "NEAR 3 m/s", "lime"),
          text(1100, 178, "4 lakes,", "value"),
          text(1100, 236, "k₆₀₀ ≈2–6", "value"),
          text(1100, 278, "cm/h", "mist"),
          text(1100, 360, "Similar wind,", "mist"),
          text(1100, 396, "different transfer.", "mist"),
        ], 0),
        reveal(1, [
          rect(10, 10, 488, 520, "deep", 12),
          label(32, 54, "CONTEXT / FIG. 3 (APPROX.)", "mist"),
          text(32, 92, "Lake tracer averages", "mist"),
          label(32, 132, "TRANSFER k₆₀₀ / cm/h", "mist"),
          band(inset),
          ...inset.axes,
          ...lakes.map(([u, k]) => dot(inset.x(u), inset.y(k), 4, "mist")),
          label(460, 420, "WIND AT 10 m / m/s", "mist", "end"),
          text(32, 480, "Near 3 m/s: ≈2–6 cm/h", "mist"),
        ]),
      ]),
      plot("pyramid-wind", [
        reveal(1, [
          label(550, 44, "PYRAMID LAKE / SEPARATE COMPARISON / SCHEMATIC", "mist"),
          rect(550, 238, 855, 18, "deep"),
          line("M550 219H843L908 256H550Z", "shelf"),
          line("M876 238H1405"),
          ...[582, 630, 783, 830].map((cx, i) => mast(cx, 219, 35 + (i % 2) * 11, "rule")),
          rect(1109, 231, 86, 7, "foam", 3),
          ...sites.flatMap(({ key, name, cx, base, color, stroke }) => [
            text(cx, 105, `${key} / ${name}`, color, "middle"),
            line(`M${cx} 118V${base - 69}`, stroke),
            mast(cx, base, 69, stroke),
          ]),
          label(566, 247, "5 SHORE INSTRUMENTS", "mist"),
          line(`M${zero} 296V455H${zero + 4 * perMs}`),
          ...[0, 1, 2, 3, 4].flatMap(u => [
            line(`M${zero + u * perMs} 455v8`),
            text(zero + u * perMs, 489, String(u), "axis-label mist", "middle"),
          ]),
          ...sites.flatMap(({ key, name, wind, row, color }) => [
            label(zero, row, `${key} / ${name.toUpperCase()}`, color),
            rect(zero, row + 11, wind * perMs, 42, `${color} grow`, 4, plotMark),
            text(zero + wind * perMs + 15, row + 42, `${wind} m/s`, color),
          ]),
          label(550, 525, "ENDPOINTS ONLY · NOT FIG. 3", "mist"),
          label(1360, 525, "SIX-WEEK MEAN WIND / m/s", "mist", "end"),
        ]),
      ]),
    ]);
    return { ...slide({
      tag: "06 / Check the instrument", title,
      lead, visual,
      source: "FIGS. 3–4 AND MEASUREMENT-SITE COMPARISON, P. 7375 · SF₆ LAKE TRACER STUDIES",
      steps: ["Figure 3 stays at left for context. In a separate Pyramid Lake comparison, shore station A averaged 3.6 m/s and raft B averaged 1.9 m/s over the same six weeks. The bars share a zero."],
      onStep(n) {
        title.textContent = n ? "The shore wind was nearly twice the raft’s." : "Similar winds, different lake transfer.";
        lead.textContent = n ? "Check where a wind reading was taken before using it as model input." : "Near 3 m/s, tracer averages span about 2 to 6 cm/h.";
      },
    }), group: "Field checks" };
  },
});
