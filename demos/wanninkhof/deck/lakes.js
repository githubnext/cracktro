window.CracktroDeck.slide({
  id: "lakes",
  scope: true,
  build({ art, slide, label, text, line, dot, rect, reveal, plot, graph }) {
    const { x, y, axes } = graph({
      left: 75, top: 88, width: 657, height: 312, xmax: 8, ymax: 10,
      xticks: [0, 2, 4, 6, 8], yticks: [0, 2, 4, 6, 8, 10],
    });
    const lakes = [
      [2.8, 2.2, "302N", -10, 28, "foam"], [3.3, 3.6, "Mono", 22, 38, "lime"],
      [3.3, 4, "Crowley", 23, -10, "lime"], [3, 5.6, "Pyramid", 20, -12, "lime"],
      [4.3, 3.7, "Rockland", 24, 4, "foam"], [7, 8.6, "Siblyback", -10, -18, "foam"],
    ];
    const visual = art("Six approximate points from the source lake comparison show scatter at similar winds. The second build shows six-week average wind at Pyramid Lake: 3.6 meters per second at the land station and 1.9 at the raft.", [
      label(75, 43, "LAKE AVERAGES  /  k₆₀₀ IN CM/H", "mist"),
      plot("lake-averages", [
        ...axes,
        ...lakes.map(([u, k, name, dx, dy, cls]) => reveal(0, [
          dot(x(u), y(k), 8, cls), text(x(u) + dx, y(k) + dy, name, `axis-label ${cls}`),
        ])),
        label(732, 460, "WIND AT 10 m  /  m/s", "mist", "end"),
      ]),
      rect(810, 88, 630, 370, "deep", 16),
      label(849, 139, "PYRAMID LAKE  /  SAME SIX WEEKS", "mist"),
      plot("pyramid-wind", reveal(1, [
        label(849, 202, "LAND STATION", "lime"), rect(849, 218, 432, 20, "lime", 4),
        text(1301, 239, "3.6 m/s"),
        label(849, 280, "ON THE RAFT", "foam"), rect(849, 297, 228, 20, "foam", 4),
        text(1097, 319, "1.9 m/s"),
        line("M849 214v110"),
        text(849, 388, "Same lake. Different wind input."),
      ])),
      label(75, 511, "APPROX. POSITIONS READ FROM FIG. 3", "mist"),
      reveal(1, label(810, 511, "FIG. 4 POOLED FIT: R² = 0.66 · LIMITED WIND RANGE", "pink")),
    ]);
    return { ...slide({
      tag: "06 / Check the instrument", title: "Move the sensor. Change the story.",
      lead: "Lake size, water temperature and wind measurement complicate the comparison.", visual,
      source: "FIGS. 3–4 AND MEASUREMENT-SITE COMPARISON, P. 7375 · SF₆ LAKE TRACER STUDIES",
      steps: ["Compare the six-week readings from shore and raft. Location alone can change the input."],
    }), group: "Field checks" };
  },
});
