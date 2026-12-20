window.CracktroDeck.slide({
  id: "clean",
  build: ({ h }) => ({ group: "paper", el: h("section", { class: "slide" }, h("p", {}, "Clear text")) }),
});
window.CracktroDeck.slide({
  id: "muted",
  build: ({ h }) => ({
    group: "paper",
    el: h("section", { class: "slide" }, h("p", { id: "label" }, 'Muted "label"')),
  }),
});
window.CracktroDeck.create({
  themes: { paper: { light: true, base: [246, 248, 250], pattern: "none", glow: 0 } },
  css: `
    .slide p { margin: 140px; color: #1f2328; font: 400 20px sans-serif; }
    #label { color: #59636e; opacity: .65; }
  `,
});
