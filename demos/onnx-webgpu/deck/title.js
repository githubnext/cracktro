window.CracktroDeck.slide({
  id: "title",
  scope: true,
  build({ h, factory }) {
    return { group: "intro", el: h("section", { class: "slide factory factory-cover" },
      h("div", {},
        h("p", { class: "factory-eyebrow" }, "ONNX Runtime  /  WebGPU  /  December 2026"),
        h("h1", {}, "Inside the", h("br"), "token factory"),
        h("p", { class: "factory-lede" }, "Read the prompt once. Generate in rounds. Six WebGPU changes protect accuracy and cut repeated work."),
        h("p", { class: "factory-key factory-kicker" }, "→  Follow a token through the GPU")),
      factory()) };
  },
});
