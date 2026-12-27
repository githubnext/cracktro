window.CracktroDeck.slide({
  id: "title",
  scope: true,
  build({ hbib, frame, art, label, rect, line, dot }) {
    const beats = [990, 1100, 1210, 1320];
    const wave = y => `M900 ${y}${beats.map(x => `H${x}v-37h26v37`).join("")}H1368`;
    const trace = (d, stroke) => line(d, "pulse draw", { pathLength: 1, style: { stroke } });
    const copper = "#dc9a71";
    const mint = "#81e9bc";
    const visual = art("Timing sketch of two alternative circuits. After startup, one quick copper lane and two alternating mint lanes produce equally spaced outputs. The first result can arrive at different times.", [
      rect(14, 14, 1412, 442, "panel", 22),
      label(68, 75, "TWO ROUTES THROUGH THE CIRCUIT", "muted"),
      label(900, 75, "SAME BEAT AFTER STARTUP", "mint"),
      ...beats.map(x => line(`M${x} 102V378`, "rule", { "stroke-dasharray": "4 9" })),
      line("M68 226H1368", "rule"),

      label(68, 136, "ONE QUICK LANE", "amber"),
      trace("M68 174H224L248 150H498L522 174H900", copper),
      trace(wave(174), copper),
      ...[68, 900].flatMap(x => [dot(x, 174, 10, "amber"), dot(x, 174, 4, "ink")]),

      label(68, 266, "TWO SLOWER LANES", "mint"),
      trace("M68 324H226M226 324L270 280H538L582 324M226 324L270 368H538L582 324H900", mint),
      trace(wave(324), mint),
      ...[68, 226, 582, 900].flatMap(x => [dot(x, 324, 10, "mint"), dot(x, 324, 4, "ink")]),

      label(68, 425, "TIMING SKETCH · FIRST RESULTS CAN ARRIVE AT DIFFERENT TIMES", "muted"),
      label(1368, 425, "TIME →", "muted", "end"),
    ]);

    const { el, enter, onNext, onPrev, still, steps, stepNav } = frame({
      cover: true,
      kicker: "Low-Power CMOS Digital Design",
      title: "Same Beat, Less Power",
      lead: "Can slower gates keep the same beat?",
      visual,
      source: [hbib("chandrakasan-1992", "Anantha P. Chandrakasan, Samuel Sheng & Robert W. Brodersen"), " · IEEE JSSC · 1992"],
    });
    return {
      el, enter, onNext, onPrev, still, steps, stepNav,
      group: "The question",
      notes: "What: Start at the right: both designs deliver results at the same rate after startup, not necessarily with the same latency.\nWhy: The two slower lanes might take turns to match one quick lane. This is a timing sketch, not a power measurement.\nWhen: Once the beat is clear, ask what lowering the voltage buys.",
    };
  },
});
