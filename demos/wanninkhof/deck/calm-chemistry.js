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
    const visual = art("At 25 degrees Celsius, the chemical enhancement term raises modeled transfer, making the largest proportional difference in calmer winds. The paper's example uses 4.7 meters per second mean Rayleigh winds.", [
      label(69, 37, "MODELED TRANSFER AT FIXED Sc = 660  /  CM/H", "mist"),
      plot("low-wind-chemistry", [
        ...axes, trace(curve(u => .31 * u ** 2), "steady"),
        reveal(1, trace(curve(u => offset + .30 * u ** 2))),
      ]),
      label(804, 468, "WIND AT 10 m  /  m/s", "mist", "end"),
      label(69, 513, "EQ. 3 · PHYSICAL TRANSFER", "foam"),
      reveal(1, label(421, 513, "EQ. 8 · WITH CHEMISTRY", "lime")),
      rect(886, 73, 554, 344, "deep", 16),
      label(924, 125, "REPORTED EQUATORIAL SCENARIO", "mist"),
      text(924, 172, "4.7 m/s mean · 25°C · Rayleigh winds"),
      reveal(1, [
        text(924, 275, "+20%", "big lime"), text(1197, 275, "+6%", "big foam"),
        label(924, 318, "PAPER'S MODEL", "lime"), label(1197, 318, "LISS–MERLIVAT", "foam"),
        line("M924 348h477"), label(924, 387, "MODEL-DEPENDENT · NOT FIELD MEASUREMENTS", "pink"),
      ]),
    ]);
    return { ...slide({
      tag: "07 / At the calm end", title: "Chemistry matters most in a lull.",
      lead: "Reactions can increase CO₂ transfer when physical exchange is slow.", visual,
      source: "FIG. 6 AND EQS. 3, 8, P. 7378 · ORIGINAL EQ. 3/8 COMPARISON · LAB RESULTS NOT FIELD VALIDATION",
      steps: ["Overlay the enhanced curve and compare the two reported scenario estimates."],
    }), group: "What wind leaves out" };
  },
});
