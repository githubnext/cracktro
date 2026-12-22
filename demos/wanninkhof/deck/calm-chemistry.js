window.CracktroDeck.slide({
  id: "calm-chemistry",
  scope: true,
  build({ art, slide, label, text, line, trace, rect, reveal, plot, graph }) {
    const { axes, curve } = graph({
      left: 69, top: 73, width: 735, height: 344, xmax: 8, ymax: 25,
      xticks: [0, 2, 4, 6, 8], yticks: [0, 5, 10, 15, 20, 25],
    });
    const temperature = 25;
    const offset = 2.5 * (.5246 + .016256 * temperature + .00049946 * temperature ** 2);
    const physical = u => .31 * u ** 2;
    const enhanced = u => offset + .30 * u ** 2;
    const extraShare = u => Math.round(100 * (enhanced(u) - physical(u)) / enhanced(u));
    const visual = art("At 25 degrees Celsius and fixed Schmidt number 660, the model's enhancement term matters most in calmer winds. A separate panel reports the paper's equatorial estimates, not reproduced by this plot.", [
      label(69, 37, "25 °C  /  FIXED Sc = 660  /  MODELED CM/H", "mist"),
      plot("low-wind-chemistry", [
        ...axes, trace(curve(physical), "steady"),
        reveal(1, trace(curve(enhanced))),
      ]),
      label(804, 468, "WIND AT 10 m  /  m/s", "mist", "end"),
      label(69, 513, "EQ. 3 · PHYSICAL TRANSFER", "foam"),
      reveal(1, label(421, 513, "EQ. 8 · WITH CHEMISTRY", "lime")),
      rect(886, 73, 554, 344, "deep", 16),
      label(924, 125, "REPORTED EQUATORIAL SCENARIO", "mist"),
      text(924, 172, "4.7 m/s mean · 25°C · Rayleigh winds"),
      reveal(1, [
        text(924, 263, "+20%", "value"), text(1197, 263, "+6%", "value"),
        label(924, 309, "PAPER'S MODEL", "mist"), label(1197, 309, "LISS–MERLIVAT", "mist"),
        line("M924 348h477"), label(924, 387, "NOT REPRODUCED IN THIS PLOT", "pink"),
        label(886, 459, "ADDED SHARE OF ENHANCED TRANSFER", "lime"),
        label(886, 491, `${extraShare(2)}% AT 2 m/s  ·  ${extraShare(8)}% AT 8 m/s`, "lime"),
      ]),
    ]);
    return { ...slide({
      tag: "07 / At the calm end", title: "Chemistry matters most in a lull.",
      lead: "Reactions can increase CO₂ transfer when physical exchange is slow.", visual,
      source: "FIG. 6 AND EQS. 3, 8, P. 7378 · LEFT: EQUATION COMPARISON, NOT A FIG. 6 REDRAW",
      steps: ["Overlay the enhanced curve and compare the two reported scenario estimates."],
    }), group: "What wind leaves out" };
  },
});
