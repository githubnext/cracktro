window.CracktroDeck.slide({
  id: "water-properties",
  scope: true,
  build({ art, slide, label, text, line, rect, reveal, plot, plotMark }) {
    const fit = sc => .31 * 6 ** 2 * Math.sqrt(660 / sc);
    const visual = art("At a modeled six meters per second and 20 degrees Celsius, Schmidt scaling gives transfer velocities of 11.70 centimeters per hour in fresh water and 11.16 in seawater. Net flux then multiplies transfer velocity by solubility and the partial pressure difference.", [
      label(45, 37, "MODELED CO₂ TRANSFER VELOCITY  /  6 m/s WIND, 20 °C", "mist"),
      rect(0, 67, 1440, 279, "deep", 16),
      plot("water-transfer-velocity", [
        line("M500 100v215"),
        ...[[600, 150, "FRESH WATER", "foam"], [660, 268, "SEAWATER · 35‰", "lime"]].flatMap(([sc, y, name, fill]) => [
          line(`M58 ${y - 10}h137m-17-10 17 10-17 10`, "steady"),
          label(228, y, name, fill),
          label(228, y + 32, `SCHMIDT ${sc}`, "mist"),
          reveal(0, [
            rect(500, y - 20, fit(sc) * 62, 33, `${fill} grow`, 5, plotMark),
            text(1383, y + 9, `${fit(sc).toFixed(2)} cm/h`, fill, "end"),
          ]),
        ]),
      ]),
      reveal(1, [
        line("M500 346v36h-78v39"),
        text(45, 470, "Net CO₂ flux =", "foam"),
        rect(265, 422, 317, 76, "deep", 12),
        text(292, 470, "Transfer velocity"),
        text(610, 470, "×", "mist"),
        rect(656, 422, 236, 76, "shelf", 12),
        text(678, 470, "Solubility", "lime"),
        text(921, 470, "×", "mist"),
        rect(960, 422, 438, 76, "deep", 12),
        text(985, 470, "CO₂ partial-pressure gap"),
      ]),
    ]);
    return { ...slide({
      tag: "08 / Transfer to another setting", title: "The water changes the wind’s effect.",
      lead: "Schmidt number captures how readily a gas diffuses relative to how water flows.", visual,
      source: "1992 EQ. 3 AND APPENDIX: SCHMIDT SCALING (A1) · SOLUBILITY (A2)",
      steps: ["Separate the Schmidt number used to scale transfer velocity from solubility used to calculate flux."],
    }), group: "What wind leaves out" };
  },
});
