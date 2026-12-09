// Settled defects: a missing image, an image without alt text and a caption that runs off the right edge.
window.CracktroDeck.slide({
  id: "assets",
  css: `
    .as-row { display: flex; gap: 40px; }
    .as-row img { width: 200px; height: 200px; }
    .as-edge { position: absolute; left: 1700px; top: 800px; white-space: nowrap; }
  `,
  build: ({ h }) => ({
    el: h(
      "section",
      { class: "slide fx" },
      h("h2", {}, "Assets"),
      h(
        "div",
        { class: "as-row" },
        h("img", { class: "as-missing", src: "missing-diagram.png", alt: "Architecture diagram" }),
        h("img", { class: "as-noalt", src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10'%3E%3Crect width='10' height='10' fill='%2379c0ff'/%3E%3C/svg%3E" })
      ),
      h("p", { class: "as-edge" }, "Caption past the edge")
    ),
  }),
});
