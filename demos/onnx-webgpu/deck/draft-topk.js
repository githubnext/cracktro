window.CracktroDeck.slide({
  id: "draft-topk",
  scope: true,
  css: `
    .slide.factory { background-color: var(--paper); }
    .topk-mark {
      transform-box: fill-box; transform-origin: center;
      --cr-tween: opacity .45s ease, transform .45s ease, fill .3s ease;
      transition-delay: calc(var(--i) * 2ms);
    }
    .factory:not([data-beat="0"]) .topk-mark.gone { opacity: .2; transform: scale(.42); }
    .factory:not([data-beat="0"]) .topk-mark.keep { fill: var(--active); transform: scale(1.3); }
    .topk-count { font: 800 112px system-ui, sans-serif; letter-spacing: -.06em; --cr-tween: opacity .3s ease; }
    .topk-count.was { fill: var(--old); }
    .topk-count.now { fill: var(--active); }
    .factory[data-beat="0"] .topk-count.now, .factory:not([data-beat="0"]) .topk-count.was { opacity: 0; }
    .topk-decode { --cr-tween: opacity .4s ease; }
    .factory:not([data-beat="2"]) .topk-decode {
      opacity: 0; visibility: hidden; --cr-tween: opacity .4s ease, visibility 0s linear .4s;
    }
    .topk-decode .rule { stroke: var(--rule); stroke-width: 2; }
    .topk-decode .factory-bar { transform-box: fill-box; transform-origin: left center; }
    .topk-decode .before { fill: var(--dim); opacity: .55; }
    .still .topk-mark, .still .topk-count, .still .topk-decode,
    .motion-off .topk-mark, .motion-off .topk-count, .motion-off .topk-decode { --cr-tween: none !important; }
    .still .topk-decode .factory-bar, .motion-off .topk-decode .factory-bar { animation: none; }
    @media (prefers-reduced-motion: reduce) {
      .topk-mark, .topk-count, .topk-decode { --cr-tween: none !important; }
      .factory[data-beat="2"] .topk-decode .factory-bar { animation: none; }
    }
  `,
  build({ s, scene, diagram, node, wire, flow, label, layer }) {
    const total = 173;
    const cols = 25;
    const pitch = 36;
    const keep = new Set([12, 13]);
    const mergeX = 18 + pitch * 12.5;
    const text = (x, y, value, cls) => label(x, y, value, cls, "start");
    const marks = Array.from({ length: total }, (_, i) => s("rect", {
      x: (i % cols) * pitch + 6, y: 184 + Math.floor(i / cols) * 22, width: 24, height: 14, rx: 2,
      class: `old topk-mark ${keep.has(i) ? "keep" : "gone"}`, style: `--i: ${i}`, "data-cr-chart-mark": "",
    }));
    const rates = [13.49, 13.65];
    const axis = 16;
    const barX = 110;
    const barW = 790;
    const decode = s("g", { class: "topk-decode", "data-cr-chart": "" },
      wire("M0 350H1100", "rule"),
      text(0, 374, "SEPARATE BENCHMARK · DECODE · 32,768-TOKEN PROMPT · 5 RUNS", "small"),
      rates.map((rate, i) => {
        const y = 386 + i * 30;
        return [
          text(0, y + 18, i ? "After" : "Before", "small"),
          s("rect", {
            x: barX, y, width: barW * rate / axis, height: 22, rx: 3,
            class: `factory-bar ${i ? "new" : "before"}`, "data-cr-chart-mark": "",
          }),
          text(barX + barW * rate / axis + 12, y + 19, `${rate.toFixed(2)} tok/s`, "label"),
        ];
      }),
      text(barX, 456, "0", "small"),
      label(barX + barW, 456, `${axis} tok/s`, "small", "end"));
    const art = diagram(
      text(0, 26, "DRAFT LOGITS · 7 ROWS × 248,320 SCORES · K = 16", "small"),
      label(1100, 26, "ONE MARK = ONE GPU DISPATCH", "small", "end"),
      layer(0,
        node(0, 44, 1100, 64),
        label(550, 85, "SORT ALL 248,320 SCORES IN GLOBAL MEMORY"),
        wire(`M${mergeX} 108V176`, "wire warm-wire dash")),
      layer(1,
        [0, 283, 566, 850].map(x => [
          node(x, 44, 250, 64),
          label(x + 125, 72, "LOCAL SHORTLIST"),
          label(x + 125, 98, "2,048-SCORE CHUNK", "small"),
          flow(`M${x + 125} 108C${x + 125} 126 ${mergeX} 116 ${mergeX} 132`, "handoff"),
        ]),
        node(mergeX - 80, 132, 160, 36, "new"),
        label(mergeX, 158, "MERGE", "label ink")),
      s("g", { "data-cr-chart": "" }, marks),
      s("text", { x: 1010, y: 272, class: "topk-count was", "text-anchor": "middle" }, "173"),
      s("text", { x: 1010, y: 272, class: "topk-count now", "text-anchor": "middle" }, "2"),
      label(1010, 316, "DISPATCHES", "small"),
      layer(1, label(1010, 340, "WAS 173", "small")),
      decode);
    const visual = scene({
      index: "05", topic: "Speculative decoding / Draft",
      title: "TopK dispatches fell. Decode barely moved.",
      lead: "The draft model needs a shortlist of likely tokens, not a fully sorted vocabulary.",
      diagram: art,
      diagramLabel: "Above the rule: kernel schematic · marks count dispatches, not time",
      hint: "Rows wider than 2,048 scores were sorted whole in global memory: 173 dispatches for every draft step's TopK.",
      mechanism: "Each workgroup shortlists its chunk in workgroup memory, then one merge keeps the CPU ordering. Same top 16, two dispatches.",
      analogy: "Each sorting bench sends its finalists to the merge desk instead of ranking the whole shipment.",
      metric: "5,194 → 79 μs",
      context: "GPU time of that FP32 TopK node, before and after in one session. The decode bars are a separate model run with unchanged draft acceptance; neither is user latency.",
      benchmark: "PR-reported · Apple M5 Max · node: one session · decode: 5 runs · Dec 2026",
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
