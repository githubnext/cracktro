window.CracktroDeck.slide({
  id: "title",
  scope: true,
  build({ h, art, label, line, trace, rect, dot }) {
    return { group: "The question", el: h("section", { class: "slide gust gust-cover" },
      h("div", {},
        h("p", { class: "tag" }, "Ocean field notes / 1992"),
        h("h1", {}, "The Weight", h("br"), "of a Gust"),
        h("p", { class: "lead" }, "Two seas have the same average wind. Do they exchange gas at the same rate?"),
        h("p", { class: "source" }, "Rik Wanninkhof · Journal of Geophysical Research")),
      art("The steady and gusting wind traces share a dashed mean above an ocean cross-section.", [
        rect(0, 0, 720, 635, "deep", 24),
        line("M0 432C118 415 156 457 268 425S418 368 503 414 592 425 720 389V635H0Z", "shelf"),
        line("M5 504C130 485 165 532 274 499S417 452 504 489 612 489 716 463"),
        line("M5 548C130 529 165 576 274 543S417 496 504 533 612 533 716 507"),
        line("M60 282H660", "steady dash"),
        trace("M60 340H178L275 111 359 310 429 168 516 340H660"),
        dot(275, 111, 9, "lime"),
        label(60, 72, "WIND HISTORIES / SCHEMATIC", "mist"),
        label(60, 387, "SAME MEAN", "foam"),
        label(60, 588, "AIR–SEA INTERFACE", "mist"),
      ], "0 0 720 635")) };
  },
});
