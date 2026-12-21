window.CracktroDeck.slide({
  id: "prefill-precision",
  scope: true,
  build({ h, s, scene, diagram, node, wire, flow, label, layer }) {
    const cells = (y, start, count, cls) => Array.from({ length: count }, (_, i) => node(start + i * 57, y, 42, 44, cls));
    return { group: "attention", ...scene({
      index: "01", topic: "Attention / Prefill",
      title: "Long prompts need wider sums",
      lead: "Prefill reads the prompt. Rounding can accumulate across thousands of cached tokens.",
      diagram: diagram(
        label(525, 79, "CACHED TOKENS", "small"),
        cells(110, 125, 15, "cell"),
        wire("M147 159v37h797v-37M546 196v57", "trace"),
        layer(0, node(274, 258, 552, 111), label(550, 313, "FP16 ACCUMULATOR"), label(550, 345, "one output row per thread", "small")),
        layer(1,
          flow("M546 251v17"),
          flow("M546 268H330v22", "handoff"), flow("M546 268H762v22", "handoff"),
          node(155, 290, 350, 85, "new"), node(592, 290, 350, 85, "new"),
          label(330, 343, "FP32 · THREAD A", "label ink"), label(767, 343, "FP32 · THREAD B", "label ink"),
          s("path", { d: "M175 398v17h742v-17", class: "trace" }), label(546, 456, "ONE WIDER OUTPUT ROW", "small"))),
      diagramLabel: "Kernel schematic · row split shown for Apple",
      proof: h("figure", { class: "factory-diagram", "data-cr-chart": "" },
        diagram(
          node(230, 27, 220, 56, "new"), node(457, 27, 220, 56, "new"),
          label(340, 62, "FP32 · THREAD A", "small ink"), label(567, 62, "FP32 · THREAD B", "small ink"),
          label(701, 65, "ONE WIDER OUTPUT ROW", "small", "start"),
          label(232, 136, "RELATIVE RMS ERROR VS FP64 REFERENCE", "small", "start"),
          wire("M240 155V405H960", "trace"),
          label(205, 221, "FP16 sum", "label", "end"), label(205, 342, "FP32 sum", "label", "end"),
          s("rect", { x: 240, y: 174, width: 666, height: 75, rx: 5, class: "old factory-bar", "data-cr-chart-mark": "" }),
          s("rect", { x: 240, y: 293, width: 3.6, height: 75, class: "new factory-bar", "data-cr-chart-mark": "" }),
          label(866, 221, "3.7%", "label ink", "end"), label(267, 342, "0.02%", "label", "start"),
          label(240, 444, "0%", "small"), label(960, 444, "4%", "small")),
        h("figcaption", {}, "Measured comparison · lower is better")),
      hint: "Scores, softmax state and output sums were accumulated in half precision on the shared-memory path.",
      mechanism: "Use FP32 sums. On Apple, two threads share the output row so the wider values fit in registers.",
      analogy: "Two workers share a wide measuring tray: each holds part of the same output row.",
      metric: "3.7% → 0.02%",
      context: "Relative RMS error at 32,256 past tokens, 64 new tokens and head size 256. Some devices still use FP16 output sums for wider heads.",
      benchmark: "PR-reported · Apple M5 Max · FP64 reference · Dec 2026",
      sourceButton: CracktroDeck.evidence({
        kind: "pull", title: "Paged prefill accuracy benchmark", file: "microsoft/onnxruntime #34489", first: 21,
        lines: ["| Apple M5 Max | 256 | 64 | 3.7% | 0.02% | 51.1 ms | 23.8 ms | 2.1x |"],
        note: "The table also reports a timing regression for RTX 5080 at head size 256 and 64 new tokens.",
        href: "https://github.com/microsoft/onnxruntime/pull/34489",
      }),
    }) };
  },
});
