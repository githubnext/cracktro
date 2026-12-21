window.CracktroDeck.slide({
  id: "chunk-scan",
  scope: true,
  build({ h, s, scene, diagram, node, wire, flow, label, layer }) {
    const comparison = (x, title, scale, bars) => [
      label(x, 80, title, "label", "start"),
      label(x, 113, scale, "small", "start"),
      wire(`M${x} 149v247`, "trace"),
      bars.map(([value, n], i) => {
        const y = 168 + i * 106;
        const cls = i ? "new" : "old";
        return [
          s("rect", { x, y, width: n, height: 69, rx: 5, class: `${cls} factory-bar`, "data-cr-chart-mark": "" }),
          label(x + 14, y + 42, value, "small ink", "start"),
        ];
      }),
    ];
    return { group: "recurrence", ...scene({
      index: "04", topic: "GatedDeltaNet / Kernel",
      title: "Fixed vectors cut the time spent scanning",
      lead: "Once chunking is on, the scan is the expensive stage. How the state row is stored matters.",
      diagram: diagram(
        label(36, 82, "STATE ROW / BEFORE", "small", "start"),
        node(34, 160, 477, 208), label(274, 320, "DYNAMICALLY INDEXED ARRAY", "small"),
        Array.from({ length: 7 }, (_, i) => node(54 + i * 62, 198, 50, 68, i === 4 ? "old" : "cell")),
        wire("M332 194v-73h124", "wire dash warm-wire"), label(458, 127, "i", "small", "start"),
        layer(1,
          label(642, 82, "STATE ROW / AFTER", "small", "start"),
          flow("M511 264h72"),
          flow("M583 264V166h42", "handoff"), flow("M583 264v97h42", "handoff"),
          [166, 361].map((y, r) => [
            label(645, y - 58, `THREAD ${r ? "B" : "A"} / FIXED LOOP`, "small", "start"),
            [626, 771, 916].map(x => [node(x, y - 38, 129, 76, "new"), label(x + 64, y + 9, "vec4", "label ink")]),
          ]))),
      diagramLabel: "Kernel schematic · two-thread subgroup layout",
      proof: h("figure", { class: "factory-diagram" },
        s("svg", { viewBox: "0 0 1100 475", "aria-hidden": "true", focusable: "false" },
          s("g", { transform: "translate(0 70) scale(1 .82)" },
            s("g", { "data-cr-chart": "" }, comparison(55, "CHUNKSCAN GPU TIME", "512 TOKENS PER CALL / 0–3 MS",
            [["2.47 ms", 395.2], ["0.67 ms", 107.2]])),
            s("g", { "data-cr-chart": "" }, comparison(565, "TIME TO FIRST TOKEN", "32K PROMPT / 0–160 S",
              [["156.5 s", 469.5], ["150.9 s", 452.7]]))),
          [55, 170, 285].map(x => [node(x, 21, 100, 54, "new"), label(x + 50, 55, "vec4", "small ink")]),
          wire("M105 75v32H55"), label(410, 56, "FIXED VECTOR STATE", "small", "start"),
          label(550, 431, "ORANGE: BEFORE     ·     BLUE: AFTER", "small")),
        h("figcaption", {}, "Two measurements · independent scales, both start at zero")),
      hint: "Threads kept a state row in an array indexed by loops with bounds supplied at dispatch.",
      mechanism: "Keep the row in vec4 registers with fixed-size loops. A workgroup handles 64 value rows.",
      analogy: "Keep four-slot trays at each bench instead of reaching to different positions on a shared shelf.",
      metric: "2.47 → 0.67 ms",
      context: "ChunkScan GPU time at 512 tokens per call. At 32K, time to first token was 156.5 → 150.9 s with default chunking already enabled.",
      benchmark: "PR-reported · Apple M5 Max · 48 value heads, head size 128 · 5 runs · Dec 2026",
      sourceButton: CracktroDeck.evidence({
        kind: "pull", title: "ChunkScan benchmark", file: "microsoft/onnxruntime #34687", first: 12,
        lines: ["| 512 | 2.47 ms | 0.67 ms | 3.7x | 2.82 ms | 1.01 ms | 2.8x |"],
        note: "At 32K, the model's time to first token moved from 156.5 to 150.9 s. Both builds already included default chunking and PR #34521.",
        href: "https://github.com/microsoft/onnxruntime/pull/34687",
      }),
    }) };
  },
});
