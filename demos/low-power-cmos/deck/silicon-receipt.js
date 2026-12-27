window.CracktroDeck.slide({
  id: "silicon-receipt",
  scope: true,
  build({ hbib, h, frame, art, text, label, rect, line, reveal, plot, plotMark }) {
    const designs = [
      { name: "Basic", volts: 5, area: 1, power: 1, step: 0 },
      { name: "Pipeline", volts: 2.9, area: 1.3, power: .39, step: 1 },
      { name: "Parallel", volts: 2.9, area: 3.4, power: .36, step: 1 },
      { name: "Parallel + pipeline", volts: 2, area: 3.7, power: .20, step: 2 },
    ];
    const leads = [
      "Keep throughput fixed. The basic 5 V design sets the area and power baselines.",
      "At 2.9 V, duplicating lanes takes much more area than adding a pipeline, for a small extra power saving.",
      "Together they reach 2.0 V: about a fifth of the basic power, at 3.7 times the area.",
    ];
    const descriptions = [
      "Layout-based calculations for a 2 micrometer process at the same throughput, not measured chip power. The basic design is 5 volts, 1 times area and 1 times power.",
      "At 2.9 volts, pipeline uses 1.3 times area and 0.39 times power; parallel uses 3.4 times area and 0.36 times power.",
      "The combined design uses 2.0 volts, 3.7 times area and 0.20 times power.",
    ];
    const lead = h("span", {}, leads[0]);
    const rowY = i => 115 + i * 81;
    const chart = (stat, title, zero, scale, ticks, places, color) => plot(`layout-${stat}`, [
      label(zero, 59, title, color),
      ...ticks.flatMap(tick => [
        line(`M${zero + scale * tick} 82V398`),
        label(zero + scale * tick, 426, `${tick}×`, "muted", "middle"),
      ]),
      ...designs.map((design, i) => {
        const y = rowY(i), width = design[stat] * scale;
        return reveal(design.step, [
          rect(zero, y - 16, width, 32, `${design.step === 0 ? "muted" : color} grow`, 4, plotMark),
          text(zero + width + 15, y + 9, `${design[stat].toFixed(places)}×`, design.step === 2 ? color : "small"),
        ]);
      }),
    ]);
    const visual = art(descriptions[0], [
      rect(0, 12, 1440, 439, "panel", 15),
      label(36, 59, "LAYOUT", "muted"),
      label(410, 59, "SUPPLY", "muted", "middle"),
      line("M36 149H1404M36 311H1404"),
      ...designs.map((design, i) => {
        const y = rowY(i), cls = design.step === 2 ? "mint" : "";
        const volts = design.volts === 5 ? "5" : design.volts.toFixed(1);
        return reveal(design.step, [
          text(36, y + 9, design.name, cls),
          text(410, y + 9, `${volts} V`, design.step === 1 ? "sky" : cls, "middle"),
        ]);
      }),
      chart("area", "AREA / BASIC", 472, 76, [0, 1, 2, 3, 4], 1, "sky"),
      chart("power", "POWER / BASIC", 918, 395, [0, .25, .5, .75, 1], 2, "mint"),
    ], "0 0 1440 470");

    const { el, enter, onNext, onPrev, still, steps, stepNav } = frame({
      kicker: "ARCHITECTURE / 02",
      title: "What did lower voltage cost in area?",
      lead, visual, focus: [0, 0, .62, .62],
      source: [hbib("chandrakasan-1992", "TABLE II, P. 481"), " · 2 µm PROCESS · SAME THROUGHPUT · LAYOUT CALCULATIONS, NOT CHIP POWER MEASUREMENTS"],
      steps: descriptions.slice(1),
      onStep(n) {
        lead.textContent = leads[n];
        visual.setAttribute("aria-label", descriptions.slice(0, n + 1).join(" "));
      },
    });
    return {
      el, enter, onNext, onPrev, still, steps, stepNav,
      notes: "What: Compare each layout with the 5 V baseline at the same throughput. These are layout-based calculations in a 2 µm process, not measured chip power.\nWhy: The two 2.9 V layouts separate the cost of the architecture from the voltage: pipeline costs 1.3× area versus 3.4× for parallel, while power is 0.39× versus 0.36×. The combined layout spends 3.7× area to reach 0.20× power at 2.0 V.\nWhen: Once the trade is clear, ask what happens if the voltage keeps falling.",
      group: "Architecture",
    };
  },
});
