window.CracktroDeck.slide({
  id: "radiocarbon",
  scope: true,
  css: `
    .field-context { --cr-tween: opacity .55s ease; }
    .gust[data-step="2"] .field-context { opacity: .55; }
    .cr-still .field-context { --cr-tween: none; }
    @media (prefers-reduced-motion: reduce) { .field-context { --cr-tween: none; } }
  `,
  build({ hbib, h, s, art, slide, label, text, line, rect, dot, reveal, plot, graph, trace }) {
    const inventoryX = value => 721 + value * 22;
    const cases = [
      { name: "Global bomb ¹⁴C", k: 21.9, spread: 3.3, precision: 1, y: 171 },
      { name: "Global natural ¹⁴C", k: 21.2, spread: 5, precision: 1, y: 259 },
      { name: "Red Sea bomb ¹⁴C", k: 9.11, spread: 2.3, precision: 2, y: 376 },
    ];
    const estimate = ({ k, spread, precision }) => `${k.toFixed(precision)} ± ${spread.toFixed(1)}`;
    const globalCases = cases.slice(0, 2);
    const overlapLow = Math.max(...globalCases.map(({ k, spread }) => k - spread));
    const overlapHigh = Math.min(...globalCases.map(({ k, spread }) => k + spread));
    const insetX = value => 30 + value * 10;
    const title = h("span", {}, "Carbon-14 anchors the long-term fit.");

    const field = graph({
      left: 512, top: 86, width: 865, height: 331, xmax: 18, ymax: 110,
      xticks: [0, 6, 12, 18], yticks: [0, 25, 50, 75, 100],
    });
    const highlighted = [12, 18];
    const fieldPoints = [[11.8, 17], highlighted, [12.1, 22], [12, 29], [17.5, 54]];
    const fit = u => .31 * u ** 2 * Math.sqrt(660 / 600);
    const [wind, measured] = highlighted;
    const predicted = fit(wind);
    const pointX = field.x(wind);
    const pointY = field.y(measured);
    const fitY = field.y(predicted);
    const bracketX = pointX + 40;
    const steps = [
      "Keep the estimates in view while the main plot switches to Figure 1 field measurements and the short-term fit, both at Schmidt number 600.",
      "At 12 m/s, a plotted field point is about 18 cm/h and the curve is about 47 cm/h. The bracket shows a gap, not a significance test.",
    ];
    const visual = art("First, the uncertainty ranges for two global radiocarbon estimates overlap at Schmidt number 660. Then, on separate axes at Schmidt number 600, high-wind field points sit below the short-term fit. At 12 meters per second, the highlighted field point is about 18 centimeters per hour and the curve is about 47.", [
      line("M406 43V496"),
      label(23, 55, "01 / INVENTORIES · Sc 660", "foam"),
      reveal(0, [
        text(23, 158, "Two global", "value"),
        text(23, 216, "ranges overlap.", "value"),
        text(23, 280, "Same mean wind: 7.4 m/s.", "mist"),
        text(23, 367, "Red Sea: a different region", "mist"),
        text(23, 404, "and a lower mean (4.7 m/s).", "mist"),
      ], 0),
      reveal(1, [s("g", { class: "field-context" }, [
        text(23, 108, "Global ranges overlap", "mist"),
        rect(insetX(overlapLow), 127, insetX(overlapHigh) - insetX(overlapLow), 168, "shelf", 5),
        ...globalCases.flatMap(({ k, spread, name }, i) => {
          const y = 172 + i * 96;
          const x1 = insetX(k - spread), x2 = insetX(k + spread);
          return [
            label(23, y - 28, name, "mist"),
            line(`M${x1} ${y}H${x2}M${x1} ${y - 10}v20M${x2} ${y - 10}v20`, "steady"),
            dot(insetX(k), y, 7, "foam"),
          ];
        }),
        line("M30 319H330"),
        ...[0, 10, 20, 30].map(k => text(insetX(k), 350, String(k), "axis-label mist", "middle")),
        label(23, 391, "cm/h · INVENTORY UNCERTAINTY", "mist"),
      ])]),

      plot("radiocarbon-estimates", [
        reveal(0, [
          label(447, 55, "LONG-TERM TRANSFER SPEED (cm/h)", "mist"),
          rect(inventoryX(overlapLow), 124, inventoryX(overlapHigh) - inventoryX(overlapLow), 175, "shelf", 5),
          ...[0, 10, 20, 30].flatMap(k => [
            line(`M${inventoryX(k)} 102V409`), text(inventoryX(k), 439, String(k), "axis-label mist", "middle"),
          ]),
          ...cases.flatMap((row, i) => {
            const { name, k, spread, y } = row;
            const left = inventoryX(k - spread);
            const right = inventoryX(k + spread);
            return [
              text(447, y - 10, name), label(447, y + 21, estimate(row), "mist"),
              trace(`M${left} ${y}H${right}M${left} ${y - 11}v22M${right} ${y - 11}v22`, i < 2 ? "steady" : "rule"),
              dot(inventoryX(k), y, 9, i < 2 ? "foam" : "mist"),
            ];
          }),
          label(inventoryX((overlapLow + overlapHigh) / 2), 329, "OVERLAP", "foam", "middle"),
          text(447, 500, "Whiskers: estimated uncertainty, not confidence intervals.", "mist"),
        ], 0),
      ]),
      plot("field-versus-fit", [
        reveal(1, [
          label(447, 55, "02 / FIELD CHECK · TRANSFER SPEED (cm/h) · Sc 600", "mist"),
          s("g", { class: "field-context" }, [
            ...field.axes,
            trace(field.curve(fit)),
            label(field.x(16) - 16, field.y(fit(16)) - 10, "SHORT-TERM FIT (EQ. 3)", "lime", "end"),
            ...fieldPoints.map(([u, k]) => dot(field.x(u), field.y(k), 7, "pink")),
          ]),
          label(1377, 502, "WIND AT 10 m (m/s)", "mist", "end"),
        ]),
        reveal(1, [label(512, 502, "APPROX. FIELD POINTS FROM FIG. 1", "pink")], 1),
        reveal(2, [
          rect(pointX - 10, fitY, bracketX - pointX + 10, pointY - fitY, "shelf"),
          trace(`M${pointX - 23} ${fitY}H${bracketX}V${pointY}H${pointX - 23}`, "steady"),
          dot(pointX, fitY, 8, "lime"), dot(pointX, pointY, 8, "pink"),
          text(pointX - 44, fitY - 42, `≈${Math.round(predicted - measured)} cm/h`, "big foam", "end"),
          label(pointX - 44, fitY - 10, "FIT MINUS FIELD ESTIMATE", "foam", "end"),
          text(bracketX + 16, fitY + 8, `≈${Math.round(predicted)} cm/h fit`, "lime"),
          label(bracketX + 16, (fitY + pointY) / 2 + 7, `AT ${wind} m/s`, "mist"),
          text(bracketX + 16, pointY + 8, `≈${measured} cm/h field point`, "pink"),
          label(512, 502, "FIG. 1 · NOT A SIGNIFICANCE TEST", "mist"),
        ]),
      ]),
    ]);
    return {
      ...slide({
        tag: "03 / The evidence", title, focus: [.27, 0, .73, 1],
        lead: "The global inventories and the field measurements test different parts of the model.", visual,
        source: [hbib("wanninkhof-1992", "WANNINKHOF (1992)"), " · INVENTORIES: P. 7376, Sc 660 · FIELD: FIG. 1 AND EQ. 3, SCALED TO Sc 600"],
        steps,
        onStep(n) {
          title.textContent = ["Carbon-14 anchors the long-term fit.", "How well does the fit travel to strong winds?",
            "The fit overshoots one high-wind field point."][n];
        },
      }),
      group: "How the curve was calibrated",
      notes: [
        "What: The two global radiocarbon estimates overlap within their estimated inventory uncertainties at Sc 660.",
        "Why: The separate Sc 600 comparison shows field points below the short-term curve, not a significance test.",
        "When: Point to the bracket at 12 m/s, then ask what happens when strong winds count for more.",
      ].join("\n"),
    };
  },
});
