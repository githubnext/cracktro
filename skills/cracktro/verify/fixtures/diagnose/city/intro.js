// A plain slide before the city, so the city's engine is not loaded when the deck opens.
window.CracktroDeck.slide({
  id: "intro",
  build: ({ h }) => ({ el: h("section", { class: "slide fx" }, h("h2", {}, "Before the city")) }),
});
