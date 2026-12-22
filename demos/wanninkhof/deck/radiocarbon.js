window.CracktroDeck.slide({
  id: "radiocarbon",
  scope: true,
  build({ art, slide, label, text, line, rect, dot, reveal, plot }) {
    const x = value => 398 + value * 24;
    const cases = [
      ["Global · bomb ¹⁴C", "7.4 m/s mean wind", 21.9, 3.3, "21.9 ± 3.3", 155],
      ["Global · natural ¹⁴C", "7.4 m/s mean wind", 21.2, 5, "21.2 ± 5.0", 257],
      ["Red Sea · bomb ¹⁴C", "4.7 m/s mean wind", 9.11, 2.3, "9.11 ± 2.3", 359],
    ];
    const visual = art("Radiocarbon-based transfer estimates in centimeters an hour. Global bomb: 21.9 plus or minus 3.3 at 7.4 meters per second. Advance for the natural and Red Sea estimates.", [
      rect(0, 0, 1440, 491, "deep", 16),
      plot("radiocarbon-estimates", [
        label(398, 60, "ESTIMATED CO₂ TRANSFER VELOCITY  /  CM/H", "foam"),
        ...[0, 5, 10, 15, 20, 25, 30].flatMap(k => [
          line(`M${x(k)} 91V394`), text(x(k), 433, String(k), "axis-label mist", "middle"),
        ]),
        ...cases.map(([name, wind, k, err, value, y], i) => reveal(i === 0 ? 0 : 1, [
          text(37, y - 10, name), label(37, y + 22, wind, "mist"),
          line(`M${x(k - err)} ${y}H${x(k + err)}m0-14v28 M${x(k - err)} ${y - 14}v28`, i === 0 ? "wind" : "steady"),
          dot(x(k), y, 11, i === 0 ? "lime" : "foam"), text(1372, y + 7, value, "label", "end"),
        ])),
        label(398, 468, "WHISKERS: INVENTORY UNCERTAINTY ESTIMATES", "mist"),
      ]),
      reveal(1, label(22, 532, "HIGH-WIND FIELD POINTS AT 12–17 M/S FALL BELOW THE FIT IN FIG. 1.", "pink")),
    ]);
    return { ...slide({
      tag: "03 / The evidence", title: "Radiocarbon anchors the curve.",
      lead: "The inventories constrain long-term exchange. They do not measure a single gust.", visual,
      source: "FIG. 1, PP. 7374–7377 · NUMBERS FROM THE TEXT, P. 7376, AT THE 660 REFERENCE",
      steps: ["Compare all three radiocarbon estimates and keep the high-wind field mismatch in view."],
    }), group: "How the curve was calibrated" };
  },
});
