window.CracktroDeck.slide({
  id: "fetch",
  scope: true,
  build({ art, slide, label, text, line, dot, trace, rect, reveal, plot, graph }) {
    const { axes, curve } = graph({
      left: 80, top: 72, width: 690, height: 325, xmax: 15, ymax: 80,
      xticks: [0, 3, 6, 9, 12, 15], yticks: [0, 20, 40, 60, 80],
    });
    const visual = art("Two transfer curves diverge as winds rise. The 100 meter tank sketch identifies the 80 meter downwind station, where local estimates exceeded the tank average.", [
      label(80, 38, "TRANSFER k₆₀₀  /  CM/H", "mist"),
      plot("historical-fits", [
        ...axes,
        trace(curve(u => .31 * u ** 2 * Math.sqrt(660 / 600))),
        reveal(1, trace(curve(u => .177 * u ** 2), "steady")),
      ]),
      label(770, 467, "WIND AT 10 m  /  m/s", "mist", "end"),
      label(80, 510, "WANNINKHOF SHORT-TERM FIT", "lime"),
      reveal(1, label(465, 510, "LISS–MERLIVAT APPROX.", "foam")),
      rect(851, 72, 589, 340, "deep", 14),
      label(891, 119, "WIND–WAVE TANK / SCHEMATIC", "mist"),
      line("M891 156h371m-22-12 22 12-22 12", "steady"),
      line("M891 231l24-4 26 4 25-7 29 7 28-11 34 11 31-16 36 16 32-19 39 19 39-27 44 27 38-35 45 35h34v37H891Z", "shelf"),
      line("M891 268h510"),
      text(891, 311, "0 m", "axis-label"), text(1401, 311, "100 m", "axis-label", "end"),
      reveal(1, [
        line("M1299 181v99", "caution dash"), dot(1299, 181, 9, "pink"),
        label(1299, 162, "80 m", "pink", "middle"),
        text(891, 369, "Transfer was higher than the tank average."),
      ]),
      label(851, 510, "FETCH  =  DISTANCE WIND BLOWS OVER WATER", "mist"),
    ]);
    return { ...slide({
      tag: "05 / When curves diverge", title: "Wind has a runway.",
      lead: "Longer fetch gives waves room to grow and may help explain why transfer fits differ.", visual,
      source: "FIG. 2 AND PP. 7374–7376 · TANK SCHEMATIC, NOT AN OCEAN CORRECTION",
      steps: ["Compare the historical fits and locate the 80 meter downwind station."],
    }), group: "Field checks" };
  },
});
