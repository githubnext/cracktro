window.CracktroDeck.slide({
  id: "decode-attention",
  scope: true,
  build({ h, s, scene, diagram, node, wire, flow, label, layer }) {
    const outlets = [168, 265, 362];
    const stack = (x, y, cls) => [0, 1, 2].map(n => node(x + n * 9, y - n * 8, 77, 43, cls));
    return { group: "attention", ...scene({
      index: "02", topic: "Attention / Decode",
      title: "Read the KV cache once for the group",
      lead: "Decode turns the prompt into an answer. Repeated cache reads get expensive as context grows.",
      diagram: diagram(
        label(186, 88, "BEFORE / REPEAT", "small"), label(808, 88, "AFTER / REUSE", "small"),
        wire("M548 100v310", "trace dash"),
        label(142, 118, "REPEATED PAGE READS", "small"),
        outlets.map((y, i) => [
          s("g", { transform: `translate(8 ${y - 168}) scale(1.35 1)` }, stack(0, 148, "old")),
          wire(`M144 ${y}H347`, "wire dash warm-wire"),
          node(347, y - 26, 132, 52), label(413, y + 8, `Query ${i + 1}`, "small"),
        ]),
        layer(1, label(645, 192, "KV PAGES", "small"), stack(599, 245, "new"),
          flow("M702 265h76"), node(778, 234, 117, 62, "new"), label(836, 271, "One tile", "small ink"),
          outlets.map((y, i) => [
            flow(`M895 265C928 265 933 ${y} 958 ${y}`, "handoff"),
            node(958, y - 26, 132, 52), label(1024, y + 8, `Query ${i + 1}`, "small"),
          ]))),
      diagramLabel: "Kernel schematic · sample queries sharing a KV head",
      proof: h("figure", { class: "factory-diagram", "data-cr-chart": "" },
        diagram(
          stack(190, 62, "old"), stack(303, 62, "old"), stack(416, 62, "old"),
          wire("M523 49h80m-18-11 18 11-18 11"), stack(639, 62, "new"),
          label(62, 134, "32K PROMPT / DECODE THROUGHPUT", "small", "start"),
          wire("M174 162v247h900", "trace"),
          label(146, 227, "Before", "label", "end"), label(146, 347, "After", "label", "end"),
          s("rect", { x: 174, y: 180, width: 486, height: 74, rx: 5, class: "old factory-bar", "data-cr-chart-mark": "" }),
          s("rect", { x: 174, y: 299, width: 806.4, height: 74, rx: 5, class: "new factory-bar", "data-cr-chart-mark": "" }),
          label(631, 227, "13.5", "label ink", "end"), label(953, 347, "22.4 tok/s", "label ink", "end"),
          label(174, 446, "0", "small"), label(1074, 446, "25 tok/s", "small", "end")),
        h("figcaption", {}, "PR-reported 32K case · higher is better")),
      hint: "Each query head and new token read the same cached keys and values again.",
      mechanism: "On eligible Apple shapes, 8×8×8 subgroup matrices process query heads and new tokens together.",
      analogy: "Bring one binder from the stockroom to a shared bench instead of sending each worker back for it.",
      metric: "13.5 → 22.4 tok/s",
      context: "32K prompt. All 128 generated tokens matched main in the reported case. At 4K the five prompts varied in throughput.",
      benchmark: "PR-reported · Apple M5 Max · Qwen3.8-27B INT4 + DFlash2 · Dec 2026",
      sourceButton: CracktroDeck.evidence({
        kind: "pull", title: "Paged decode benchmark and eligibility", file: "microsoft/onnxruntime #34501", first: 14,
        lines: ["| 32,768 | 13.5 tok/s | 22.4 tok/s | 1.66x |"],
        note: "The Apple fast path covers FP16 at batch 1, up to 8 new tokens (16 with a local window). The 4K result averaged five prompts.",
        href: "https://github.com/microsoft/onnxruntime/pull/34501",
      }),
    }) };
  },
});
