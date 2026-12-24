window.CracktroDeck.slide({
  id: "finale",
  scope: true,
  css: `
    .gust[data-step="2"] .finale-base { fill: var(--foam); opacity: .7; }
    .finale-tile { animation: finale-join .28s ease .46s both paused; }
    .show[aria-hidden="true"] .finale-tile, .cr-still .finale-tile, html.motion-off .finale-tile { animation: none; }
    @keyframes finale-join { from { opacity: 0; } to { opacity: 1; } }
    @media (prefers-reduced-motion: reduce) { .finale-tile { animation: none; } }
  `,
  build({ hbib, art, slide, label, line, rect, text, reveal, plot, plotMark }) {
    const winds = [2, 10, 2, 10];
    const mean = winds.reduce((sum, u) => sum + u, 0) / winds.length;
    const squared = winds.map(u => u ** 2);
    const meanSquare = squared.reduce((sum, area) => sum + area, 0) / winds.length;
    const squareOfMean = mean ** 2;
    const cell = 12;
    const bottom = 326;
    const unitSize = 2 * cell;
    const pitch = unitSize + 4;
    const rows = 4;
    const gridX = 380;
    const resolvedY = 133;
    const meanY = 318;
    const resolvedColumns = meanSquare / rows;
    const meanColumns = squareOfMean / rows;
    const gapX = gridX + meanColumns * pitch;
    const gapWidth = (resolvedColumns - meanColumns) * pitch;
    const cueX = gridX + resolvedColumns * pitch + 30;
    const samples = [...winds.map((u, i) => ({ u, x: 42 + i * 217 })), { u: mean, x: 986 }];
    let pooled = 0;
    const tiles = samples.flatMap(({ u, x }, sample) => Array.from({ length: u ** 2 }, (_, i) => {
      const meanOnly = sample === winds.length;
      const row = Math.floor(i / u);
      const startX = x + (i % u) * cell;
      const startY = bottom - cell;
      // Pool the equal intervals, then group four input cells per mean-square unit.
      const unit = meanOnly ? i : Math.floor(pooled / winds.length);
      const part = meanOnly ? 0 : pooled++ % winds.length;
      const columns = meanOnly ? meanColumns : resolvedColumns;
      const endX = gridX + (unit % columns) * pitch + (part % 2) * cell;
      const endY = (meanOnly ? meanY : resolvedY) + Math.floor(unit / columns) * pitch + Math.floor(part / 2) * cell;
      const mark = rect(startX, startY, cell, cell, meanOnly ? "lime bar finale-base" : "lime bar", 0, {
        ...plotMark, style: { transformBox: "fill-box", transformOrigin: "0 0" },
      });
      return { mark, row, endX: endX - startX, endY: endY - startY, scale: meanOnly ? (unitSize - 1) / cell : (cell - 1) / cell };
    }));
    const visual = art("Four equal synthetic wind intervals of 2, 10, 2 and 10 meters per second become squares of 4, 100, 4 and 100. Pooling cells in groups of four gives 52 wind-statistic units; squaring the mean gives 36 of the same units. The aligned grids leave an outlined block of 16 square meters per square second: the wind variance.", [
      rect(0, 0, 1440, 540, "deep", 16),
      label(42, 47, "SYNTHETIC RECORD · FOUR EQUAL INTERVALS", "mist"),
      reveal(0, [label(986, 47, "IF ONLY THE MEAN SURVIVED", "mist")], 1),
      plot("square-the-wind", [
        ...tiles.map(({ mark }) => mark),
        reveal(0, samples.map(({ u, x }, i) => text(x, 167, `${u} m/s`, `value ${i < winds.length ? "lime" : "foam"}`)), 1),
        reveal(1, [
          label(42, 105, "SQUARE EACH WIND SPEED TO GET ITS AREA", "mist"),
          ...samples.map(({ u, x }, i) => label(x, 367, `${u ** 2} cells`, i < winds.length ? "lime" : "foam")),
        ], 1),
      ]),
      reveal(2, [
        ...Array.from({ length: meanSquare }, (_, i) => rect(
          gridX + (i % resolvedColumns) * pitch,
          resolvedY + Math.floor(i / resolvedColumns) * pitch,
          unitSize - 1, unitSize - 1, `finale-tile ${i % resolvedColumns < meanColumns ? "foam" : "lime"}`,
        )),
        label(42, resolvedY + 27, "AVERAGE THE SQUARES", "mist"),
        text(42, resolvedY + 80, `${meanSquare} m²/s²`, "value"),
        label(42, meanY + 27, "SQUARE THE MEAN", "mist"),
        text(42, meanY + 80, `${squareOfMean} m²/s²`, "value mist"),
        label(42, meanY + 117, "MEAN ONLY? SEPARATE FIT.", "mist"),
        label(gridX, resolvedY - 25, "208 CELLS ÷ 4 INTERVALS = 52 TILES", "mist"),
        rect(gapX - 1, meanY - 1, gapWidth - 2, rows * pitch - 2, "", 0, {
          fill: "none", stroke: "var(--lime)", "stroke-width": 3, "stroke-dasharray": "6 5",
        }),
        text(cueX + 8, meanY + 57, `${meanSquare - squareOfMean} m²/s²`, "big lime"),
        label(cueX + 10, meanY + 95, "WIND VARIANCE LOST", "lime"),
      ]),
    ]);
    return { ...slide({
      tag: "09 / The field rule", title: "Square resolved winds before averaging.",
      lead: "Keep the wind record: its average alone leaves out the variance.", visual,
      source: ["WIND STATISTICS, NOT TRANSFER RATES  /  ", hbib("wanninkhof-1992", "1992 FIT"),
        "  /  ", hbib("wanninkhof-2014", "2014 REVISION")],
      steps: [
        "Each wind strip grows into a square. Compare the area of a gust with the area of a lull.",
        "Group the pooled tiles in fours to divide by the number of intervals. The aligned grids show 52 versus 36. The outlined 16 is wind variance, not a transfer rate.",
      ],
      onStep(n) {
        for (const { mark, row, endX, endY, scale } of tiles) {
          mark.style.transform = n === 2 ? `translate(${endX}px, ${endY}px) scale(${scale})`
            : `translateY(${n === 1 ? -row * cell : 0}px) scale(${(cell - 1) / cell})`;
        }
      },
    }), group: "Take it into the field" };
  },
});
