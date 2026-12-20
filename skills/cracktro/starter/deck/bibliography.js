window.CracktroDeck.slide({
  id: "bibliography",
  build: ({ h, head }) => {
    const el = h("section", { class: "slide ct cite" },
      head("Cite sources · index", ["Bibliography"], "Both slides cite the paper. It appears here just once."),
      h("div", { "data-bibliography-index": "" }));
    return {
      id: "bibliography",
      group: "cite",
      notes: "What: The generated bibliography lists the works cited in this deck.\nWhy: Each work has a single record, while the reason for citing it belongs to an individual slide.\nWhen: Use index in the Bibliography field instead of maintaining a second list by hand.",
      el,
    };
  },
});
