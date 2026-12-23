const { h, create, definition } = CracktroDeck;
const errors = [];
for (const bad of [{ group: "g", senses: ["x"] }, { term: "t", group: "g", senses: [] }, { term: "t", group: "g", senses: [{ text: "" }] }]) {
  try { definition(bad); } catch (e) { errors.push(e.message); }
}
window.definitionErrors = errors;
const acronymErrors = [];
const ci = { term: "CI", expansion: "Continuous integration", text: "Automated checks run whenever code changes." };
for (const key of Object.keys(ci)) {
  try { CracktroDeck.acronym({ ...ci, [key]: " " }); } catch (e) { acronymErrors.push(e.message); }
}
window.acronymErrors = acronymErrors;
create({
  css: ".acronym-intro { padding: 160px 220px; font-size: 48px; }",
  slides: ({ acronym }) => [
    { id: "intro", group: "talk", el: h("section", { class: "slide acronym-intro" },
      h("h1", {}, "Intro"),
      h("p", {}, acronym(ci), " catches problems early. CI gives fast feedback."),
      CracktroDeck.evidence({ kind: "issue", title: "Example issue", href: "https://github.com/example/deck/issues/1", first: 1, lines: ["Example"] }),
    ) },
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
