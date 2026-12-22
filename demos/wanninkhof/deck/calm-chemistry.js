window.CracktroDeck.slide({
  id: "calm-chemistry",
  scope: true,
  build({ art, slide, label, text, line, rect, reveal, plot, plotMark }) {
    const temperature = 25;
    const offset = 2.5 * (.5246 + .016256 * temperature + .00049946 * temperature ** 2);
    const physical = u => .31 * u ** 2;
    const enhanced = u => offset + .30 * u ** 2;
    const x = 340;
    const width = 905;
    const visual = art("The added transfer accounts for 71 percent of modeled enhanced transfer at 2 meters per second but only 11 percent at 8, at 25 degrees Celsius and fixed Schmidt number 660. The paper's separate reported equatorial trial used a wind distribution, not these two illustrative fixed winds.", [
      label(x, 60, "SHARE OF MODELED TRANSFER WITH CHEMISTRY  /  25 °C, FIXED Sc 660", "mist"),
      plot("added-transfer-share", [
        ...[[2, 141], [8, 297]].flatMap(([u, y]) => {
          const plain = width * physical(u) / enhanced(u);
          const extra = Math.round(100 * (1 - plain / width));
          return [
            label(41, y + 34, u === 2 ? "A LULL" : "STRONGER WIND", "mist"),
            text(41, y + 84, `${u} m/s`, "value"),
            rect(x, y, width, 87, "deep", 7),
            rect(x, y, plain, 87, "foam grow", 7, plotMark),
            text(x + 21, y + 54, "Physical", "ink"),
            reveal(1, [
              rect(x + plain, y, width - plain, 87, "lime grow", 7, plotMark),
              text(x + width + 21, y + 55, `${extra}%`, "lime"),
            ]),
          ];
        }),
      ]),
      label(x, 424, "FULL BAR: 100% OF ENHANCED TRANSFER", "mist"),
      reveal(1, [
        label(x, 463, "LIME: SHARE ADDED BY THE ENHANCEMENT MODEL", "lime"),
        line("M41 490H1396"),
        label(41, 525, "SEPARATE PAPER SCENARIO, NOT REPRODUCED HERE: +20% VS +6% OVER RESPECTIVE BASELINES", "mist"),
      ]),
    ]);
    return { ...slide({
      tag: "07 / At the calm end", title: "In a lull, chemistry does more of the work.",
      lead: "When physical mixing is weak, the added transfer can be most of the modeled total.", visual,
      source: "WANNINKHOF 1992, P. 7378 · SYNTHETIC WIND CASES · EQ. 3 BASELINE, EQ. 8 TOTAL",
      steps: ["See the extra share of the enhanced total fill each bar. This is not a percent increase over the baseline."],
    }), group: "What wind leaves out" };
  },
});
