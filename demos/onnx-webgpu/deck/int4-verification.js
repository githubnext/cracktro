window.CracktroDeck.slide({
  id: "int4-verification",
  scope: true,
  build({ scene, diagram, node, wire, flow, label, layer }) {
    const rows = Array.from({ length: 8 }, (_, i) => 70 + i * 48);
    return { group: "draft", ...scene({
      index: "06", topic: "Speculative decoding / Verify",
      title: "Eight rows can share one weight read",
      lead: "The target model verifies candidates together. A tiny batch doesn't need a full-sized matrix tile.",
      diagram: diagram(
        rows.map(y => [node(807, y, 177, 32), label(895, y + 23, `Row ${(y - 70) / 48 + 1}`, "small")]),
        layer(0, rows.map(y => [
          node(122, y, 151, 32, "old"), label(197, y + 23, "WEIGHTS", "small ink"), wire(`M273 ${y + 16}H807`, "wire dash"),
        ])),
        layer(1, node(122, 171, 271, 169, "new"), label(258, 243, "ONE INT4 BLOCK", "label ink"),
          label(258, 274, "LOADED ONCE", "small ink"), flow("M393 255H570"),
          rows.map(y => flow(`M570 255C689 255 689 ${y + 16} 807 ${y + 16}`, "handoff")))),
      diagramLabel: "Kernel schematic · one weight block reused by eight rows",
      hint: "Prior kernels either padded the tiny batch to a larger tile or re-read each weight block per row.",
      mechanism: "Reuse each INT4 weight block across 2–8 rows for block size 32. One row and other ineligible shapes keep existing kernels.",
      analogy: "Fetch one stencil and share it across the inspection benches. The weight block is the stencil, not the workpiece.",
      metric: "20.6 → 41.1 tok/s",
      context: "32K prompt. One eight-row verification step's INT4 matmuls took 159.6 → 53.9 ms, excluding lm_head.",
      benchmark: "PR-reported · Apple M5 Max · Qwen3.8-27B INT4 + DFlash2 · 5 runs · Dec 2026",
      sourceButton: CracktroDeck.evidence({
        kind: "pull", title: "Small-batch INT4 benchmark", file: "microsoft/onnxruntime #34719", first: 12,
        lines: ["| 32,768 | 20.6 tok/s | 41.1 tok/s | 1.99x |"],
        note: "All generated tokens matched main. The 4K result uses this PR's own baseline, not the baseline of any other PR.",
        href: "https://github.com/microsoft/onnxruntime/pull/34719",
      }),
    }) };
  },
});
