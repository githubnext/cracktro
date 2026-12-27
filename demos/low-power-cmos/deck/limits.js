window.CracktroDeck.slide({
  id: "limits",
  scope: true,
  build({ hbib, h, frame, art, text, label, rect, line, dot, reveal, plot, plotMark }) {
    const leads = [
      "At the same output rate, will both designs keep saving power as the supply drops from 1.5 to 1.4 V?",
      "Parallel alone uses more power at 1.4 V. The combined design still saves a little.",
      "Extra hardware has a power cost, and feedback can cut off the option to add more lanes.",
    ];
    const descriptions = [
      "Predict what happens to power at 1.4 volts. At 1.5 volts, parallel alone uses 0.13 times baseline power and parallel plus pipeline uses 0.12 times.",
      "From 1.5 to 1.4 volts, parallel power rises from 0.13 to 0.14 times while area rises from 11 to 15 times. Combined power falls from 0.12 to 0.11 times while area rises from 7 to 10 times.",
      "The seventh-order IIR filter uses 0.14 times baseline power at 1.5 volts. The paper reports a feedback bottleneck instead of a power value at 1.4 volts. The minimum depends on the circuit and process.",
    ];
    const lead = h("span", {}, leads[0]);
    const high = 266, low = 644;
    const py = p => 346 - (p - .10) * 4200;
    const multiple = p => `${p.toFixed(2)}×`;
    const series = [
      { atHigh: .13, atLow: .14, color: "amber" },
      { atHigh: .12, atLow: .11, color: "mint" },
    ];
    const point = (x, p, color, side) => [
      dot(x, py(p), 9, `${color} grow`, plotMark),
      text(x + side * 19, py(p) + 8, multiple(p), `small ${color}`, side < 0 ? "end" : "start"),
    ];
    const conditions = [
      label(875, 61, "AREA / BASELINE", "muted"),
      text(875, 117, "Parallel", "amber"),
      text(1399, 117, "11× → 15×", "amber", "end"),
      text(875, 162, "Parallel + pipeline", "mint"),
      text(1399, 162, "7× → 10×", "mint", "end"),
      line("M875 191H1399"),
    ];
    const visual = art(descriptions[0], [
      rect(0, 12, 820, 439, "panel", 15),
      rect(844, 12, 596, 439, "panel", 15),
      label(32, 61, "POWER / BASELINE", "muted"),
      label(789, 61, "VOLTAGE FALLS →", "muted", "end"),
      plot("near-limit-power", [
        ...[.10, .12, .14].flatMap(p => [
          line(`M130 ${py(p)}H789`),
          label(109, py(p) + 7, multiple(p), "muted", "end"),
        ]),
        line("M266 105V358M644 105V358"),
        label(high, 391, "1.5 V", "muted", "middle"),
        label(low, 391, "1.4 V", "muted", "middle"),
        reveal(0, text(low, 255, "?", "value muted", "middle"), 0),
        ...series.flatMap(({ atHigh, atLow, color }) => [
          reveal(1, line(`M${high} ${py(atHigh)}L${low} ${py(atLow)}`,
            `pulse ${color} draw`, { pathLength: 1, ...plotMark })),
          reveal(0, point(high, atHigh, color, -1)),
          reveal(1, point(low, atLow, color, 1)),
        ]),
        reveal(2, [
          ...point(high, .14, "sky", -1),
          label(high + 20, py(.14) + 7, "IIR · NO NEXT POINT", "sky"),
        ]),
      ]),
      label(32, 427, "EXPANDED POWER SCALE · TWO TABULATED VOLTAGES", "muted"),
      reveal(0, [
        label(875, 61, "MAKE A PREDICTION", "muted"),
        text(875, 136, "Both save more?", "value"),
        dot(884, 217, 8, "amber"),
        text(904, 225, "Parallel", "amber"),
        dot(884, 269, 8, "mint"),
        text(904, 277, "Parallel + pipeline", "mint"),
        label(875, 401, "ADVANCE TO COMPARE THE TWO", "muted"),
      ], 0),
      reveal(1, conditions),
      reveal(1, [
        label(875, 242, "FULL-RATE OVERHEAD · EQS. 11–13", "muted"),
        text(875, 289, "Near threshold, gates slow sharply."),
        text(875, 331, "More lanes buy time, but steering"),
        text(875, 373, "and routing can eat the savings."),
      ], 1),
      reveal(2, [
        label(875, 242, "SEVENTH-ORDER IIR · FEEDBACK LIMIT", "sky"),
        text(875, 292, "A later output needs an earlier result."),
        text(875, 330, "Extra lanes can’t remove it."),
        text(875, 366, "Noise margins also shrink.", "small muted"),
        label(875, 405, "THE MINIMUM DEPENDS ON THE DESIGN", "muted"),
      ]),
    ], "0 0 1440 470");

    const { el, enter, onNext, onPrev, still, steps, stepNav } = frame({
      kicker: "ARCHITECTURE / 03",
      title: "Does lowering voltage always help?",
      lead, visual,
      source: [hbib("chandrakasan-1992", "CHANDRAKASAN, SHENG & BRODERSEN (1992)"), " · TABLE III, P. 482 · EQS. 11–13 · 2 µm PROCESS"],
      steps: descriptions.slice(1),
      onStep(n) {
        lead.textContent = leads[n];
        visual.setAttribute("aria-label", descriptions.slice(0, n + 1).join(" "));
      },
    });
    return {
      el, enter, onNext, onPrev, still, steps, stepNav,
      notes: "What: Ask for a prediction before revealing the two slopes. Only the parallel-only case turns back up between these voltages.\nWhy: Near threshold the gates take much longer to switch. Extra lanes can buy time, but the steering and routing that still switch at the full output rate can erode the savings. Noise margins and feedback impose separate limits. At 1.4 V Table III gives no filter power value: the seventh-order IIR has reached a recursive bottleneck.\nWhen: End the story with the design rule, not a universal voltage target.",
      group: "Architecture",
    };
  },
});
