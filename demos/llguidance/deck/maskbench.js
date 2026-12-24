window.CracktroDeck.slide({
  id: "maskbench",
  scope: true,
  build({ frame, s, label, wire, point, figure, ink, guide }) {
    const data = {
      id: "maskbench",
      chapter: "Cost",
      title: "The 60 µs mean hides costly masks",
      lead: "MaskBench measured sample: about two million masks. Density is the fraction of vocabulary IDs allowed.",
      rows: [
        ["density", "share of masks", "mean µs / mask"],
        ["0–2%   unsliced", "44.6%", "28"],
        ["2–85%  unsliced", "1.1%", "576"],
        ["85%+   unsliced", "0.5%", "1,577"],
        ["85%+   sliced", "53.8%", "61"]
      ],
      take: "Dense unsliced masks averaged 1,577 µs but made up just 0.5% of the sample. The sliced group contains different masks.",
      notes: [
        "These are the project’s published MaskBench measurements at the pinned revision, not a new run or end-to-end model latency.",
        "The dense categories contain different masks. Dividing their means would not give a controlled speedup.",
        "The reported overall mean uses the underlying observations rather than the rounded category shares shown here."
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
        mark: [
          187,
          189,
          190,
          191
        ],
        note: "Published workload categories, not a controlled comparison or a measurement of model latency.",
        href: "https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/docs/optimizations.md?plain=1#L185-L191"
      }
    };

    const visual = figure(data,
      label(12, 34, "Density / slicing", 27, "soft", "start"),
      label(557, 34, "Share of masks", 28), label(1349, 34, "Mean µs per mask", 28),
      [0, 30, 60].map(n => label(359 + n*7, 411, `${n}%`, 25, "soft")),
      [0, 800, 1600].map(n => label(944 + n*.39, 411, n+"", 25, "soft")),
      ink("soft", wire("M359 61V372H779M944 61V372H1568", 0)),
      guide(967.4, 56, 372), label(979, 35, "60 µs", 25, "warm"),
      data.rows.slice(1).map(([cohort, share, us], i) => {
        const y = 96 + 79*i, x = 944 + .39 * Number(us.replace(",", ""));
        const width = parseFloat(share) * 7, color = i === 1 || i === 2 ? "warm" : "cool";
        return s("g", {}, label(12, y+10, cohort.replace(/\s+/g, " "), 28, "paper", "start"),
          s("rect", { x: 359, y: y-16, width, height: 32, fill: `var(--${color})`,
            "data-cr-chart-mark": `frequency-${i}`, "--delay": "0ms" }),
          label(373+width, y+10, share, 29, color, "start"),
          ink(color, wire(`M944 ${y}H${x}`, i*120), point(x, y, 11)),
          label(i === 2 ? x : Math.max(x+24, 997), i === 2 ? y-22 : y+10, us, 29, color, i === 2 ? "middle" : "start"));
      }));
    return frame(data, visual, 35, 40);
  },
});
