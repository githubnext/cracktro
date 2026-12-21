window.CracktroDeck.slide({
  id: "draft-topk",
  scope: true,
  build({ h, compare, scene, sideDiagram, node, wire, label }) {
    const before = sideDiagram([
      label(270, 98, "DRAFT MODEL LOGITS", "small"),
      node(30, 118, 480, 150), label(270, 186, "SORT THE WHOLE ROW"),
      label(270, 220, "IN GLOBAL MEMORY", "small"),
      wire("M270 268v76", "wire warm-wire dash"),
      node(150, 344, 240, 72, "old"), label(270, 388, "TOP CANDIDATES", "label ink"),
    ]);
    const after = sideDiagram([
      label(270, 98, "DRAFT MODEL LOGITS", "small"),
      [90, 210, 330, 450].map(x => [
        node(x - 55, 118, 110, 100), label(x, 160, "Local", "small"), label(x, 186, "TopK", "small"),
        wire(`M${x} 218L270 344`), node(x - 15, 224, 30, 30, "new"),
      ]),
      node(140, 344, 260, 72, "new"), label(270, 388, "MERGE CANDIDATES", "label ink"),
    ]);
    const compareEl = h("div", { class: "factory-compare-host" });
    const comparison = compare(compareEl, {
      sides: [
        { id: "before", label: "Before · global sort", summary: "The original path sorts every element in global memory.", art: before },
        { id: "after", label: "After · local select and merge", summary: "Workgroups select local candidates, then merge only the shortlists.", art: after },
      ],
      extra: ["Measured result: TopK drops from 173 GPU dispatches to 2."],
    });
    return { group: "draft", ...scene({
      index: "05", topic: "Speculative decoding / Draft",
      title: "TopK does far less work; decode barely moves",
      lead: "The draft model proposes tokens. TopK needs only the strongest candidates, not a fully sorted vocabulary.",
      diagram: compareEl,
      comparison,
      diagramLabel: "Kernel schematic · one row, before and after · four sample workgroups",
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
