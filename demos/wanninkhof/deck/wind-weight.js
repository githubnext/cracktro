window.CracktroDeck.slide({
  id: "wind-weight",
  scope: true,
  build({ art, slide, label, text, line, dot, trace, rect, reveal, plot, graph }) {
    const { x, y, axes, curve } = graph({
      left: 79, top: 62, width: 815, height: 370, xmax: 30, ymax: .06,
      xticks: [0, 5, 10, 15, 20, 25, 30], yticks: [0, .02, .04, .06],
    });
    const scale = 7.4 * Math.sqrt(2 / Math.PI);
    const share = u => .5 * u / (scale ** 2) * Math.exp(-(u ** 2) / (2 * scale ** 2));
    const weighted = u => share(u) * u ** 2 / (2 * scale ** 2);
    const peak = Math.sqrt(3) * scale;
    const visual = art("A normalized Rayleigh reconstruction with mean wind 7.4 meters per second. Wind frequency peaks near six; transfer contribution peaks near ten.", [
      label(79, 33, "FRACTION PER 0.5 m/s BIN", "mist"),
      plot("rayleigh-share", [
        ...axes,
        trace(curve(share), "steady"), dot(x(scale), y(share(scale)), 8, "foam"),
        line(`M${x(scale)} ${y(share(scale))}V${y(0)}`, "steady dash", { "stroke-width": 2 }),
        label(x(scale) - 12, 108, "~6 m/s", "foam", "end"),
        reveal(1, [
          trace(curve(weighted), "wind"), dot(x(peak), y(weighted(peak)), 8, "lime"),
          line(`M${x(peak)} ${y(weighted(peak))}V${y(0)}`, "wind dash", { "stroke-width": 2 }),
          label(x(peak) + 10, 116, "~10 m/s", "lime"),
        ]),
        label(894, 499, "WIND AT 10 m  /  m/s", "mist", "end"),
      ]),
      rect(961, 61, 460, 371, "deep", 16),
      label(999, 112, "1992 · TWO TIME SCALES", "mist"),
      text(999, 168, "0.31 × mean of u²", "value foam"),
      label(999, 207, "RESOLVED SHORT-TERM WINDS", "foam"),
      reveal(1, [
        text(999, 292, "0.39 × (mean u)²", "value lime"),
        label(999, 331, "CLIMATOLOGICAL MEAN ONLY", "lime"),
        text(999, 394, "Both use the same Schmidt scaling.", "axis-label"),
      ]),
      label(80, 532, "TEAL: TIME SHARE", "foam"),
      reveal(1, label(365, 532, "LIME: TRANSFER SHARE", "lime")),
    ]);
    return { ...slide({
      tag: "04 / Where the transfer happens", title: "The gusts shift the peak.",
      lead: "Weight the wind frequencies by transfer. Faster winds claim a larger share.", visual,
      source: "ORIGINAL RECONSTRUCTION OF FIG. 5 · RAYLEIGH MEAN 7.4 m/s · 1992 EQS. 1, 3",
      steps: ["Show the transfer-weighted distribution and the distinct historical climatological fit."],
    }), group: "How the curve was calibrated" };
  },
});
