window.CracktroDeck.slide({
  id: "lakes",
  scope: true,
  css: `
    .lake-scatter { transform-box: view-box; transform-origin: 0 0; transition: transform .7s cubic-bezier(.2,.65,.25,1), opacity .7s ease; }
    .gust[data-step="1"] .lake-scatter { transform: translate(30px, 140px) scale(.5); opacity: .5; }
    .lake-scatter text { transition: opacity .5s ease; }
    .gust[data-step="1"] .lake-scatter text { opacity: 0; }
    .lake-other { opacity: .7; transition: opacity .5s ease; }
    .gust[data-step="1"] .lake-other { opacity: 1; }
    .gust.cr-still :is(.lake-scatter, .lake-other, .lake-scatter text) { transition: none; }
    @media (prefers-reduced-motion: reduce) { :is(.lake-scatter, .lake-other, .lake-scatter text) { transition: none; } }
  `,
  build({ h, s, art, slide, label, text, line, dot, rect, reveal, plot, plotMark, graph }) {
    const s_g = (cls, children) => s("g", cls ? { class: cls } : {}, children);
    const { x, y, axes } = graph({
      left: 80, top: 70, width: 960, height: 370, xmax: 8, ymax: 10,
      xticks: [0, 2, 4, 6, 8], yticks: [0, 2, 4, 6, 8, 10],
    });
    const lakes = [
      [2.8, 2.2, "302N", -14, 30, "foam"], [3.3, 3.6, "Mono", 18, 8, "lime"],
      [3.3, 4, "Crowley", 18, -10, "lime"], [3, 5.6, "Pyramid", 18, -12, "lime"],
      [4.3, 3.7, "Rockland", 18, 8, "foam"], [7, 8.6, "Siblyback", -12, -18, "foam"],
    ];
    const near = ([u]) => u >= 2.6 && u <= 3.5;
    const zero = 640;
    const perMs = 176;
    const winds = [["LAND STATION · SHORE", 3.6, 290, "pink"], ["RAFT · ON THE LAKE", 1.9, 380, "foam"]];
    const mast = (cx, base, height, cls) => line(`M${cx} ${base}v-${height}m-12 0h24`, cls);
    const title = h("span", {}, "Similar winds, different lake transfer.");
    const visual = art("First build: six approximate Figure 3 lake tracer averages, normalized to Schmidt number 600, plotted against wind. A band at about 3 meters per second highlights four lakes whose transfer velocities spread from about 2 to about 6 centimeters per hour. Second build: the scatter shrinks and dims, and a separate schematic of Pyramid Lake shows five shore instruments and one raft. Two horizontal bars from one shared zero compare their reported six-week mean winds: 3.6 meters per second at a land station and 1.9 at the raft.", [
      plot("lake-averages", [
        s_g("lake-scatter", [
          label(80, 40, "FIG. 3 APPROX.  /  1–3 MONTH LAKE TRACER AVERAGES  /  k₆₀₀ cm/h", "mist"),
          ...axes,
          reveal(0, [rect(x(2.6), y(10), x(3.5) - x(2.6), y(0) - y(10), "shelf", 8)], 0),
          ...lakes.map(lake => {
            const [u, k, name, dx, dy, cls] = lake;
            return s_g(near(lake) ? "" : "lake-other", [reveal(0, [
              dot(x(u), y(k), 10, cls), text(x(u) + dx, y(k) + dy, name, `axis-label ${cls}`, dx < 0 ? "end" : "start"),
            ])]);
          }),
          label(x(8), y(0) + 62, "WIND AT 10 m  /  m/s", "mist", "end"),
          label(80, y(0) + 62, "LIME: LARGE LAKES  /  TEAL: SMALL", "mist"),
        ]),
      ]),
      reveal(0, [
        label(1100, 120, "NEAR 3 m/s", "lime"),
        text(1100, 178, "4 lakes,", "value"),
        text(1100, 236, "k₆₀₀ ≈2–6", "value"),
        text(1100, 278, "cm/h", "mist"),
        text(1100, 360, "Similar wind,", "mist"),
        text(1100, 396, "different transfer.", "mist"),
      ], 0),
      reveal(1, [
        label(50, 411, "FIG. 3 / FOUR LAKES NEAR 3 m/s", "mist"),
        text(50, 455, "≈2–6 cm/h transfer", "mist"),
        label(590, 40, "PYRAMID LAKE  /  SEPARATE COMPARISON  /  SCHEMATIC SITING", "mist"),
        rect(800, 222, 620, 30, "deep", 0),
        line("M800 222H1420", "steady"),
        line("M590 210H770L830 252H590Z", "shelf"),
        ...[604, 682, 724, 766].map((cx, i) => mast(cx, 210, 74 + (i % 2) * 16, "rule")),
        mast(zero, 210, 96, "caution"),
        rect(1120, 214, 92, 10, "steady", 3),
        mast(1166, 214, 80, "steady"),
        label(590, 84, "5 SHORE INSTRUMENTS · PINK: THE LAND STATION", "mist"),
        label(1192, 170, "1 RAFT", "foam"),
      ]),
      plot("pyramid-wind", [
        reveal(1, [
          line(`M${zero} 280V448`),
          ...[0, 1, 2, 3, 4].map(u => text(zero + u * perMs, 474, String(u), "axis-label mist", "middle")),
          ...winds.flatMap(([name, u, top, cls]) => [
            label(zero + 14, top + 4, name, cls),
            rect(zero, top + 14, u * perMs, 44, `${cls} grow`, 5, plotMark),
            text(zero + u * perMs + 14, top + 48, `${u} m/s`, cls),
          ]),
          label(zero + 4 * perMs, 502, "SIX-WEEK MEAN WIND  /  m/s", "mist", "end"),
          label(590, 530, "SAME SIX WEEKS · ENDPOINTS AS REPORTED · NOT POINTS IN FIG. 3", "mist"),
        ]),
      ]),
    ]);
    return { ...slide({
      tag: "06 / Check the instrument", title,
      lead: "Before you compare wind readings, check where the instruments stood.", visual,
      source: "FIGS. 3–4 AND MEASUREMENT-SITE COMPARISON, P. 7375 · SF₆ LAKE TRACER STUDIES",
      steps: ["The scatter steps back. On one lake over the same six weeks, a land station averaged 3.6 m/s and the raft 1.9 m/s, from one shared zero."],
      onStep(n) {
        title.textContent = n ? "The shore wind was nearly twice the raft’s." : "Similar winds, different lake transfer.";
      },
    }), group: "Field checks" };
  },
});
