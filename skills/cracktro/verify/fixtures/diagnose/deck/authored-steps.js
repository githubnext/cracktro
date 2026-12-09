// Control: reveal() steps described by authored Steps (deck.js captions.steps, as generated from slides.md).
window.CracktroDeck.slide({
  id: "authored-steps",
  css: `.au-list { display: grid; gap: 24px; }`,
  build: ({ h, reveal }) => {
    const el = h("section", { class: "slide fx" }, h("h2", {}, "Authored steps"), h("div", { class: "au-list" }, ...["Alpha", "Beta"].map((t, i) => h("div", { "data-step": i + 1 }, t))));
    return { el, ...reveal(el, 2) };
  },
});
