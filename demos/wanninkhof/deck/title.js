window.CracktroDeck.slide({
  id: "title",
  scope: true,
  build({ h, art, label, line, trace, rect }) {
    return { group: "The question", el: h("section", { class: "slide gust gust-cover" },
      h("div", {},
        h("p", { class: "tag" }, "Ocean field notes / 1992"),
        h("h1", {}, "The Weight ", h("br"), "of a Gust"),
        h("p", { class: "lead" }, "The same average hides two different winds. Which sea exchanges gas faster?"),
        h("p", { class: "source" }, "Rik Wanninkhof · Journal of Geophysical Research")),
      art("Two schematic wind records share a mean. The steady trace stays on it; the gusting trace spends equal time above and below it.", [
        rect(0, 0, 720, 635, "deep", 24),
        label(54, 59, "WIND SPEED  /  SCHEMATIC", "mist"),
        label(54, 122, "STEADY SEA", "foam"),
        trace("M54 181H666", "steady"),
        line("M54 226H666V267H54Z", "shelf"),
        line("M54 226H666", "steady"),
        line("M54 295H666"),
        label(54, 351, "GUSTING SEA", "lime"),
        line("M54 448H666", "steady dash"),
        label(666, 427, "SAME MEAN", "foam", "end"),
        trace("M54 494H207V402H360V494H513V402H666"),
        line("M54 545H203l10-17 17 26 19-30 20 24 20-14 18 11h207l13-17 17 26 19-30 20 24 20-14 17 11h45v40H54Z", "shelf"),
        line("M54 545H203l10-17 17 26 19-30 20 24 20-14 18 11h207l13-17 17 26 19-30 20 24 20-14 17 11h45", "steady"),
        label(666, 613, "TIME →", "mist", "end"),
      ], "0 0 720 635")) };
  },
});
