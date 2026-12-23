window.CracktroDeck.slide({
  id: "int4-verification",
  scope: true,
  css: `
    .factory.int4-verification { background: var(--paper); }
    .int4-workbench .cr-compare { grid-template-columns: minmax(0, 1fr) minmax(0, 2.8fr); }
    .int4-workbench .cr-compare-art svg { width: 100%; height: 410px; }
    .int4-workbench .cr-compare-side > .cr-live { display: none; }
    .factory svg .int4-feed {
      d: var(--separate); stroke: var(--old);
      transition: d .72s cubic-bezier(.45,0,.2,1), stroke .72s ease;
    }
    .int4-read {
      transition: transform .72s cubic-bezier(.45,0,.2,1), opacity .27s ease .45s;
    }
    .int4-read .old { transition: fill .72s ease; }
    .int4-trunk, .int4-junction {
      opacity: 0; transform-box: fill-box; transform-origin: left center;
      transform: scaleX(.05); transition: transform .68s ease, opacity .28s ease;
    }
    .int4-workbench [data-compare-step]:not([data-compare-step="0"]) .int4-feed {
      d: var(--shared); stroke: var(--active);
    }
    .int4-workbench [data-compare-step]:not([data-compare-step="0"]) .int4-read {
      transform: translateY(var(--merge)); opacity: 0;
    }
    .int4-workbench [data-compare-step]:not([data-compare-step="0"]) .int4-read[data-retained] { opacity: 1; }
    .int4-workbench [data-compare-step]:not([data-compare-step="0"]) .int4-read .old { fill: var(--active); }
    .int4-workbench [data-compare-step]:not([data-compare-step="0"]) :is(.int4-trunk, .int4-junction) {
      opacity: 1; transform: scaleX(1);
    }
    .int4-workbench [data-compare-step]:not([data-compare-step="0"]) .int4-separate-copy,
    .int4-workbench [data-compare-step="0"] .int4-shared-copy { visibility: hidden; }
    .factory.still *, .still .int4-workbench *, .motion-off .int4-workbench *, .int4-workbench .cr-still * {
      transition: none !important;
    }
    @media (prefers-reduced-motion: reduce) { .int4-workbench * { transition: none !important; } }
  `,
  build({ h, s, compare, scene, node, wire, label }) {
    const rows = Array.from({ length: 8 }, (_, i) => 85 + i * 49);
    const center = (rows[0] + rows.at(-1)) / 2;
    const svg = (width, ...content) =>
      s("svg", { viewBox: `0 0 ${width} 475`, "aria-hidden": "true", focusable: "false" }, content);
    const before = svg(260,
      label(130, 101, "LOAD LEDGER", "small"),
      rows.map((_, i) => {
        const x = 25 + i % 2 * 110;
        const y = 124 + Math.floor(i / 2) * 55;
        return [node(x, y, 100, 40, "cell"), label(x + 50, y + 26, String(i + 1), "small")];
      }),
      label(130, 382, "Same weights.", "label"),
      label(130, 414, "Loaded per row.", "label"));
    const after = svg(850,
      label(131, 43, "INT4 WEIGHTS", "label"),
      label(704, 43, "VERIFICATION ROWS", "label"),
      rows.map(y => s("path", {
        class: "wire int4-feed",
        style: `--separate: path("M222 ${y} C380 ${y} 435 ${y} 597 ${y}"); --shared: path("M350 ${center} C475 ${center} 480 ${y} 597 ${y}")`,
      })),
      s("g", { class: "int4-trunk" }, wire(`M222 ${center}H350`)),
      s("circle", { class: "new int4-junction", cx: 350, cy: center, r: 11 }),
      rows.map((y, i) => s("g", {
        class: "int4-read", style: `--merge: ${center - y}px`, ...(i === rows.length - 1 ? { "data-retained": "" } : {}),
      }, node(40, y - 18, 182, 36, "old"),
      s("path", { d: `M62 ${y}h138`, stroke: "var(--paper)", "stroke-width": 4, "stroke-dasharray": "12 6" }))),
      rows.map((y, i) => [node(597, y - 18, 214, 36), label(704, y + 7, `Row ${i + 1}`, "small")]),
      s("g", { class: "int4-separate-copy" }, label(420, 470, "Each row reloads the same block", "label")),
      s("g", { class: "int4-shared-copy" }, label(420, 470, "Load once, fan out to all eight rows", "label")));
    const compareEl = h("div", { class: "int4-workbench" });
    const comparison = compare(compareEl, {
      sides: [
        { id: "before", label: "Before · 8 reads", summary: "Each candidate row reloads its own INT4 weights.", art: before },
        { id: "after", label: "Workbench · before → after", summary: "Eight separate reads converge into one shared feed; the eight verification rows stay put.", art: after },
      ],
      extra: ["Measured result: decode throughput rises from 20.6 to 41.1 tokens per second at a 32K prompt against this PR’s baseline."],
    });
    const slide = scene({
      index: "06", topic: "Speculative decoding / Verify",
      title: "One INT4 weight read feeds eight verification rows",
      lead: "The target model checks several candidate positions together.",
      diagram: compareEl,
      comparison,
      diagramLabel: "Kernel schematic · eight verification rows stay put",
      hint: "Prior kernels either padded the tiny batch to a larger tile or re-read each weight block per row.",
      mechanism: "Reuse each INT4 weight block across 2–8 rows for block size 32. One row and other ineligible shapes keep existing kernels.",
      analogy: "Fetch one stencil and share it across the inspection benches. The weight block is the stencil, not the workpiece.",
      metric: "20.6 → 41.1 tok/s",
      context: "32K prompt · this PR’s baseline. One eight-row verification step’s INT4 matmuls took 159.6 → 53.9 ms, excluding lm_head.",
      benchmark: "PR-reported · Apple M5 Max · Qwen3.8-27B INT4 + DFlash2 · 5 runs · Dec 2026",
      sourceButton: CracktroDeck.evidence({
        kind: "pull", title: "Small-batch INT4 benchmark", file: "microsoft/onnxruntime #34719", first: 12,
        lines: ["| 32,768 | 20.6 tok/s | 41.1 tok/s | 1.99x |"],
        note: "All generated tokens matched main. The results use this PR’s own baseline, not the baseline of any other PR.",
        href: "https://github.com/microsoft/onnxruntime/pull/34719",
      }),
    });
    slide.el.classList.add("int4-verification");
    return { group: "draft", ...slide,
      notes: "What: One weight block feeds the same eight verification rows.\nWhy: The small-row tile reuses each block instead of loading it for every row.\nWhen: Check the paired decode result on the PR’s workload; other shapes still use their existing paths." };
  },
});
