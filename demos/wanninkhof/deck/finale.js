window.CracktroDeck.slide({
  id: "finale",
  scope: true,
  build({ art, slide, label, line, trace, rect, text, reveal, plot, plotMark }) {
    const visual = art("The synthetic 2 and 10 meter-per-second wind record has mean 6. Squaring the resolved winds before averaging gives 52 square meters per square second; squaring the mean gives 36. A mean alone needs a separately calibrated model.", [
      rect(8, 24, 1424, 471, "deep", 16),
      label(61, 89, "SYNTHETIC WIND RECORD", "mist"),
      label(61, 161, "10 m/s", "lime"), label(61, 244, "6 m/s", "foam"), label(61, 327, "2 m/s", "lime"),
      line("M155 237H527", "steady dash"),
      trace("M155 321h93V153h93v168h93V153h93"),
      label(155, 378, "EQUAL TIME SLICES", "mist"),
      label(155, 421, "DASHED LINE: MEAN WIND", "foam"),
      line("M548 153h14v168h-14m14-168 91-8h62"),
      line("M548 236h35l70 106h62"),
      label(738, 74, "RESOLVED WIND RECORD", "lime"),
      label(738, 290, "ONLY A CLIMATOLOGICAL MEAN", "foam"),
      reveal(1, [
        text(738, 118, "Square each wind: average 4, 100, 4, 100."),
        text(738, 333, "Square the mean: 6². Use its own fit."),
        plot("two-wind-statistics", [
          rect(738, 151, 416, 20, "lime grow", 6, plotMark),
          rect(738, 365, 288, 20, "foam grow", 6, plotMark),
          text(1174, 172, "52 m²/s²", "lime"),
          text(1046, 386, "36 m²/s²", "foam"),
        ]),
        label(738, 215, "1992 EQ. 3 · SHORT-TERM FIT", "mist"),
        label(738, 429, "1992 EQ. 1 · LONG-TERM FIT", "mist"),
      ]),
    ]);
    return { ...slide({
      tag: "09 / The field rule", title: "Square resolved winds before averaging.",
      lead: "The same record yields two wind statistics. The historical fits are not interchangeable.", visual,
      source: "WIND STATISTICS, NOT TRANSFER RATES  /  SEE [2] FOR THE 2014 REVISION",
      steps: ["Choose the wind statistic that matches the calibration: save the mean square if you have the wind record."],
    }), group: "Take it into the field" };
  },
});
