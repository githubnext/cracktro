window.CracktroDeck.slide({
  id: "intro",
  scope: true,
  build: ({ h }) => ({
    group: "intro",
    notes: "What: Brand Grid reference deck (synthetic demonstration data only).\nWhy: Inspect scale, entrance, rotation, exit, override, and counter presets with fictional brands.\nWhen: Step with Space or Right Arrow; jump slides with Alt+Right Arrow.",
    el: h(
      "section",
      { class: "slide bgr" },
      h("h1", {}, "Brand Grid reference"),
      h("p", {}, "Synthetic demonstration data: fictional brands, one customer each."),
      h("p", {}, "⌥→ next slide, → / Space steps: final reveal, then departure.")
    ),
  }),
});
