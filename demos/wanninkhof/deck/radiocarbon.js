window.CracktroDeck.slide({
  id: "radiocarbon",
  scope: true,
  build({ art, slide, label, text, line, rect, dot, reveal, plot, graph, trace }) {
    const inventoryX = value => 235 + value * 13;
    const field = graph({
      left: 867, top: 100, width: 510, height: 298, xmax: 18, ymax: 110,
      xticks: [0, 6, 12, 18], yticks: [0, 25, 50, 75, 100],
    });
    const fieldPoints = [[11.8, 17], [12, 18], [12.1, 22], [12, 29], [17.5, 54]];
    const cases = [
      ["Global · bomb ¹⁴C", "7.4 m/s mean wind", 21.9, 3.3, "21.9 ± 3.3", 155],
      ["Global · natural ¹⁴C", "7.4 m/s mean wind", 21.2, 5, "21.2 ± 5.0", 257],
      ["Red Sea · bomb ¹⁴C", "4.7 m/s mean wind", 9.11, 2.3, "9.11 ± 2.3", 359],
    ];
    const visual = art("Left: three radiocarbon-based estimates at reference Schmidt number 660. Right, after advancing: five high-wind field points from Figure 1 fall below the short-term fit normalized to Schmidt number 600.", [
      rect(0, 0, 752, 506, "deep", 16),
      plot("radiocarbon-estimates", [
        label(37, 60, "INVENTORY ESTIMATES  /  Sc 660  /  CM/H", "foam"),
        ...[0, 5, 10, 15, 20, 25, 30].flatMap(k => [
          line(`M${inventoryX(k)} 91V394`), text(inventoryX(k), 433, String(k), "axis-label mist", "middle"),
        ]),
        ...cases.map(([name, wind, k, err, value, y], i) => reveal(i === 0 ? 0 : 1, [
          text(37, y - 10, name, "axis-label"), label(37, y + 22, wind, "mist"),
          line(`M${inventoryX(k - err)} ${y}H${inventoryX(k + err)}m0-14v28 M${inventoryX(k - err)} ${y - 14}v28`, "steady"),
          dot(inventoryX(k), y, 10, "foam"), text(725, y + 7, value, "axis-label", "end"),
        ])),
        label(37, 478, "WHISKERS: ESTIMATED INVENTORY UNCERTAINTY", "mist"),
      ]),
      reveal(1, [
        rect(774, 0, 666, 506, "deep", 16),
        label(811, 60, "HIGH-WIND CHECK  /  Sc 600  /  CM/H", "mist"),
        plot("field-versus-fit", [
          ...field.axes,
          trace(field.curve(u => .31 * u ** 2 * Math.sqrt(660 / 600))),
          ...fieldPoints.map(([u, k]) => dot(field.x(u), field.y(k), 8, "pink")),
        ]),
        label(1377, 458, "WIND AT 10 m  /  m/s", "mist", "end"),
        label(811, 486, "EQ. 3 FIT", "lime"),
        label(998, 486, "APPROX. FIELD POINTS FROM FIG. 1", "pink"),
      ]),
    ]);
    return { ...slide({
      tag: "03 / The evidence", title: "Radiocarbon anchors the curve.",
      lead: "The inventories constrain long-term exchange. They do not measure a single gust.", visual,
      source: "LEFT: TEXT, P. 7376 · RIGHT: FIG. 1, P. 7374 · DIFFERENT SCHMIDT REFERENCES FOR THE TWO PANELS",
      steps: ["Compare the three inventory estimates, then see the field results fall below the short-term fit at high winds."],
    }), group: "How the curve was calibrated" };
  },
});
