// Control: nothing here is a defect. An entrance slides a card in from off stage (intentional, mid-animation only),
// text sits on its own painted card (intended overlap), reveal() dims future items (intended) and a tight
// overflow:hidden box fits its text exactly (the font's content area pokes out, its glyphs do not).
window.CracktroDeck.slide({
  id: "clean",
  css: `
    .cl-card { position: absolute; left: 140px; top: 300px; width: 700px; padding: 30px; border-radius: 16px; background: #161b22; }
    .cl-in { animation: cl-slide .5s ease-out both; }
    @keyframes cl-slide { from { transform: translateX(-1200px); } to { transform: none; } }
    .cl-fit { position: absolute; left: 140px; top: 700px; width: 700px; overflow: hidden; border: 2px solid #8b949e; background: var(--surface); color: light-dark(#1f2328, #e6edf3); }
    .cl-fit p { margin: 0; font-size: 40px; line-height: 1; }
    .cl-list { position: absolute; left: 1000px; top: 300px; display: grid; gap: 24px; }
  `,
  build: ({ h, reveal }) => {
    const el = h(
      "section",
      { class: "slide fx" },
      h("h2", {}, "Clean slide"),
      h("div", { class: "cl-card cl-in" }, h("p", {}, "Text on its own card")),
      h("div", { class: "cl-fit" }, h("p", {}, "Fits its tight window")),
      h("div", { class: "cl-list" }, ...["Idea one", "Idea two", "Idea three"].map((t, i) => h("div", { "data-step": i }, t)))
    );
    return { el, ...reveal(el, 2) };
  },
});
