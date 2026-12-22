window.CracktroDeck.slide({
  id: "water-properties",
  scope: true,
  build({ art, slide, label, text, line, rect, dot, trace, reveal, plot, plotMark }) {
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
        reveal(1, [
          trace(`M${zero + fresh * scale} 140V300C${zero + fresh * scale} 360 1160 360 1160 420`, "steady"),
          trace(`M${zero + sea * scale} 270C${zero + sea * scale} 350 1160 360 1160 420`, "steady"),
        ]),
      ]),
      reveal(1, [
        rect(45, 400, 90, 112, "deep", 10),
        rect(45, 440, 90, 72, "shelf", 10),
        ...[[66, 462], [92, 478], [114, 458], [74, 494], [108, 494]].map(([cx, cy]) => dot(cx, cy, 6, "mist")),
        text(160, 445, "Solubility"),
        label(160, 480, "DISSOLVED CO₂ PER UNIT PRESSURE", "mist"),
        text(538, 458, "×", "mist", "middle"),
        rect(585, 412, 70, 7, "mist", 3),
        rect(585, 490, 70, 7, "mist", 3),
        label(667, 421, "AIR", "mist"),
        label(667, 499, "WATER", "mist"),
        rect(617, 432, 6, 44, "mist"),
        line("M620 423l-12 15h24z", "mist"),
        line("M620 486l-12-15h24z", "mist"),
        text(760, 445, "CO₂ pressure gap"),
        label(760, 480, "ITS SIGN SETS DIRECTION", "mist"),
        line("M1070 452H1126"),
        label(1118, 395, "ONE k PER CASE", "mist", "end"),
        dot(1160, 452, 32, "deep"),
        line("M1128 452a32 32 0 1 0 64 0a32 32 0 1 0-64 0", "steady"),
        text(1160, 463, "×", "foam", "middle"),
        line("M1192 452H1232m-17-10 17 10-17 10"),
        text(1244, 445, "Net CO₂ flux"),
        label(1244, 480, "NOT k ALONE", "mist"),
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
