window.CracktroDeck.slide({
  id: "radiocarbon",
  scope: true,
  build({ art, slide, label, text, line, rect, dot, reveal, plot, graph, trace }) {
    const inventoryX = value => 721 + value * 22;
    const cases = [
      { name: "Global bomb ¹⁴C", k: 21.9, spread: 3.3, precision: 1, y: 171 },
      { name: "Global natural ¹⁴C", k: 21.2, spread: 5, precision: 1, y: 259 },
      { name: "Red Sea bomb ¹⁴C", k: 9.11, spread: 2.3, precision: 2, y: 376 },
    ];
    const estimate = ({ k, spread, precision }) => `${k.toFixed(precision)} ± ${spread.toFixed(1)}`;
    const globalCases = cases.slice(0, 2);
    const overlapLeft = inventoryX(Math.max(...globalCases.map(({ k, spread }) => k - spread)));
    const overlapRight = inventoryX(Math.min(...globalCases.map(({ k, spread }) => k + spread)));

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
      reveal(1, cases.flatMap((row, i) => [
        text(23, 109 + i * 75, row.name, "mist"),
        label(23, 137 + i * 75, `${estimate(row)} cm/h`, "mist"),
      ])),
      reveal(2, [
        line("M23 339H366"),
        label(23, 386, "NEXT / WEIGH THE WINDS", "lime"),
        text(23, 430, "What changes if strong"),
        text(23, 466, "winds count for more?"),
      ]),

      plot("radiocarbon-estimates", [
        reveal(0, [
          label(447, 55, "LONG-TERM TRANSFER SPEED (cm/h)", "mist"),
          rect(overlapLeft, 124, overlapRight - overlapLeft, 175, "shelf", 5),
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
          label((overlapLeft + overlapRight) / 2, 329, "OVERLAP", "foam", "middle"),
          text(447, 500, "Whiskers: estimated uncertainty, not confidence intervals.", "mist"),
        ], 0),
      ]),
      plot("field-versus-fit", [
        reveal(1, [
          label(447, 55, "02 / FIELD CHECK · TRANSFER SPEED (cm/h) · Sc 600", "mist"),
          ...field.axes,
          trace(field.curve(fit)),
          label(field.x(16) - 16, field.y(fit(16)) - 10, "SHORT-TERM FIT (EQ. 3)", "lime", "end"),
          ...fieldPoints.map(([u, k]) => dot(field.x(u), field.y(k), 7, "pink")),
          label(512, 502, "APPROX. FIELD POINTS FROM FIG. 1", "pink"),
          label(1377, 502, "WIND AT 10 m (m/s)", "mist", "end"),
        ]),
        reveal(2, [
          line(`M${pointX} ${pointY + 11}V${field.y(0)}`, "rule dash"),
          line(`M${pointX} ${fitY}H${bracketX}V${pointY}H${pointX + 10}`, "steady"),
          text(bracketX + 16, fitY + 8, `≈${Math.round(predicted)} cm/h fit`, "lime"),
          label(bracketX + 16, (fitY + pointY) / 2 + 7, `AT ${wind} m/s`, "mist"),
          text(bracketX + 16, pointY + 8, `≈${measured} cm/h field point`, "pink"),
        ]),
      ]),
    ]);
    return {
      ...slide({
        tag: "03 / The evidence", title: "Radiocarbon overlap. A high-wind gap.",
        lead: "Carbon-14 anchors the long-term fit. Field measurements check the curve at stronger winds.", visual,
        source: "WANNINKHOF (1992) · INVENTORIES: P. 7376, Sc 660 · FIELD: FIG. 1 AND EQ. 3, SCALED TO Sc 600",
        steps,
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
