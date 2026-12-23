window.CracktroDeck.slide({
  id: "fetch",
  scope: true,
  css: `
    .gust[data-step="2"] .tank-context { opacity: .55; }
  `,
  build({ h, s, art, slide, label, text, line, trace, rect, reveal, plot, plotMark }) {
    const zero = 870;
    const x = value => zero + value * 7;
    const rows = [
      { y: 207, name: "Tank average", value: 54, color: "foam" },
      { y: 321, name: "80 m station", value: 61, color: "pink" },
    ];
    const title = h("span", {}, "Does the tank average match the probe?");
    const descriptions = [
      "Schematic of wind blowing left to right over a 100 meter tank toward a square probe marker. Fetch is the distance wind blows over water.",
      "A square marks the sampling station 80 meters downwind in the 100 meter tank.",
      "At about 19 meters per second, the paired bars start at zero. At Schmidt number 600, the tank average is about 54 centimeters per hour and the 80 meter station about 61. These are estimates read from Figure 2, not a correction to ocean fits.",
    ];
    const visual = art(descriptions[0], [
      s("g", { class: "tank-context" }, [
        rect(0, 55, 802, 421, "deep", 16),
        label(43, 106, "WIND–WAVE TANK · SCHEMATIC", "mist"),
        trace("M51 193H733m-23-14 23 14-23 14", "steady"),
        label(51, 163, "FETCH: DISTANCE WIND BLOWS OVER WATER", "foam"),
        line("M51 312q20-6 40 0t40 0q28-15 58 0t58 0q33-27 66 0t66 0q42-51 84 0t84 0q50-80 100 0t100 0V377H51Z", "shelf"),
        trace("M51 312q20-6 40 0t40 0q28-15 58 0t58 0q33-27 66 0t66 0q42-51 84 0t84 0q50-80 100 0t100 0", "steady"),
        text(51, 413, "0 m", "axis-label"), text(747, 413, "100 m", "axis-label", "end"),
      ]),
      plot("tank-station", [
        reveal(1, s("g", { class: "tank-context" }, [
          trace("M51 239H608m-12-9 12 9-12 9", "caution"),
          line("M608 256V375", "caution dash"),
        ])),
        rect(599, 247, 18, 18, "pink"),
        reveal(1, [
          label(608, 413, "80 m", "pink", "middle"),
          label(608, 449, "SAMPLING STATION", "pink", "middle"),
        ]),
      ]),
      plot("tank-transfer-pair", reveal(2, [
        label(zero, 106, "ONE PAIR  /  WIND ≈19 m/s", "mist"),
        text(zero, 144, "Gas transfer (cm/h, Sc 600)", "axis-label mist"),
        ...[0, 20, 40, 60].map(value =>
          line(`M${x(value)} ${value === 0 ? 179 : 387}V397`)),
        ...rows.flatMap(({ y, name, value, color }) => [
          text(zero + 14, y, name, color),
          rect(zero, y + 13, x(value) - zero, 35, `${color} grow`, 0, plotMark),
          text(x(value) + 16, y + 42, `≈${value}`, `value ${color}`),
        ]),
        ...[0, 20, 40, 60].map(value =>
          text(x(value), 426, String(value), "axis-label mist", "middle")),
        text(zero, 475, "Approximate readings from Fig. 2", "axis-label mist"),
      ])),
      label(43, 517, "A TANK COMPARISON, NOT AN OCEAN CORRECTION", "mist"),
    ]);
    return { ...slide({
      tag: "05 / Check the tank", title,
      lead: "Follow the wind to the sampling station, then compare estimates at the same wind speed.", visual,
      source: "WANNINKHOF (1992) · FIG. 2, P. 7374 · VALUES ESTIMATED FROM PLOTTED MARKS",
      steps: [descriptions[1], descriptions[2]],
      onStep(n) {
        title.textContent = n === 2 ? "Transfer was higher at the 80 m station." : "Does the tank average match the probe?";
        visual.setAttribute("aria-label", descriptions.slice(0, n + 1).join(" "));
      },
    }), group: "Field checks",
    notes: "What: Locate the 80 m station in the 100 m tank.\nWhy: Compare the local and whole-tank transfer estimates at the same plotted wind.\nWhen: Before moving to the lake, distinguish a sampling location from a correction to ocean fits.",
    };
  },
});
