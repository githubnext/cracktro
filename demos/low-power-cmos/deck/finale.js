window.CracktroDeck.slide({
  id: "finale",
  scope: true,
  build({ hbib, frame, art, text, label, rect, line, dot, reveal }) {
    const beats = [954, 1064, 1174, 1284];
    const trace = d => line(d, "pulse draw", { pathLength: 1, style: { stroke: "#81e9bc" } });
    const visual = art("Two slower circuit lanes take turns feeding one output. Lane A delivers the first and third results, and lane B delivers the second and fourth. The four output pulses are evenly spaced.", [
      rect(14, 14, 1412, 442, "panel", 22),
      label(72, 75, "TWO SLOWER LANES", "mint"),
      label(944, 75, "ONE STEADY OUTPUT", "mint"),
      ...beats.map(x => line(`M${x} 110V285`, "rule", { "stroke-dasharray": "4 9" })),

      label(72, 133, "A · FIRST, THIRD, …", "mint"),
      label(72, 270, "B · SECOND, FOURTH, …", "mint"),
      trace("M72 172H180L207 145H473L500 172H600L626 198H772"),
      trace("M72 308H180L207 335H473L500 308H600L626 282H772"),
      rect(772, 158, 132, 164, "ink", 16, { stroke: "#dc9a71", "stroke-width": 2 }),
      label(838, 232, "TAKE", "amber", "middle"),
      label(838, 259, "TURNS", "amber", "middle"),
      trace(`M904 240${beats.map(x => `H${x}v-49h28v49`).join("")}H1368`),
      ...[[72, 172], [72, 308], [772, 198], [772, 282], [904, 240]].flatMap(([x, y]) =>
        [dot(x, y, 10, "mint"), dot(x, y, 4, "ink")]),
      ...beats.map((x, i) => label(x + 14, 315, i % 2 ? "B" : "A", "mint", "middle")),

      line("M72 375H1368", "rule"),
      reveal(0, [label(72, 425, "TIMING SKETCH · NOT TO SCALE", "muted")], 0),
      reveal(1, [
        text(72, 425, "Area tight? Try pipelining balanced, independent stages.", "small"),
        label(1368, 425, "CHECK LATENCY & FEEDBACK", "amber", "end"),
      ]),
    ]);

    const { el, enter, onNext, onPrev, still, steps, stepNav } = frame({
      kicker: "Same Beat, Less Power",
      title: "Keep the beat. Spend less per result.",
      lead: "Give each lane more time, then lower voltage only as far as timing allows.",
      visual,
      source: [hbib("chandrakasan-1992", "Chandrakasan, Sheng & Brodersen · 1992"), " · Tables II–III and conclusion"],
      steps: [
        "If area is tight, try pipelining balanced stages that can work independently. Check latency and feedback before picking a voltage for this design.",
      ],
    });
    return {
      el, enter, onNext, onPrev, still, steps, stepNav,
      group: "The design rule",
      notes: "What: The two lanes alternate, keeping the output rate fixed even though each lane gets more time.\nWhy: Extra time can pay for lower-voltage switching, but idle or added hardware can eat the savings.\nWhen: If duplicating a lane would strain area, consider a pipeline. Include register overhead and check latency, feedback and noise margins before choosing a supply.",
    };
  },
});
