window.CracktroDeck.slide({
  id: "draft-topk",
  scope: true,
  css: `
    .slide.factory { background-color: var(--paper); }
    .factory[data-beat="2"] .topk-rate-after {
      animation-name: topk-rate-in;
    }
    @keyframes topk-rate-in { from { transform: scaleX(var(--rate-before)); } to { transform: scaleX(1); } }
    .still .topk-proof .factory-bar, .motion-off .topk-proof .factory-bar { animation: none; }
    @media (prefers-reduced-motion: reduce) {
      .factory[data-beat="2"] .topk-proof .factory-bar { animation: none; }
    }
  `,
  build({ h, s, scene, diagram, node, wire, flow, label, layer }) {
    const dispatches = [173, 2];
    const rates = [13.49, 13.65];
    const left = 170;
    const width = 758;
    const scale = 16;
    const text = (x, y, value, cls) => label(x, y, value, cls, "start");
    const rows = (y, values, mark) => values.map((value, i) => {
      const top = y + i * 59;
      return [
        text(32, top + 26, i ? "After" : "Before", "label"),
        s("rect", { x: left, y: top, width, height: 36, rx: 4, class: "cell" }),
        mark(value, top, i),
        text(956, top + 26, String(value), "label"),
      ];
    });
    const proof = h("figure", { class: "factory-diagram topk-proof" },
      diagram(
        wire("M32 235h1036", "trace"),
        s("g", { "data-cr-chart": "" },
          text(32, 46, "TOPK BENCHMARK DISPATCHES", "label"),
          label(1068, 46, "ONE TICK = ONE DISPATCH", "small", "end"),
          rows(81, dispatches, (count, y, after) => s("g", after
            ? { class: "factory-bar", "data-cr-chart-mark": "" }
            : { "data-cr-chart-mark": "" },
          Array.from({ length: count }, (_, j) => s("rect", {
            x: left + j * width / dispatches[0], y, width: 3, height: 36, class: after ? "new" : "old",
          }))))),
        s("g", { "data-cr-chart": "" },
          text(32, 281, "END-TO-END DECODE", "label"),
          label(1068, 281, "TOKENS PER SECOND", "small", "end"),
          rows(316, rates, (rate, y, after) => s("rect", {
            x: left, y, width: width * rate / scale, height: 36, rx: 4,
            class: after ? "new factory-bar topk-rate-after" : "old",
            ...(after ? { style: `--rate-before: ${rates[0] / rate}` } : {}),
            "data-cr-chart-mark": "",
          })),
          text(left, 445, "0", "small"),
          label(left + width, 445, String(scale), "small", "end"))),
      h("figcaption", {}, "Separate scales; the decode bars start at zero."));
    const visual = scene({
      index: "05", topic: "Speculative decoding / Draft",
      title: "TopK dispatches fell. Decode barely moved.",
      lead: "The draft model needs a shortlist of likely tokens, not a fully sorted vocabulary.",
      diagram: diagram(
        text(40, 42, "ONE ROW OF DRAFT MODEL LOGITS", "small"),
        node(384, 339, 332, 74, "new"),
        layer(0,
          node(40, 70, 1020, 100),
          label(550, 130, "SORT THE WHOLE ROW IN GLOBAL MEMORY"),
          wire("M550 170v169", "wire warm-wire dash"),
          label(550, 385, "TOP CANDIDATES", "label ink")),
        layer(1,
          [40, 304, 568, 832].map(x => [
            node(x, 70, 228, 100), label(x + 114, 118, "LOCAL TOPK"),
            label(x + 114, 147, "2,048-ELEMENT CHUNK", "small"),
            flow(`M${x + 114} 170v55`),
            [x + 79, x + 104, x + 129].map(cx => node(cx, 217, 20, 20, "new")),
            flow(`M${x + 114} 237v34L550 339`, "handoff"),
          ]),
          label(550, 385, "MERGE THE SHORTLISTS", "label ink"))),
      diagramLabel: "Kernel schematic · four example workgroups, not a timing model",
      proof,
      hint: "The wide-row path sorted every score in global memory just to keep the top candidates.",
      mechanism: "Each workgroup finds its best candidates locally. The kernel merges their shortlists and preserves CPU ordering.",
      analogy: "Each sorting bench sends its finalists to the merge desk instead of ranking the whole shipment.",
      metric: "13.49 → 13.65 tok/s",
      context: "Decode at 32,768 prompt tokens, with unchanged draft acceptance. Separately, FP32 TopK on 7 × 248,320 logits (K = 16) took 5,194 → 79 μs.",
      benchmark: "PR-reported · Apple M5 Max · decode: 5 runs · Dec 2026",
      sourceButton: CracktroDeck.evidence({
        kind: "pull", title: "TopK node and end-to-end decode benchmarks", file: "microsoft/onnxruntime #34589", first: 14,
        lines: ["| Apple M5 Max | 5,194 µs | 79 µs | 65.6x |"],
        note: "The node result is not the model speedup; the end-to-end run averaged five trials with the same draft acceptance.",
        href: "https://github.com/microsoft/onnxruntime/pull/34589",
      }),
    });
    return {
      group: "draft",
      ...visual,
      experience: { ...visual.experience, soundtrack: false },
      notes: "What: Replace the full sort with workgroup shortlists and a merge.\nWhy: The operator needs two dispatches instead of 173, but decode throughput barely changes.\nWhen: This is the PR's M5 Max snapshot, not a measurement of user latency.",
    };
  },
});
