window.CracktroDeck.slide({
  id: "agility",
  scope: true,
  css: `
    .slide.ody h2 { font-size: 55px; text-wrap: balance; }
    html.motion-off .ody svg .agility-mark { animation: none; transition: none; }
  `,
  experience: { soundtrack: false },
  notes: "What: A rise was detected almost immediately; the drop took longer, settling in 2.0 seconds.\nWhy: The passive estimator waits for the last packet of a transfer window.\nWhen: Compare the Figure 8 step trials, not every possible link or workload.",
  build({ art, text, mono, rect, path, disc, g, at, draw, see, frame }) {
    const visual = art("A bandwidth drop interrupts a transfer window. The last packet is still in flight, so the passive estimator has no fresh sample yet.", [
      mono(28, 34, "MECHANISM / ONE TRANSFER WINDOW"),
      path("M100 169H1270", "thin dash"),
      path("M90 126v-19h590v19", "line"), mono(90, 90, "WINDOW IN FLIGHT"),
      [122, 219, 316, 413, 510, 607].map(x => rect(x - 31, 145, 62, 48, "teal", 5)),
      path("M727 137v64", "warm-line"), mono(727, 232, "BANDWIDTH DROPS", "middle", "warm-text"),
      g({ class: "packet tail-packet agility-mark" }, at(867, 169,
        rect(-42, -31, 84, 62, "orange", 7), mono(0, -43, "LAST PACKET", "middle", "warm-text"))),
      see(1, [
        mono(1100, 72, "WINDOW COMPLETE", "middle", "warm-text"),
        text(1100, 229, "New throughput sample", "label", "middle"),
      ]),
      see(2, g({ "data-cr-chart": "Figure 8 step trials" },
        path("M28 263H1412", "thin"),
        mono(28, 303, "MEASURED / FIGURE 8 STEP TRIALS"),
        mono(480, 347, "PROGRAMMED STEP", "middle"),
        path("M480 359v141", "thin dash"),
        text(28, 401, "Bandwidth rises", "label"),
        text(28, 478, "Bandwidth drops", "label"),
        path("M480 394H1120M480 471H1120", "thin"),
        mono(480, 521, "0 s", "middle"), mono(1120, 521, "2.0 s", "middle"),
        disc(480, 394, 7, "teal"),
        text(524, 401, "Detected almost immediately"),
        draw("M480 471H1120", "warm-line agility-mark", {
          "data-cr-chart-mark": "", style: { strokeWidth: 9 },
        }),
        path("M1120 460v22", "warm-line"),
        text(1142, 478, "Estimate settles"),
      )),
    ], { "data-ody-summary": "The last packet completes the transfer window and makes a throughput sample available. In Figure 8 Odyssey detected the bandwidth rise almost immediately; the drop took 2.0 seconds to settle. These are different reported milestones, not universal bounds." }, "0 0 1440 536");
    return frame("The experiments", "Agility experiment", "A bandwidth drop takes longer to detect than a rise",
      "Odyssey waits for the last packet before it can estimate throughput for that window.", visual,
      "Window above is schematic · Figure 8 reports rise detection and drop settling, not a notification bound", 2);
  },
});
