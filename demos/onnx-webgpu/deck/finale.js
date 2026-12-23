window.CracktroDeck.slide({
  id: "finale",
  scope: true,
  build({ h, factory, factoryGraph, scoreEnabled }) {
    const path = "https://github.com/microsoft/onnxruntime/pull/";
    const source = (n, name) => h("a", { href: path + n }, `${name} · #${n}`);
    const station = (label, links) => h("div", { class: "factory-station" }, h("p", { class: "factory-eyebrow" }, label), links);
    const experience = {
      graph: factoryGraph,
      soundtrack: scoreEnabled ? {
        echo: { instrument: "glass", motif: "return", beats: 1.5, everyBars: 10,
          probability: .6, gain: .021, cutoff: 850 },
      } : undefined,
    };
    return { group: "finale", experience, el: h("section", { class: "slide factory" },
      h("p", { class: "factory-eyebrow" }, "Exit the factory  /  Field notes"),
      h("h2", {}, "Fix the cost the user actually waits on"),
      h("p", { class: "factory-lede" }, "Widen the sums, reach the right kernel, or reuse the data. Then measure what the user sees."),
      h("div", { class: "factory-closing" },
        factory(),
        h("div", {}, station("Prefill → Attention and GatedDeltaNet",
          [source(34489, "Widen prefill sums"), source(34613, "Enable chunked prefill"), source(34687, "Keep scan state in vectors")]),
        station("Decode loop → Attention and verification",
          [source(34501, "Share cached keys and values"), source(34589, "Select candidates locally"), source(34719, "Reuse small-batch weights")]))),
      h("p", { class: "factory-side-note" }, "Each PR uses its own baseline. Don’t combine the speedups.")) };
  },
});
