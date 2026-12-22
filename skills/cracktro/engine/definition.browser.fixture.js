const { h, create, definition } = CracktroDeck;
const errors = [];
for (const bad of [{ group: "g", senses: ["x"] }, { term: "t", group: "g", senses: [] }, { term: "t", group: "g", senses: [{ text: "" }] }]) {
  try { definition(bad); } catch (e) { errors.push(e.message); }
}
window.definitionErrors = errors;
create({
  slides: [
    { id: "intro", group: "talk", el: h("section", { class: "slide" }, h("h1", {}, "Intro")) },
    definition({
      id: "cracktro",
      group: "talk",
      term: "cracktro",
      pronunciation: "/ˈkræk.trəʊ/",
      partOfSpeech: "noun",
      senses: [
        { label: "computing", text: "A short animated intro that cracking groups added to software they distributed.", example: "The disk opened with a scrolling cracktro." },
        "A talk deck that runs as code, with motion, simulations and live data.",
      ],
      origin: "Blend of crack and intro, 1980s demoscene.",
      seeAlso: ["demo", "intro"],
      reveal: true,
    }),
  ],
});
