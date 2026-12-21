window.CracktroDeck.slide({
  id: "draft-topk",
  scope: true,
  build({ h, s, scene, diagram, node, wire, flow, label, layer }) {
    return { group: "draft", ...scene({
      index: "05", topic: "Speculative decoding / Draft",
      title: "TopK does far less work; decode barely moves",
      lead: "The draft model proposes tokens. TopK needs only the strongest candidates, not a fully sorted vocabulary.",
      diagram: diagram(
        label(550, 64, "DRAFT MODEL LOGITS", "small"),
        layer(0,
          node(77, 102, 946, 167), label(550, 194, "SORT THE WHOLE ROW IN GLOBAL MEMORY"),
          wire("M550 269v77", "wire dash"), node(417, 346, 266, 72, "old"), label(550, 391, "TOP CANDIDATES", "label ink")),
        layer(1, [188, 428, 668, 908].map(x => [
          node(x - 100, 104, 200, 101), label(x, 162, "Local TopK"),
          flow(`M${x} 205v23`), flow(`M${x} 236L550 312`, "handoff"), node(x - 17, 211, 34, 34, "new"),
        ]), node(417, 312, 266, 105, "new"), label(550, 372, "MERGE CANDIDATES", "label ink"))),
      diagramLabel: "Kernel schematic · four sample workgroups",
      proof: h("figure", { class: "factory-diagram", "data-cr-chart": "" },
        diagram(
          label(64, 69, "FULL SORT / 173 DISPATCHES", "label", "start"),
          label(752, 69, "LOCAL + MERGE / 2", "label", "start"),
          wire("M685 115v298", "trace dash"),
          s("g", { class: "factory-bar", "data-cr-chart-mark": "" },
            Array.from({ length: 173 }, (_, i) =>
              s("rect", { x: 64 + (i % 20) * 29, y: 123 + Math.floor(i / 20) * 32, width: 20, height: 22, rx: 4, class: "old" }))),
          s("g", { class: "factory-bar", "data-cr-chart-mark": "" },
            [752, 781].map(x => s("rect", { x, y: 123, width: 20, height: 22, rx: 4, class: "new" }))),
          label(752, 204, "SELECT  →  MERGE", "small", "start")),
        h("figcaption", {}, "Reported dispatch count · one tile per GPU dispatch")),
      hint: "For wide rows, the original path sorted every element in global memory.",
      mechanism: "Select from 2,048-element chunks in workgroup memory. Merge candidates and preserve CPU ordering.",
      analogy: "Each sorting bench sends only its shortlist to the merge desk. No one ranks the whole shipment.",
      metric: "13.49 → 13.65 tok/s",
      context: "End-to-end at 32K. Within TopK: 173 → 2 dispatches and 5,194 → 79 μs for the FP32 node on 7 × 248,320 logits, K = 16.",
      benchmark: "PR-reported · Apple M5 Max · decode: 5 runs · Dec 2026",
      sourceButton: CracktroDeck.evidence({
        kind: "pull", title: "TopK node and end-to-end decode benchmarks", file: "microsoft/onnxruntime #34589", first: 14,
        lines: ["| Apple M5 Max | 5,194 µs | 79 µs | 65.6x |"],
        note: "The node result is not the model speedup; the end-to-end run averaged five trials with the same draft acceptance.",
        href: "https://github.com/microsoft/onnxruntime/pull/34589",
      }),
    }) };
  },
});
