window.CracktroDeck.slide({
  id: "finale",
  scope: true,
  build({ art, slide, label, line, rect, text, reveal, plot, plotMark }) {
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
    const gridX = 300;
    const resolvedY = 82;
    const meanY = 246;
    const resolvedColumns = meanSquare / rows;
    const meanColumns = squareOfMean / rows;
    const resultX = gridX + resolvedColumns * pitch + 49;
    const gapX = gridX + meanColumns * pitch;
    const gapWidth = (resolvedColumns - meanColumns) * pitch;
    const gapCenter = gapX + (gapWidth - 4) / 2;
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
      const mark = rect(startX, startY, cell, cell, "lime bar", 0, {
        ...plotMark, style: { transformBox: "fill-box", transformOrigin: "0 0" },
      });
      return { mark, row, endX: endX - startX, endY: endY - startY, scale: meanOnly ? 2 : 1 };
    }));
    const visual = art("Four equal synthetic wind intervals of 2, 10, 2 and 10 meters per second become squares of 4, 100, 4 and 100. Pooling cells in groups of four gives 52 wind-statistic units; squaring the mean gives 36 of the same units. The aligned grids leave an outlined block of 16 square meters per square second: the wind variance.", [
      rect(0, 0, 1440, 540, "deep", 16),
      label(42, 47, "SYNTHETIC RECORD · FOUR EQUAL INTERVALS", "mist"),
      reveal(0, [label(986, 47, "IF ONLY THE MEAN SURVIVED", "mist")], 1),
      plot("square-the-wind", [
        ...tiles.map(({ mark }) => mark),
        reveal(0, samples.map(({ u, x }, i) => text(x, 167, `${u} m/s`, `value ${i < winds.length ? "lime" : "foam"}`)), 1),
        reveal(1, samples.map(({ u, x }, i) => label(x, 367, `${u} × ${u} = ${u ** 2}`, i < winds.length ? "lime" : "foam")), 1),
      ]),
      reveal(2, [
        text(resultX, 134, `${meanSquare} m²/s²`, "value lime"),
        text(resultX, 173, "Average the squares", "mist"),
        text(resultX, 298, `${squareOfMean} m²/s²`, "value lime"),
        text(resultX, 337, "Square the mean", "mist"),
        rect(gapX - 1, meanY - 1, gapWidth - 2, rows * pitch - 2, "", 0, {
          fill: "none", stroke: "var(--mist)", "stroke-width": 2, "stroke-dasharray": "6 5",
        }),
        line(`M${gapCenter} ${meanY + rows * pitch - 3}V378`),
        text(gapCenter, 409, `${meanSquare - squareOfMean} m²/s² · wind variance`, "", "middle"),
        line("M42 448H1398"),
        label(42, 480, "WHICH 1992 FIT APPLIES?", "mist"),
        text(42, 516, "Eq. 3 · Winds resolved over time"),
        text(745, 516, "Eq. 1 · Climatological mean only"),
      ]),
    ]);
    return { ...slide({
      tag: "09 / The field rule", title: "Square resolved winds before averaging.",
      lead: "When winds vary, the mean alone misses the extra weight of gusts in a quadratic estimate.", visual,
      source: "WIND STATISTICS, NOT TRANSFER RATES  /  SEE [2] FOR THE 2014 REVISION",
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
