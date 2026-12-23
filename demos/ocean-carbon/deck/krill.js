window.CracktroDeck.slide({
  id: "krill",
  scope: true,
  css: `
    .oc-krill-unit, .oc-krill-note { font-size: 25px; }
    .oc-krill-key, .oc-krill-date, .oc-krill-value { font-size: 25px; font-weight: 700; }
    .oc-krill-value { font-variant-numeric: tabular-nums; }
    .oc-krill-grid { opacity: .35; }
    .oc-krill-plot:not(.oc-krill-expanded) .oc-krill-later { display: none; }
    .oc-krill-expanded .oc-krill-later [data-cr-chart-mark] {
      transform-box: fill-box; transform-origin: left center;
      animation: oc-krill-grow 600ms cubic-bezier(.2,.7,.25,1) both;
    }
    @keyframes oc-krill-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    .cr-still .oc-krill-later [data-cr-chart-mark] { animation: none; }
    @media (prefers-reduced-motion: reduce) {
      .oc-krill-expanded .oc-krill-later [data-cr-chart-mark] { animation: none; }
    }
  `,
  build({ s, frame, art, rect, text, label, line }) {
    const id = "krill";
    const pairs = [
      ["Jan 29", 126.22, 14.12],
      ["Feb 02", 34.84, 37.83],
      ["Feb 09", 89.44, 158.09],
      ["Feb 12", 7.43, 373.52],
    ];
    const x = 205;
    const scale = 2.65;
    const mark = { "data-cr-chart-mark": "" };
    const omitted = "Feb 13, 16, 23 and 25 omitted: incomplete pairs, not zeros.";
    const result = "Krill released more on 3 of 4 complete dates.";
    const description = s("title", { id: "oc-krill-description" });

    function bar(value, y, color) {
      const width = value * scale;
      return [
        rect(x, y, width, 15, color, 0, mark),
        text(x + width + 10, y + 15, value.toFixed(2), `${color} oc-krill-value`),
      ];
    }

    function row([date, phyto, krill], i) {
      const y = 116 + 73 * i;
      return s("g", {},
        text(28, y + 23, date, "fog oc-krill-date"),
        ...bar(phyto, y, "cyan"),
        ...bar(krill, y + 27, "amber"));
    }

    const plot = s("g", { class: "oc-krill-plot", "data-cr-chart": "paired-estimates" },
      ...[0, 100, 200, 300, 400].flatMap(value => {
        const tick = x + value * scale;
        return [
          line(`M${tick} 96V382`, value === 0 ? "rule" : "rule oc-krill-grid"),
          label(tick, 413, String(value), "label fog", "middle"),
        ];
      }),
      row(pairs[0], 0),
      s("g", { class: "oc-krill-later" },
        ...pairs.slice(1).map((pair, i) => row(pair, i + 1)),
        text(28, 453, result, "amber oc-krill-key")));

    const graphic = art("Paired estimates of carbon release in 2009", [
      description,
      text(28, 36, "2009  /  mmol C per square metre per day", "fog oc-krill-unit"),
      rect(735, 18, 30, 15, "cyan"),
      text(779, 36, "Phytoplankton", "cyan oc-krill-key"),
      rect(1031, 18, 30, 15, "amber"),
      text(1075, 36, "Krill", "amber oc-krill-key"),
      text(28, 76, omitted, "fog oc-krill-note"),
      plot,
    ]);
    graphic.setAttribute("aria-labelledby", "oc-krill-description");

    function showStep(n) {
      const expanded = n > 0;
      plot.classList.toggle("oc-krill-expanded", expanded);
      const shown = expanded ? pairs : pairs.slice(0, 1);
      description.textContent = [
        "Antarctic Peninsula carbon release in 2009, in mmol C per square metre per day, on a shared zero to 400 scale.",
        ...shown.map(([date, phyto, krill]) => `${date}: phytoplankton ${phyto.toFixed(2)}, krill ${krill.toFixed(2)}.`),
        omitted,
        ...(expanded ? [result] : []),
      ].join(" ");
    }

    showStep(0);
    return frame({
      id, tag: "Local field estimates", group: "What the sampler misses",
      title: "Krill can out-release phytoplankton",
      lead: "These local estimates were reported in a then-submitted study.",
      graphic, source: "Duarte 2010 · PDF p. 32 · Antarctic Peninsula estimates",
      steps: ["Compare the four complete dates"],
      onStep: showStep,
    });
  },
});
