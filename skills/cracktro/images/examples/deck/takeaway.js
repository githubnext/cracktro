window.CracktroDeck.slide({
  id: "takeaway",
  css: `
    .shift.close { background: var(--ink); color: var(--paper); padding-top: 150px; }
    .shift.close header, .shift.close strong { color: #ff9474; }
    .shift.close h1 { font-size: 132px; margin: 62px 0; }
    .shift.close p { max-width: 1040px; }
  `,
  build({ h }) {
    const el = h("section", { class: "slide shift close" },
      h("header", {}, "Six seconds in  /  06"),
      h("h1", {}, "The queue moved.", h("br"), h("strong", {}, "Two parcels shipped.")),
      h("p", {}, "With either crew, the bay loads one parcel every two seconds. What would you change there?"));
    return { el, group: "dark" };
  },
});
