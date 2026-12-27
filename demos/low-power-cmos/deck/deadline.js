window.CracktroDeck.slide({
  id: "deadline",
  scope: true,
  build({ hbib, frame, art, text, label, rect, line, dot, reveal, plot, plotMark }) {
    const launch = 270, due = 754, late = 1238, end = 1376;
    const ready = (at, row) => `M${launch} ${row}H${at}v-36H${end}`;
    const descriptions = [
      "A common time axis shows a 25-nanosecond deadline. The 5-volt path finishes at the line. Predict when the same path will finish at 2.9 volts.",
      "The 2.9-volt ready trace crosses the 25-nanosecond deadline before it rises at about 50 nanoseconds. The unchanged path misses the deadline.",
      "Latency is the wait for one result: 25 versus about 50 nanoseconds. At one result at a time, throughput falls from 40 to about 20 million results per second.",
    ];
    const visual = art(descriptions[0], [
      rect(0, 14, 1440, 442, "panel", 18),
      plot("same-path-timing", [
        label(40, 57, "ONE 8-BIT PATH", "muted"),
        label(due, 57, "25 ns DEADLINE", "amber", "middle"),
        line(`M${launch} 74V341`),
        line(`M${due} 74V341`, "rule", { "stroke-dasharray": "6 6" }),
        line(`M${late} 74V341`, "rule", { opacity: 0.5 }),
        line(`M${launch} 341H${end}`),
        label(40, 345, "SINCE LAUNCH", "muted"),
        label(launch, 372, "0 ns", "muted", "middle"),
        label(due, 372, "25 ns", "amber", "middle"),
        label(late, 372, "50 ns", "muted", "middle"),
        text(40, 155, "5.0 V", "value sky"),
        line(ready(due, 164), "pulse", plotMark),
        dot(due, 128, 9, "mint", plotMark),
        label(due + 23, 114, "READY ON TIME", "mint"),
        text(40, 281, "2.9 V", "value sky"),
        line(`M${launch} 290H${end}`, "rail"),
        reveal(0, [
          text(launch + 28, 255, "Where will the output be ready?", "muted"),
        ], 0),
        reveal(1, [
          line(ready(late, 290), "pulse amber draw", { pathLength: 1, ...plotMark }),
          dot(late, 254, 10, "amber", plotMark),
          label(late - 20, 238, "READY TOO LATE", "amber", "end"),
          line(`M${due} 303v12H${late}v-12`),
          label((due + late) / 2, 333, "ABOUT 25 ns LATE", "amber", "middle"),
        ]),
      ]),
      line("M40 391H1400"),
      reveal(0, [
        label(40, 433, "SAME HARDWARE · ONLY THE SUPPLY VOLTAGE CHANGES", "muted"),
      ], 0),
      reveal(1, [
        text(40, 433, "The supply changed. The 25 ns requirement did not.", "amber"),
      ], 1),
      reveal(2, [
        label(40, 407, "LATENCY · WAIT FOR ONE RESULT", "muted"),
        text(40, 445, "25 → ~50 ns", "sky"),
        line("M700 403V443"),
        label(733, 407, "THROUGHPUT · ONE RESULT AT A TIME", "muted"),
        text(733, 445, "40 → ~20 million results/s", "amber"),
      ]),
    ]);

    const { el, enter, onNext, onPrev, still, steps, stepNav } = frame({
      kicker: "TIMING COST",
      title: "Will lower voltage meet the deadline?",
      lead: "An 8-bit path has 25 ns to add, compare, and latch. Lower the supply without changing the path.",
      visual, focus: [0, .08, .68, .8],
      source: [hbib("chandrakasan-1992", "CHANDRAKASAN ET AL. (1992)"), " · FIG. 3 & P. 480 · APPROXIMATE 2 µm EXAMPLE"],
      steps: descriptions.slice(1),
      onStep(n) { visual.setAttribute("aria-label", descriptions[n]); },
    });
    return {
      el, enter, onNext, onPrev, still, steps, stepNav,
      notes: "What: Compare the two ready traces against the same deadline.\nWhy: The 25 ns starting point is assumed; the roughly doubled delay at 2.9 V comes from Fig. 3 for the historical process.\nWhen: Distinguish the latency of a result from the rate of results, then ask what the circuit can change before we change the whole architecture.",
      group: "Mechanism",
    };
  },
});
