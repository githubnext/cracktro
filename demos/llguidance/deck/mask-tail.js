window.CracktroDeck.slide({
  id: "mask-tail",
  scope: true,
  build({ frame, s, label, figure }) {
    const data = {
      id: "mask-tail",
      chapter: "Cost",
      title: "1.6% of masks take 24% of mask time",
      lead: "Published MaskBench sample · about two million masks. Follow the two higher-density groups where slicing did not apply. Shares are rounded.",
      rows: [
        ["unsliced", "share of masks", "share of time"],
        ["2–85%", "1.1%", "11.0%"],
        ["85%+", "0.5%", "13.0%"],
        ["combined", "1.6%", "24.0%"]
      ],
      take: "Profile by mask density and slice use. These groups show where time went, not a speedup.",
      notes: [
        "The replay compared bits. Here we count masks, then weight those same masks by compute time.",
        "Follow the densest unsliced group alone: half a percent of masks accounts for thirteen percent of mask time. Unsliced does not mean the option was disabled.",
        "A slice proof lets us skip work while preserving the mask. Can we also skip sampling when the next bytes are certain?"
      ],
      source: "docs/optimizations.md",
      evidence: {
        kind: "markdown",
        title: "MaskBench · approximately two million masks",
        file: "docs/optimizations.md",
        first: 185,
        lines: [
          "| Category         | % Masks | % Time | Time/Mask [us] |",
          "| ---------------- | ------: | -----: | -------------: |",
          "| 0%-2% & !sliced  |   44.6% |  20.7% |             28 |",
          "| 2%-85% & !sliced |    1.1% |  11.0% |            576 |",
          "| 85%+ & !sliced   |    0.5% |  13.0% |           1577 |",
          "| 85%+ & sliced    |   53.8% |  55.0% |             61 |",
          "| **Total**        |  100.0% | 100.0% |             60 |"
        ],
        mark: [188, 189],
        note: "Published workload categories, not a controlled comparison or a measurement of model latency.",
        href: "https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/docs/optimizations.md?plain=1#L185-L191"
      }
    };

    const x = 332, scale = 44;
    const strip = (y, col, name) => {
      const a = parseFloat(data.rows[1][col])*scale, b = parseFloat(data.rows[2][col])*scale;
      const bar = (start,width,color) => s("rect", { x:start,y,width,height:60,fill:`var(--${color})`,
        "data-cr-chart-mark":`${name}-${color}`, "--delay":col===1?"0ms":"500ms" });
      return s("g",{},label(x-30,y+42,name,37,"paper","end"),bar(x,a,"cool"),bar(x+a,b,"warm"),
        label(x+a+b+28,y+44,data.rows[3][col],46,"paper","start"));
    };
    const visual = figure(data,
      label(5, 31, "UNSLICED", 25, "soft", "start"),
      [0, 5, 10, 15, 20, 25].map(tick => s("g", {},
        label(x + tick * scale, 31, `${tick}%`, 24, "soft"),
        s("path", { d: `M${x + tick * scale} 46V421`, stroke: "var(--sci-grid)", "stroke-dasharray": "3 6" }))),
      s("path",{d:"M332 134h48.4L816 294H332Z",fill:"var(--cool)",opacity:.14}),
      s("path",{d:"M380.4 134h22L1388 294H816Z",fill:"var(--warm)",opacity:.14}),
      strip(74,1,"masks"),strip(294,2,"time"),
      label(574,336,"11.0%",36,"white"),label(1102,336,"13.0%",36,"white"),
      label(574,406,"2–85% full",32,"cool"),label(1102,406,"85%+ full",32,"warm"),
      label(1030,112,"1.1% + 0.5% of masks",34,"soft"));
    return frame(data, visual, 36, 40);
  },
});
