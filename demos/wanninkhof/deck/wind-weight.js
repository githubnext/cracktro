window.CracktroDeck.slide({
  id: "wind-weight",
  scope: true,
  build({ hbib, h, art, slide, label, text, line, trace, rect, reveal, plot, plotMark, graph }) {
    const { x, y, axes } = graph({
      left: 79, top: 62, width: 815, height: 370, xmax: 30, ymax: .06,
      xticks: [0, 5, 10, 15, 20, 25, 30], yticks: [0, .02, .04, .06],
    });
    const scale = 7.4 * Math.sqrt(2 / Math.PI);
    const z = u => u ** 2 / (2 * scale ** 2);
    const timeTail = u => Math.exp(-z(u));
    const transferTail = u => (1 + z(u)) * timeTail(u);
    const bars = Array.from({ length: 60 }, (_, i) => {
      const a = i / 2;
      const b = a + .5;
      const time = timeTail(a) - timeTail(b);
      const transfer = transferTail(a) - transferTail(b);
      const baseline = y(0);
      const bar = rect(x(a), y(time), x(b) - x(a) - 1.5, baseline - y(time), "histogram bar", 0, {
        ...plotMark, style: { transformOrigin: `0 ${baseline}px` },
      });
      return { bar, ratio: transfer / time, left: x(a), right: x(b), top: y(time) };
    });
    const timeOutline = `M${x(0)} ${y(0)}${bars.map(({ left, right, top }) => `L${left} ${top}H${right}`).join("")}V${y(0)}`;
    const title = h("span", {}, "Which winds contribute most to transfer?");
    const visual = art("A normalized Rayleigh reconstruction with mean wind 7.4 meters per second. Wind frequency peaks near six; transfer contribution peaks near ten.", [
      label(79, 33, "SYNTHETIC · FRACTION PER 0.5 m/s BIN", "mist"),
      plot("rayleigh-share", [
        ...axes,
        ...bars.map(({ bar }) => bar),
        line(`M${x(7.4)} 124V${y(0)}`, "rule", { "stroke-dasharray": "6 7" }),
        label(x(7.4), 496, "MEAN 7.4 m/s", "mist", "middle"),
        label(x(6) - 14, 97, "≈6 m/s", "foam", "end"),
        reveal(1, [
          trace(timeOutline, "steady"),
          line(`M${x(6)} 93H${x(10)}l-17-10m17 10-17 10`, "wind"),
          label(x(10) + 15, 97, "≈10 m/s", "lime"),
          label(x(6) - 14, 127, "MOST FREQUENT", "foam", "end"),
          label(x(10) + 15, 127, "MOST TRANSFER", "lime"),
        ]),
        label(894, 499, "WIND AT 10 m  /  m/s", "mist", "end"),
      ]),
      rect(961, 61, 460, 371, "deep", 16),
      label(999, 112, "1992 · TWO TIME SCALES", "mist"),
      text(999, 168, "0.31 × mean of u²"),
      label(999, 207, "RESOLVED SHORT-TERM WINDS", "mist"),
      reveal(1, [
        text(999, 282, "0.39 × (mean u)²"),
        label(999, 321, "CLIMATOLOGICAL MEAN ONLY", "mist"),
        text(999, 377, "Rayleigh: 0.31 × 4/π ≈ 0.39.", "axis-label"),
        text(999, 405, "Same Schmidt scaling in both fits.", "axis-label"),
      ]),
      reveal(0, label(80, 532, "SHARE OF TIME", "foam"), 0),
      reveal(1, label(80, 532, "SHARE OF TRANSFER · WEIGHT BY u² AND RENORMALIZE", "lime")),
    ]);
    return { ...slide({
      tag: "04 / Where the transfer happens", title, focus: [0, 0, .64, 1],
      lead: "The same bins can show how often winds blow or how much transfer they contribute.", visual,
      source: ["MODEL, NOT OBSERVED WINDS · FIG. 5 RECONSTRUCTION · RAYLEIGH MEAN 7.4 m/s · ", hbib("wanninkhof-1992", "1992 EQS. 1, 3")],
      steps: ["Show the transfer-weighted distribution and the distinct historical climatological fit."],
      onStep(n) {
        title.textContent = n ? "Weighting shifts the peak from 6 to 10 m/s." : "Which winds contribute most to transfer?";
        for (const { bar, ratio } of bars) bar.style.transform = `scaleY(${n === 0 ? 1 : ratio})`;
      },
    }), group: "How the curve was calibrated" };
  },
});
