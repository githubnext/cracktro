window.CracktroDeck.slide({
  id: "water-properties",
  scope: true,
  build({ art, slide, label, text, line, rect, dot, reveal, plot, plotMark }) {
    const fit = sc => .31 * 6 ** 2 * Math.sqrt(660 / sc);
    const zero = 505;
    const scale = 62;
    const [fresh, sea] = [fit(600), fit(660)];
    const drop = (100 * (1 - sea / fresh)).toFixed(1);
    const visual = art(`Synthetic comparison at the same 6 meters per second wind and 20 degrees Celsius. One wind arrow branches into fresh water, Schmidt number 600, and seawater at 35 per mille, Schmidt number 660. From a shared zero, modeled transfer velocity is ${fresh.toFixed(2)} centimeters per hour in fresh water and ${sea.toFixed(2)} in seawater, ${drop} percent less. For either water type, multiply its own velocity by solubility and the CO₂ partial-pressure gap to obtain net flux. The sign of the gap sets the direction.`, [
      label(45, 37, "SYNTHETIC COMPARISON  /  SAME 6 m/s WIND · SAME 20 °C · EQ. 3", "mist"),
      label(45, 170, "WIND 6 m/s", "lime"),
      line("M45 185H172C200 185 180 120 205 120m-17-10 17 10-17 10", "wind"),
      line("M172 185C200 185 180 250 205 250m-17-10 17 10-17 10", "wind"),
      ...[[82, "FRESH WATER", 600, false], [212, "SEAWATER · 35‰", 660, true]].flatMap(([y, name, sc, salt]) => [
        rect(215, y, 260, 76, "deep", 8),
        rect(215, y, 260, 9, "shelf", 4),
        label(233, y + 39, name),
        label(233, y + 65, `SCHMIDT ${sc}`, "mist"),
        ...(salt ? [[438, 24], [456, 40], [434, 54], [458, 64], [444, 34]].map(([cx, dy]) => dot(cx, y + dy, 4, "mist")) : []),
        line(`M475 ${y + 38}H${zero}`),
      ]),
      label(45, 330, "HIGHER Sc → SLOWER TRANSFER", "mist"),
      line(`M${zero} 70V305`),
      label(zero + 14, 330, "MODELED TRANSFER VELOCITY k, cm/h, FROM ZERO", "mist"),
      plot("water-transfer-velocity", [
        reveal(0, [
          ...[[100, fresh], [230, sea]].flatMap(([y, k]) => [
            rect(zero, y, k * scale, 40, "foam grow", 5, plotMark),
            text(zero + k * scale - 18, y + 30, `${k.toFixed(2)} cm/h`, "ink", "end"),
          ]),
          line(`M${zero + sea * scale} 145V225`, "rule dash"),
          label(zero + sea * scale + 62, 197, `−${drop}%`, "mist"),
        ]),
      ]),
      reveal(1, [
        rect(45, 386, 1350, 138, "deep", 14),
        label(70, 423, "FOR ONE WATER TYPE AT A TIME", "mist"),
        text(70, 479, "Net CO₂ flux"),
        text(292, 479, "=", "mist"),
        text(359, 479, "Its transfer velocity k", "foam"),
        text(669, 479, "×", "mist"),
        text(731, 479, "Its solubility"),
        text(933, 479, "×", "mist"),
        text(996, 479, "Its CO₂ pressure gap"),
        label(996, 509, "SIGN SETS DIRECTION", "mist"),
      ]),
    ]);
    return { ...slide({
      tag: "08 / Transfer to another setting", title: "At the same wind, seawater slows modeled transfer.",
      lead: "Seawater’s higher Schmidt number slows transfer; net CO₂ flux still needs solubility and the pressure gap.", visual,
      source: "WANNINKHOF 1992 · SYNTHETIC CASES · EQ. 3 · APPENDIX A1 (SCHMIDT) · A2 (SOLUBILITY)",
      steps: ["Use the transfer velocity for your water type, then multiply by solubility and the CO₂ pressure gap. The gap’s sign sets direction."],
    }), group: "What wind leaves out" };
  },
});
