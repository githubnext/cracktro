window.CracktroDeck.slide({
  id: "int4-verification",
  scope: true,
  build({ h, compare, scene, sideDiagram, node, wire, label }) {
    const rows = Array.from({ length: 8 }, (_, i) => 78 + i * 48);
    const before = sideDiagram(rows.map((y, i) => [
      node(30, y, 130, 30, "old"), label(95, y + 21, "WEIGHTS", "small ink"),
      wire(`M160 ${y + 15}H370`, "wire warm-wire dash"),
      node(370, y, 140, 30), label(440, y + 21, `Row ${i + 1}`, "small"),
    ]));
    const after = sideDiagram([
      node(30, 178, 170, 170, "new"), label(115, 252, "ONE INT4", "label ink"),
      label(115, 280, "BLOCK", "label ink"), label(115, 312, "LOADED ONCE", "small ink"),
      rows.map((y, i) => [
        wire(`M200 263C290 263 290 ${y + 15} 370 ${y + 15}`),
        node(370, y, 140, 30), label(440, y + 21, `Row ${i + 1}`, "small"),
      ]),
    ]);
    const compareEl = h("div", { class: "factory-compare-host" });
    const comparison = compare(compareEl, {
      sides: [
        { id: "before", label: "Before · 8 reads", summary: "Each candidate row reloads its own INT4 weights.", art: before },
        { id: "after", label: "After · 1 read", summary: "One INT4 block is loaded once and reused across all eight candidate rows.", art: after },
      ],
      extra: ["Measured result: verification throughput rises from 20.6 to 41.1 tokens per second."],
    });
    return { group: "draft", ...scene({
      index: "06", topic: "Speculative decoding / Verify",
      title: "Eight rows can share one weight read",
      lead: "The target model verifies candidates together. A tiny batch doesn't need a full-sized matrix tile.",
      diagram: compareEl,
      comparison,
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
