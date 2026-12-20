window.CracktroDeck.slide({
  id: "bibliography",
  css: `
    .ct.ct-bibliography { padding: 60px 90px 100px; gap: 24px; grid-template-rows: auto minmax(0, 1fr); }
    .ct-bibliography header { display: flex; align-items: center; gap: 30px; }
    .ct-bibliography [data-bibliography-index] { max-height: none; }
    .ct-bibliography .cr-bib-index { font-size: 32px; }
  `,
  build: ({ h }) => {
    const el = h("section", { class: "slide ct cite ct-bibliography" },
      h("header", {}, h("h2", {}, "Bibliography"),
        h("nav", { "data-bibliography-downloads": "", "aria-label": "Citation downloads" })),
      h("div", { "data-bibliography-index": "" }));
    return {
      id: "bibliography",
      group: "cite",
      notes: "What: The generated bibliography lists the works cited in this deck.\nWhy: Each work has a single record, while the reason for citing it belongs to an individual slide.\nWhen: Use index in the Bibliography field instead of maintaining a second list by hand.",
      el,
    };
  },
});
