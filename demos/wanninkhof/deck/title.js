window.CracktroDeck.slide({
  id: "title",
  scope: true,
  css: `
    .slide.gust-cover { grid-template-columns: .72fr 1.28fr; column-gap: 34px; }
    .slide.gust-cover > .copy { gap: 28px; }
    .slide.gust-cover h1 { font-size: 71px; line-height: .96; }
    .slide.gust-cover .lead { font-size: 29px; max-width: 25ch; color: var(--paper); }
    .gust-cover svg .departure { fill: var(--lime); fill-opacity: .2; }
    .gust-cover svg .mean { stroke-width: 12; }
    .gust-cover svg .tick { fill: none; stroke: var(--mist); stroke-width: 2; }
    .gust-cover svg .name { font: 800 30px system-ui, sans-serif; letter-spacing: -.02em; }
  `,
  build({ hbib, h, s, art, frameArt, label, line, trace, rect, sea, preview }) {
    const L = 44, R = 724, MEAN = 308, UP = 176, DOWN = 440, AXIS = 516;
    const spell = (R - L) / 4;
    const xs = [0, 1, 2, 3, 4].map(i => L + spell * i);
    const shade = [0, 1, 2, 3].map(i => i % 2
      ? rect(xs[i], MEAN, spell, DOWN - MEAN, "departure")
      : rect(xs[i], UP, spell, MEAN - UP, "departure"));
    const visual = art("Authored schematic, not measured wind. On one shared time axis, the steady sea is a thick flat line at the mean. The gusting sea steps above and below that same mean for four equal spells, with equal shaded area above and below.", [
      label(L, 52, "WIND SPEED · SCHEMATIC, NOT MEASURED", "mist"),
      s("g", { class: "reveal" }, shade),
      trace(`M${L} ${MEAN}H${R}`, "steady mean"),
      trace(`M${L} ${UP}H${xs[1]}V${DOWN}H${xs[2]}V${UP}H${xs[3]}V${DOWN}H${R}`),
      label(L, UP - 22, "GUSTING SEA", "lime name"),
      label(R, MEAN - 54, "SHARED MEAN", "foam", "end"),
      label(R, MEAN - 22, "STEADY SEA", "foam", "end"),
      line(`M${L} ${AXIS}H${R}`, "tick"),
      ...xs.map(x => line(`M${x} ${AXIS - 8}v16`, "tick")),
      label(L, AXIS + 42, "FOUR EQUAL SPELLS · DEPARTURES BALANCE", "mist"),
      label(R, AXIS + 80, "SHARED TIME →", "mist", "end"),
    ], "0 0 768 640");
    const soundtrack = {
      ...sea,
      tide: { instrument: "bloom", motif: ["swell", "ebb", "swell", "spray"], everyBars: 3, gain: .075, cutoff: 950 },
      current: { instrument: "bass", motif: "current", everyBars: 3, transpose: -12, gain: .016 },
      gusts: { instrument: "glass", motif: "spells", everyBars: 3, gain: .018 },
    };
    return { group: "The question", graph: { soundtrack }, el: h("section", { class: "slide gust gust-cover" },
      h("div", { class: "copy" },
        h("p", { class: "tag" }, "The Weight of a Gust"),
        preview(h("h1", {}, "The same mean can hide gusts."), "title"),
        h("p", { class: "lead" }, "If the air–sea CO₂ difference is the same, which wind lets gas cross faster?"),
        h("p", { class: "source" }, [hbib("wanninkhof-1992", "Rik Wanninkhof"), " · JGR · 1992"])),
      frameArt(preview(visual, "visual"))) };
  },
});
