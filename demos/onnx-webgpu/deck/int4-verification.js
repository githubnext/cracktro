window.CracktroDeck.slide({
  id: "int4-verification",
  scope: true,
  build({ scene, diagram, compare, rail, node, wire, label }) {
    const rows = Array.from({ length: 8 }, (_, i) => 78 + i * 48);
    return { group: "draft", ...scene({
      index: "06", topic: "Speculative decoding / Verify",
      title: "Eight rows can share one weight read",
      lead: "The target model verifies candidates together. A tiny batch doesn't need a full-sized matrix tile.",
      diagram: diagram(compare(
        { title: "8 READS", art: rows.map((y, i) => [
          node(30, y, 130, 30, "old"), label(95, y + 21, "WEIGHTS", "small ink"),
          wire(`M160 ${y + 15}H370`, "wire warm-wire dash"),
          node(370, y, 140, 30), label(440, y + 21, `Row ${i + 1}`, "small")]) },
        { title: "1 READ", art: [
          node(590, 178, 170, 170, "new"), label(675, 252, "ONE INT4", "label ink"), label(675, 280, "BLOCK", "label ink"),
          label(675, 312, "LOADED ONCE", "small ink"),
          rows.map((y, i) => [
            rail(`M760 263C850 263 850 ${y + 15} 930 ${y + 15}`),
            node(930, y, 140, 30), label(1000, y + 21, `Row ${i + 1}`, "small")])] })),
      diagramLabel: "Kernel schematic · same eight rows, before and after",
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
