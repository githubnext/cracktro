window.CracktroDeck.slide({
  id: "logic-choice",
  scope: true,
  build({ hbib, frame, art, text, label, rect, line, dot, reveal, plot, plotMark }) {
    const descriptions = [
      "Two implementations of the same one-bit full adder use 40 and 28 devices. These are counts, not a measure of power.",
      "The left trace contrasts a node charging from zero to one with a node holding zero. Unnecessary transitions cost energy even when the circuit's function is unchanged.",
      "A driver charges both the next gate and stray capacitance. Wider transistors can drive harder but add gate capacitance. The smallest tested width used the least energy in the paper's extracted-layout adder simulation.",
    ];
    const capacitor = cx => [
      line(`M${cx - 24} 248h48 M${cx - 24} 262h48 M${cx} 262v28
        M${cx - 18} 290h36 M${cx - 12} 297h24 M${cx - 5} 304h10`, "rail"),
      dot(cx, 205, 8, "mint"),
    ];
    const visual = art(descriptions[0], [
      rect(0, 14, 682, 442, "panel", 18),
      rect(710, 14, 730, 442, "panel", 18),
      plot("adder-device-counts", [
        label(40, 58, "FIG. 1 · SAME FULL-ADDER FUNCTION", "muted"),
        label(40, 117, "STATIC CMOS", "sky"),
        label(40, 181, "PASS TRANSISTORS", "mint"),
        line("M300 83V198"),
        rect(300, 94, 258, 26, "sky grow", 5, plotMark),
        rect(300, 158, 258 * 28 / 40, 26, "mint grow", 5, plotMark),
        text(628, 123, "40", "value sky", "end"),
        text(628, 187, "28", "value mint", "end"),
        label(40, 225, "DEVICE COUNTS, NOT POWER MEASUREMENTS", "muted"),
      ]),
      line("M40 249H642"),
      reveal(0, [
        label(40, 293, "LOOK PAST THE COUNT", "sky"),
        text(40, 367, "What actually switches?", "value"),
      ], 0),
      reveal(1, [
        label(40, 284, "AVOID CHARGING NODES YOU DON'T NEED", "sky"),
        text(40, 341, "0 → 1 · charges", "mint"),
        line("M329 346H642", "rail"),
        line("M329 346H453v-35H642", "pulse draw", { pathLength: 1 }),
        dot(642, 311, 7, "mint"),
        text(40, 399, "0 → 0 · holds", "muted"),
        line("M329 397H642", "rail"),
        label(40, 438, "ILLUSTRATIVE TRANSITIONS", "muted"),
      ]),
      label(750, 58, "FIGS. 5–6 · LOAD ON ONE DRIVER", "muted"),
      reveal(0, [
        label(750, 151, "TWO LEVERS", "sky"),
        text(750, 230, "Switch less often.", "value"),
        text(750, 301, "Move less charge.", "value"),
      ], 0),
      reveal(1, [
        label(750, 152, "NOW LOOK AT ONE TRANSITION", "sky"),
        text(750, 230, "What is the driver", "value"),
        text(750, 291, "charging?", "value"),
      ], 1),
      reveal(2, [
        text(750, 116, "The same transition charges both loads."),
        rect(750, 174, 178, 62, "rule", 8),
        label(839, 212, "DRIVER", "sky", "middle"),
        line("M928 205H1288 M1072 205V248 M1288 205V248", "rail"),
        line("M928 205H1288 M1072 205V248 M1288 205V248", "pulse draw", { pathLength: 1 }),
        ...capacitor(1072), ...capacitor(1288),
        label(1072, 333, "NEXT GATE", "mint", "middle"),
        label(1288, 333, "STRAY LOAD", "mint", "middle"),
        line("M750 353H1400"),
        label(750, 385, "WIDER DEVICES", "amber"),
        text(956, 385, "More drive, but more gate load.", "small"),
        label(750, 430, "ADDER SIMULATION: SMALLEST TESTED WIDTH WON", "muted"),
      ]),
    ]);

    const { el, enter, onNext, onPrev, still, steps, stepNav } = frame({
      kicker: "SWITCHING LOAD",
      title: "Switch fewer nodes, charge less",
      lead: "At the same voltage, the logic can waste fewer transitions or move less charge on each one.",
      visual,
      source: [hbib("chandrakasan-1992", "CHANDRAKASAN ET AL. (1992)"), " · FIG. 1 (DEVICE COUNTS) · FIGS. 5–6 (LOAD AND SIZING)"],
      steps: descriptions.slice(1),
      onStep(n) { visual.setAttribute("aria-label", descriptions[n]); },
    });
    return {
      el, enter, onNext, onPrev, still, steps, stepNav,
      notes: "What: Compare the two device counts, then follow a charging transition through the driver.\nWhy: Device count alone measures neither activity nor capacitance. Wider devices can help with a large stray load, but the tested adder favored minimum-size devices.\nWhen: Turn next to ways of meeting the output rate when local savings aren't enough.",
      group: "Mechanism",
    };
  },
});
