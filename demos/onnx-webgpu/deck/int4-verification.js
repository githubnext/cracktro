window.CracktroDeck.slide({
  id: "int4-verification",
  scope: true,
  css: `
    .factory.int4-verification { background: var(--paper); }
    .int4-workbench .cr-compare { grid-template-columns: minmax(0, 3fr) minmax(0, 1fr); }
    .int4-workbench .cr-compare-art svg { width: 100%; height: 420px; }
    .int4-workbench .cr-compare-side > .cr-live { display: none; }
    .int4-workbench [data-compare-id="after"] { order: -1; }
    .factory svg .int4-cell { transition: fill .6s ease .3s; }
    .factory svg .int4-copy {
      transform: translate(0, 0); opacity: 1;
      transition: transform .8s cubic-bezier(.5,0,.2,1), opacity .3s ease .7s;
    }
    .factory svg .int4-read {
      d: var(--separate); fill: none; stroke: var(--old); stroke-width: 5; stroke-linecap: round;
      transition: d .8s cubic-bezier(.5,0,.2,1), stroke .6s ease;
    }
    .factory svg .int4-beam {
      d: var(--separate); fill: none; stroke: var(--old); stroke-width: 4; stroke-dasharray: 10 9;
      transition: d .8s cubic-bezier(.5,0,.2,1) .25s, stroke .6s ease .25s, stroke-dasharray .6s ease .25s, stroke-width .6s ease .25s;
    }
    .factory svg .int4-stamp { opacity: .35; transition: opacity .4s ease .8s; }
    .factory svg .int4-count-after { opacity: 0; }
    .factory svg .int4-count-after, .factory svg .int4-count-before { transition: opacity .35s ease .45s; }
    .factory svg .int4-copy[data-kept] { transform-box: fill-box; transform-origin: center; }
    .int4-workbench [data-compare-step]:not([data-compare-step="0"]) .int4-copy { transform: translate(0, var(--merge)); }
    .int4-workbench [data-compare-step]:not([data-compare-step="0"]) .int4-copy[data-kept] { transform: translate(0, var(--merge)) scale(1.3); }
    .int4-workbench [data-compare-step]:not([data-compare-step="0"]) .int4-copy:not([data-kept]) { opacity: 0; }
    .int4-workbench [data-compare-step]:not([data-compare-step="0"]) .int4-cell { fill: var(--active); }
    .int4-workbench [data-compare-step]:not([data-compare-step="0"]) .int4-read { d: var(--shared); stroke: var(--active); }
    .int4-workbench [data-compare-step]:not([data-compare-step="0"]) .int4-beam {
      d: var(--shared); stroke: var(--active); stroke-dasharray: 10 0; stroke-width: 6;
    }
    .int4-workbench [data-compare-step]:not([data-compare-step="0"]) .int4-stamp { opacity: 1; }
    .int4-workbench [data-compare-step]:not([data-compare-step="0"]) .int4-count-before { opacity: 0; }
    .int4-workbench [data-compare-step]:not([data-compare-step="0"]) .int4-count-after { opacity: 1; }
    .factory svg .int4-bar { transform-box: fill-box; transform-origin: center bottom; }
    .factory svg .int4-bar-after { transform: scaleY(0); transition: transform .8s cubic-bezier(.15,.55,.18,1); }
    .factory svg .int4-bar-after-label { opacity: 0; transition: opacity .3s ease .6s; }
    .int4-workbench [data-compare-step="2"] .int4-bar-after { transform: scaleY(1); }
    .int4-workbench [data-compare-step="2"] .int4-bar-after-label { opacity: 1; }
    .factory svg .int4-big { font: 700 34px system-ui, sans-serif; fill: var(--ink); }
    .factory svg .int4-tag { font: 650 22px ui-monospace, monospace; letter-spacing: .04em; }
    .factory svg .int4-tag.old { fill: var(--old); }
    .factory svg .int4-tag.new { fill: var(--active); }
    .factory.still *, .still .int4-workbench *, .motion-off .int4-workbench *, .int4-workbench .cr-still * {
      transition: none !important;
    }
    @media (prefers-reduced-motion: reduce) { .int4-workbench * { transition: none !important; } }
  `,
  build({ h, s, compare, scene, node, label }) {
    const rows = Array.from({ length: 8 }, (_, i) => 74 + i * 48);
    const center = (rows[0] + rows.at(-1)) / 2;
    const kept = 3;
    const pattern = [3, 9, 14, 6, 1, 11, 8, 15, 12, 4, 7, 13, 2, 10, 5, 0];
    const shade = v => (0.3 + v / 15 * 0.7).toFixed(2);
    const block = (x, y, size = 15, gap = 3) => pattern.map((v, i) => s("rect", {
      class: "int4-cell old", x: x + (i % 8) * (size + gap), y: y + Math.floor(i / 8) * (size + gap),
      width: size, height: size, rx: 3, "fill-opacity": shade(v),
    }));
    const svg = (width, ...content) =>
      s("svg", { viewBox: `0 0 ${width} 475`, "aria-hidden": "true", focusable: "false" }, content);
    const copyX = 128, copyW = 8 * 18 - 3, copyEnd = copyX + copyW + 12;
    const workbench = svg(860,
      label(52, 32, "MEMORY", "small"),
      node(26, 50, 52, 380, "cell"),
      label(200, 32, "SAME INT4 BLOCK", "small"),
      label(722, 32, "VERIFICATION ROWS", "small"),
      rows.map(y => s("path", {
        class: "int4-read",
        style: `--separate: path("M78 ${y} L${copyX - 8} ${y}"); --shared: path("M78 ${center} L${copyX - 8} ${center}")`,
      })),
      rows.map(y => s("path", {
        class: "int4-beam",
        style: `--separate: path("M${copyEnd} ${y} C440 ${y} 500 ${y} 612 ${y}"); --shared: path("M${copyEnd + 20} ${center} C430 ${center} 470 ${y} 612 ${y}")`,
      })),
      rows.map((y, i) => s("g", {
        class: "int4-copy", style: `--merge: ${center - y}px`, ...(i === kept ? { "data-kept": "" } : {}),
      }, node(copyX - 8, y - 23, copyW + 16, 46, "cell"), block(copyX, y - 15))),
      rows.map((y, i) => [
        node(612, y - 20, 222, 40),
        label(632, y + 7, `Row ${i + 1}`, "small", "start"),
        s("g", { class: "int4-stamp" }, pattern.slice(0, 8).map((v, k) => s("rect", {
          x: 722 + k * 13, y: y - 6, width: 10, height: 12, rx: 2, class: "new", "fill-opacity": shade(v),
        }))),
      ]),
      s("g", { class: "int4-count-before" },
        s("text", { x: 365, y: 462, class: "int4-tag old", "text-anchor": "middle" }, "8 READS OF ONE BLOCK")),
      s("g", { class: "int4-count-after" },
        s("text", { x: 365, y: 462, class: "int4-tag new", "text-anchor": "middle" }, "1 READ · SHARED BY 8 ROWS")));
    const base = 400, scale = 290 / 159.6;
    const bar = (x, ms, cls) => s("rect", {
      x, y: base - ms * scale, width: 74, height: ms * scale, rx: 6,
      class: `int4-bar ${cls}`, ...(cls.includes("after") ? { "data-cr-chart-mark": "" } : {}),
    });
    const timing = svg(250,
      s("g", { "data-cr-chart": "" },
        s("path", { d: `M14 ${base}H236`, class: "trace" }),
        bar(30, 159.6, "old"),
        bar(146, 53.9, "new int4-bar-after"),
        label(67, base - 159.6 * scale - 14, "159.6", "label"),
        s("g", { class: "int4-bar-after-label" }, label(183, base - 53.9 * scale - 14, "53.9", "label")),
        label(67, base + 30, "Before", "small"),
        label(183, base + 30, "After", "small"),
        label(125, base + 62, "ms · excl. lm_head", "small")));
    const compareEl = h("div", { class: "int4-workbench" });
    const comparison = compare(compareEl, {
      sides: [
        { id: "before", label: "INT4 matmuls · one 8-row step", summary: "Before: one eight-row verification step spends 159.6 ms in INT4 matmuls, excluding lm_head.", art: timing },
        { id: "after", label: "Workbench · eight copies → one read", summary: "Eight copies of the same weight block slide together into one read that fans out to the same eight rows.", art: workbench },
      ],
      extra: ["Measured result: the INT4 matmuls drop to 53.9 ms per step, and end-to-end decode rises from 20.6 to 41.1 tokens per second at a 32K prompt against this PR’s baseline."],
    });
    const slide = scene({
      index: "06", topic: "Speculative decoding / Verify",
      title: "One INT4 weight read feeds eight verification rows",
      lead: "The target model checks several candidate positions together.",
      diagram: compareEl,
      comparison,
      diagramLabel: "Kernel schematic · the eight rows stay put",
      hint: "Prior kernels either padded the tiny batch to a larger tile or read each weight block again for every row.",
      mechanism: "A new program for 2–8 rows reads each 4-bit block (size 32) once for all rows. One row and other shapes keep their current programs.",
      analogy: "Fetch one stencil and share it across the inspection benches instead of cutting a copy for each bench.",
      metric: "20.6 → 41.1 tok/s",
      context: "End-to-end decode · 32K prompt · this PR’s baseline. The bars beside the bench are kernel time only.",
      benchmark: "PR-reported · Apple M5 Max · Qwen3.8-27B INT4 + DFlash2 · 5 runs · Dec 2026",
      sourceButton: CracktroDeck.evidence({
        kind: "pull", title: "Small-batch INT4 benchmark", file: "microsoft/onnxruntime #34719", first: 12, mark: [12, 18],
        lines: [
          "| 32,768 | 20.6 tok/s | 41.1 tok/s | 1.99x |",
          "",
          "INT4 matmuls of one verification step with 8 rows, without `lm_head`:",
          "",
          "| GPU | Before | After | Speedup |",
          "|---|---:|---:|---:|",
          "| Apple M5 Max | 159.6 ms | 53.9 ms | 2.96x |",
        ],
        note: "All generated tokens matched main. Decode rate and kernel time are separate measurements, both against this PR’s own baseline, not any other PR’s.",
        href: "https://github.com/microsoft/onnxruntime/pull/34719",
      }),
    });
    slide.el.classList.add("int4-verification");
    return { group: "draft", ...slide,
      notes: "What: Eight copies of one weight block collapse into a single read that feeds the same eight verification rows.\nWhy: The small-row program reads each block once for all rows instead of once per row; kernel time falls from 159.6 to 53.9 ms per step.\nWhen: Judge the user-visible gain by the paired decode rate on the PR’s workload; other shapes keep their existing programs." };
  },
});
