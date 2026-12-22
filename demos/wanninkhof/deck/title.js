window.CracktroDeck.slide({
  id: "title",
  scope: true,
  css: `
    .slide.gust-cover { grid-template-columns: .9fr 1.1fr; gap: 40px; }
    .slide.gust-cover > div { gap: 30px; }
    .slide.gust-cover h1 { font-size: 92px; }
    .slide.gust-cover .lead { font-size: 31px; max-width: 24ch; color: var(--paper); }
    .slide.gust-cover .lead strong { color: var(--lime); font-weight: 750; }
    .gust-cover svg .above { fill: var(--lime); fill-opacity: .2; }
    .gust-cover svg .below { fill: var(--lime); fill-opacity: .2; }
    .gust-cover svg .mean { stroke-width: 12; }
    .gust-cover svg .tick { fill: none; stroke: var(--mist); stroke-width: 2; }
    .gust-cover svg .name { font: 800 30px system-ui, sans-serif; letter-spacing: -.02em; }
  `,
  build({ h, s, art, label, line, trace, rect }) {
    const L = 60, R = 550, MEAN = 330, UP = 210, DOWN = 450, AXIS = 540;
    const spell = (R - L) / 4;
    const xs = [0, 1, 2, 3, 4].map(i => L + spell * i);
    const shade = [0, 1, 2, 3].map(i => i % 2
      ? rect(xs[i], MEAN, spell, DOWN - MEAN, "below")
      : rect(xs[i], UP, spell, MEAN - UP, "above"));
    const visual = art("Authored schematic, not measured wind. On one shared time axis, the steady sea is a thick flat line at the mean. The gusting sea steps above and below that same mean for four equal spells, with equal shaded area above and below.", [
      label(L, 52, "WIND SPEED · AUTHORED SCHEMATIC", "mist"),
      label(L, 84, "not measured winds", "mist"),
      s("g", { class: "reveal" }, shade),
      s("g", { class: "reveal" }, [
        label(xs[0] + spell / 2, MEAN - 52, "ABOVE", "lime", "middle"),
        label(xs[1] + spell / 2, MEAN + 70, "BELOW", "lime", "middle"),
        label(xs[2] + spell / 2, MEAN - 52, "ABOVE", "lime", "middle"),
        label(xs[3] + spell / 2, MEAN + 70, "BELOW", "lime", "middle"),
      ]),
      trace(`M${L} ${MEAN}H${R}`, "steady mean"),
      trace(`M${L} ${UP}H${xs[1]}V${DOWN}H${xs[2]}V${UP}H${xs[3]}V${DOWN}H${R}`),
      label(L, UP - 22, "GUSTING SEA", "lime name"),
      label(R + 18, MEAN - 8, "STEADY SEA", "foam name"),
      label(R + 18, MEAN + 26, "= shared mean", "foam"),
      line(`M${L} ${AXIS}H${R}`, "tick"),
      ...xs.map(x => line(`M${x} ${AXIS - 8}v16`, "tick")),
      label(L, AXIS + 42, "four equal spells · equal area above and below", "mist"),
      label(R, AXIS + 80, "SHARED TIME →", "mist", "end"),
    ], "0 0 780 640");
    return { group: "The question", el: h("section", { class: "slide gust gust-cover" },
      h("div", {},
        h("p", { class: "tag" }, "Ocean field notes / 1992"),
        h("h1", {}, "The Weight ", h("br"), "of a Gust"),
        h("p", { class: "lead" }, "Two seas share one average wind. ",
          h("strong", {}, "Predict: which has the greater modeled gas-transfer velocity?")),
        h("p", { class: "source" }, "Rik Wanninkhof · Journal of Geophysical Research")),
      visual) };
  },
});
