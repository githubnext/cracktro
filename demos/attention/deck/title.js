window.CracktroDeck.slide({
  id: "title",
  scope: true,
  build: ({ h, TITLE }) => ({
    group: "intro",
    notes: "What: The original 2017 Transformer paper.\nWhy: Establish that this talk is about a mechanism and its tradeoffs, not a retrospective myth.\nWhen: Open on the title and edition.",
    el: h("section", { class: "slide attention att-title" },
      h("p", { class: "kicker" }, "Vaswani, Shazeer, Parmar, Uszkoreit et al."),
      h("h1", {}, TITLE),
      h("p", { class: "lead" }, "The sequence bottleneck disappears when every position can ask every other position."),
      h("p", { class: "paper" }, "NeurIPS 2017 · arXiv:1706.03762v7 · 2 August 2023 version"),
    ),
  }),
});
