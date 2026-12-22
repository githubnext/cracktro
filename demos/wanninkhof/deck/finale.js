window.CracktroDeck.slide({
  id: "finale",
  scope: true,
  build({ art, slide, label, line, trace, rect, text, reveal }) {
    const visual = art("A sharp gust rises well above the dashed mean. With resolved winds, square before averaging. A mean alone needs a separately calibrated model.", [
      rect(0, 18, 1440, 493, "deep", 16),
      line("M22 379C172 374 265 402 397 364S636 348 735 384 992 369 1111 346 1310 376 1418 339V489H22Z", "shelf"),
      line("M44 277H1395", "steady dash"),
      trace("M66 321H410L667 65 843 321H1373"),
      label(1112, 256, "THE MEAN HIDES THIS", "foam"),
      text(667, 162, "GUST", "value lime", "middle"),
      reveal(1, [
        label(69, 422, "HOURLY WINDS?", "lime"),
        text(69, 465, "Square each wind, then average."),
        label(790, 422, "ONLY A LONG-TERM MEAN?", "foam"),
        text(790, 465, "Use a separately calibrated model."),
      ]),
    ]);
    return { ...slide({
      tag: "09 / The field rule", title: "Don’t average away the gusts.",
      lead: "Before you estimate exchange, ask what happened to the wind record.", visual,
      source: "1992 EQS. 1, 3 · THIS IS A HISTORICAL PARAMETERIZATION; SEE THE SEPARATE 2014 REVISION",
      steps: ["Choose the wind statistic that matches the calibration: save the mean square if you have the wind record."],
    }), group: "Take it into the field" };
  },
});
