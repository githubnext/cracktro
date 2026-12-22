window.CracktroDeck.slide({
  id: "finale",
  scope: true,
  build({ art, slide, label, line, rect, text, reveal, plot, plotMark }) {
    const winds = [2, 10, 2, 10];
    const mean = winds.reduce((sum, u) => sum + u, 0) / winds.length;
    const squared = winds.map(u => u ** 2);
    const meanSquare = squared.reduce((sum, area) => sum + area, 0) / winds.length;
    const cell = 12;
    const bottom = 326;
    const bundle = 2 * cell + 4;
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
      const columns = meanOnly ? 9 : 13;
      const endX = (meanOnly ? 986 : 42) + (unit % columns) * bundle + (part % 2) * cell;
      const endY = 218 + Math.floor(unit / columns) * bundle + Math.floor(part / 2) * cell;
      const mark = rect(startX, startY, cell - 1, cell - 1, `${meanOnly ? "foam" : "lime"} bar`, 0, {
        ...plotMark, style: { transformBox: "fill-box", transformOrigin: "0 0" },
      });
      return { mark, row, endX: endX - startX, endY: endY - startY, scale: meanOnly ? 2 : 1 };
    }));
    const visual = art("Four equal synthetic wind intervals of 2, 10, 2 and 10 meters per second become squares of 4, 100, 4 and 100. The cells combine in groups of four to show 52 square meters per square second, the mean square. Squaring the mean alone gives 36 and uses a different fit.", [
      rect(0, 29, 923, 375, "deep", 16),
      rect(945, 29, 495, 375, "deep", 16),
      label(42, 78, "SYNTHETIC RECORD · FOUR EQUAL INTERVALS", "mist"),
      label(986, 78, "IF ONLY THE MEAN SURVIVED", "mist"),
      plot("square-the-wind", [
        ...tiles.map(({ mark }) => mark),
        reveal(0, samples.map(({ u, x }, i) => text(x, 167, `${u} m/s`, `value ${i < winds.length ? "lime" : "foam"}`)), 1),
        reveal(1, samples.map(({ u, x }, i) => label(x, 367, `${u} × ${u} = ${u ** 2}`, i < winds.length ? "lime" : "foam")), 1),
      ]),
      reveal(2, [
        text(42, 153, `(${squared.join(" + ")}) ÷ ${winds.length}`, "value lime"),
        text(986, 153, `${mean} × ${mean}`, "value foam"),
        label(42, 193, "EACH GROUP OF FOUR CELLS BECOMES ONE UNIT", "mist"),
        label(986, 193, "EACH CELL IS ONE UNIT", "mist"),
        text(42, 378, `${meanSquare} m²/s²`, "value lime"),
        text(986, 378, `${mean ** 2} m²/s²`, "value foam"),
        line("M42 427H1398"),
        text(42, 476, "Average the squares", "lime"),
        text(986, 476, "Square the mean", "foam"),
        label(42, 519, "RESOLVED RECORD · 1992 EQ. 3", "mist"),
        label(986, 519, "CLIMATOLOGICAL FIT · 1992 EQ. 1", "mist"),
      ]),
    ]);
    return { ...slide({
      tag: "09 / The field rule", title: "Square resolved winds before averaging.",
      lead: "The same record yields two wind statistics. The historical fits are not interchangeable.", visual,
      source: "WIND STATISTICS, NOT TRANSFER RATES  /  SEE [2] FOR THE 2014 REVISION",
      steps: [
        "Each wind strip grows into a square. Compare the area of a gust with the area of a lull.",
        "Group the pooled tiles in fours to divide by the number of intervals. Use a distinct calibration if only the climatological mean is available.",
      ],
      onStep(n) {
        for (const { mark, row, endX, endY, scale } of tiles) {
          mark.style.transform = n === 2 ? `translate(${endX}px, ${endY}px) scale(${scale})`
            : `translateY(${n === 1 ? -row * cell : 0}px)`;
        }
      },
    }), group: "Take it into the field" };
  },
});
