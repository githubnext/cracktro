window.CracktroDeck.slide({
  id: "bottleneck",
  css: `
    .shift.editorial { display: grid; grid-template-columns: 660px 700px; gap: 60px; align-items: center; }
    .shift.editorial h1 { font-size: 104px; margin: 52px 0; }
    .shift.editorial p + p { margin-top: 30px; }
    .shift.editorial figure { margin: 0; }
    .shift.editorial figcaption { margin-top: 16px; font: 24px/1.3 Georgia, serif; font-style: italic; }
  `,
  build({ h }) {
    const detail = window.CracktroDeck.image("depot", {
      width: 700, height: 612, fit: "cover", focal: [.74, .65],
    });
    const el = h("section", { class: "slide shift editorial" },
      h("article", {},
        h("header", {}, "The decision  /  02"),
        h("h1", {}, "Nine parcels.", h("br"), h("strong", {}, "One bay.")),
        h("p", {}, "A batch arrives all at once. Two more people can help sort it."),
        h("p", {}, "But only one parcel at a time can go through the loading bay.")),
      h("figure", {}, detail, h("figcaption", {}, "An imagined depot, in folded paper.")));
    return { el, group: "light" };
  },
});
