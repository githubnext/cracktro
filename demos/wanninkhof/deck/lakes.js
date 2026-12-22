window.CracktroDeck.slide({
  id: "lakes",
  scope: true,
  build({ art, slide, label, text, line, dot, rect, trace, reveal, plot, graph }) {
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
      label(849, 136, "PYRAMID LAKE  /  SCHEMATIC", "mist"),
      line("M822 314h139l78 66h390v60H822Z", "shelf"),
      line("M822 314h139l78 66h390", "steady"),
      line("M864 313v-84h36m-36 0-23-13m23 13-23 13", "caution"),
      line("M1080 379h117m-78 0v-83h36m-36 0-23-13m23 13-23 13", "steady"),
      plot("pyramid-wind", reveal(1, [
        trace("M864 197h360", "caution"),
        text(1240, 205, "3.6 m/s", "pink"),
        trace("M1119 264h190", "steady"),
        text(1325, 273, "1.9 m/s", "foam"),
        label(849, 352, "LAND", "pink"),
        label(1100, 423, "RAFT", "foam"),
        label(810, 511, "SAME SIX WEEKS · SEPARATE FROM THE SCATTER", "mist"),
      ])),
      label(75, 511, "FIG. 3 APPROX.  /  LIME: LARGE  /  TEAL: SMALL", "mist"),
    ]);
    return { ...slide({
      tag: "06 / Check the instrument", title: "Move the sensor. Change the story.",
      lead: "At Pyramid Lake, a land station read nearly twice the wind measured on the raft.", visual,
      source: "FIGS. 3–4 AND MEASUREMENT-SITE COMPARISON, P. 7375 · SF₆ LAKE TRACER STUDIES",
      steps: ["Compare the six-week readings from shore and raft. Substituting one for the other changes the model input."],
    }), group: "Field checks" };
  },
});
