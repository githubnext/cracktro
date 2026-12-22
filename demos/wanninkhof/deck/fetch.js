window.CracktroDeck.slide({
  id: "fetch",
  scope: true,
  build({ art, slide, label, text, line, dot, trace, rect, reveal, plot, graph }) {
    const { x, y, axes, curve } = graph({
      left: 888, top: 99, width: 529, height: 305, xmax: 15, ymax: 80,
      xticks: [0, 5, 10, 15], yticks: [0, 20, 40, 60, 80],
    });
    const paper = u => .31 * u ** 2 * Math.sqrt(660 / 600);
    const prior = u => .177 * u ** 2;
    const visual = art("Two transfer curves diverge as winds rise. The 100 meter tank sketch identifies the 80 meter downwind station, where local estimates exceeded the tank average.", [
      label(878, 59, "FITS AT Sc 600  /  CM/H", "mist"),
      plot("historical-fits", [
        ...axes,
        trace(curve(paper)), trace(curve(prior), "steady"),
        reveal(1, [
          line(`M${x(12)} ${y(paper(12))}V${y(prior(12))}`, "caution dash"),
          label(x(12) + 16, (y(paper(12)) + y(prior(12))) / 2 + 6, "GAP", "pink"),
        ]),
      ]),
      label(1417, 466, "WIND AT 10 m  /  m/s", "mist", "end"),
      label(888, 510, "WANNINKHOF", "lime"),
      label(1073, 510, "LISS–MERLIVAT APPROX.", "foam"),
      rect(0, 55, 802, 421, "deep", 16),
      label(43, 106, "WIND–WAVE TANK · SCHEMATIC", "mist"),
      trace("M51 193H733m-23-14 23 14-23 14", "steady"),
      label(51, 163, "FETCH: DISTANCE WIND BLOWS OVER WATER", "foam"),
      line("M51 312q20-6 40 0t40 0q28-15 58 0t58 0q33-27 66 0t66 0q42-51 84 0t84 0q50-80 100 0t100 0V377H51Z", "shelf"),
      trace("M51 312q20-6 40 0t40 0q28-15 58 0t58 0q33-27 66 0t66 0q42-51 84 0t84 0q50-80 100 0t100 0", "steady"),
      text(51, 413, "0 m", "axis-label"), text(747, 413, "100 m", "axis-label", "end"),
      reveal(1, [
        line("M608 232v143", "caution dash"), dot(608, 232, 9, "pink"),
        label(608, 222, "80 m", "pink", "middle"),
        text(43, 449, "At 80 m, transfer exceeded the tank average.", "pink"),
      ]),
      label(43, 517, "A FETCH HYPOTHESIS, NOT A CORRECTION TO THE FITS", "mist"),
    ]);
    return { ...slide({
      tag: "05 / When curves diverge", title: "Wind needs room to build waves.",
      lead: "Longer fetch gives waves room to grow and may help explain why transfer fits differ.", visual,
      source: "FIG. 2 AND PP. 7374–7376 · TANK SCHEMATIC, NOT AN OCEAN CORRECTION",
      steps: ["Compare the historical fits and locate the 80 meter downwind station."],
    }), group: "Field checks" };
  },
});
