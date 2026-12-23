window.CracktroDeck.slide({
  id: "agility",
  experience: { soundtrack: false },
  build({ art, text, mono, rect, path, disc, g, at, draw, see, frame }) {
    const stimulus = [
      ["STEP-UP", "M0 36H105V0H211"],
      ["STEP-DOWN", "M0 0H105V36H211"],
      ["IMPULSE-UP", "M0 36H102V0H109V36H211"],
      ["IMPULSE-DOWN", "M0 0H102V36H109V0H211"],
    ];
    const visual = art("Four 60-second programmed inputs. For the falling step, an outstanding window cannot yield a throughput sample until the last packet arrives.", [
      mono(28, 32, "STEP-DOWN / ONE TRANSFER WINDOW"), mono(1410, 32, "PASSIVE ESTIMATOR · NO PROBES", "end"),
      path("M100 183H1323", "thin dash"), path("M1100 82v171", "warm-line dash"),
      mono(1100, 71, "NEW SAMPLE AT WINDOW END", "middle", "warm-text"),
      path("M90 148v-21h590v21", "line"), mono(90, 109, "WINDOW IN FLIGHT"),
      [122, 219, 316, 413, 510, 607].map((x, i) => at(x, 183,
        rect(-31, -24, 62, 48, "teal", 5), mono(0, 6, String(i + 1), "middle", "reverse"))),
      path("M732 212v-63", "warm-line"), mono(732, 248, "LINK FALLS", "middle", "warm-text"),
      g({ class: "packet tail-packet" }, at(867, 183,
        rect(-42, -32, 84, 64, "orange", 7), mono(0, 7, "LAST", "middle", "reverse"))),
      see(1, [
        path("M739 271h361", "warm-line gate", { style: { strokeWidth: 8 } }),
        path("M739 260v22m361-22v22", "warm-line"),
        text(935, 326, "2.0 s to settle", "number warm-text", "middle"),
        text(1231, 155, "Estimate", "label", "middle"),
        text(1231, 199, "updates", "label", "middle"),
      ]),
      mono(28, 317, "ACTUAL TEST INPUTS"), mono(28, 344, "60 s EACH"),
      stimulus.map(([name, d], i) => at(29 + i * 356, 393,
        g({ "data-cr-chart": name }, mono(7, -13, name),
          at(10, 0, path("M0 45h211", "thin"),
            draw(d, i === 1 ? "warm-line" : "teal-line", { "data-cr-chart-mark": "" }))))),
      mono(39, 488, "STEP-UP: NEAR-INSTANT"), mono(395, 488, "SWITCH AT MIDPOINT"),
      mono(751, 488, "2 s PULSE"), mono(1107, 488, "DIP ENDS BEFORE SETTLING"),
    ], { "data-ody-summary": "In the loaded experiment Step-Up was detected almost instantly, Step-Down settled in 2.0 seconds because the estimator waits for the last packet in a transfer window, and the two-second downward pulse ended before settling. At full attempted utilization, a second stream disturbed demand estimates for almost five seconds. Neither time is a universal bound." });
    return { group: "The experiments", ...frame("04 / Agility experiment", "A falling link is slower to detect",
      "Odyssey waits for the last packet before it can estimate throughput for that window.", visual,
      "Window drawing is schematic · with two streams at full offered load, settling took almost 5 s in a separate test · neither time is a bound", 1) };
  },
});
