window.CracktroDeck.slide({
  id: "water-properties",
  scope: true,
  build({ hbib, h, art, slide, label, text, line, rect, dot, reveal, plot, plotMark, trace }) {
    const fit = sc => .31 * 6 ** 2 * Math.sqrt(660 / sc);
    const zero = 462;
    const scale = 39;
    const [fresh, sea] = [fit(600), fit(660)];
    const drop = (100 * (1 - sea / fresh)).toFixed(1);
    const rows = [
      { y: 175, name: "FRESH WATER", sc: 600, k: fresh },
      { y: 365, name: "SEAWATER · 35‰", sc: 660, k: sea, salty: true },
    ];
    const title = h("span", {}, "Seawater slows modeled transfer.");
    const lead = h("span", {}, "Hold wind and temperature fixed. The higher Schmidt number means slower transfer across the surface.");
    const visual = art(`Synthetic comparison at the same 6 meters per second wind and 20 degrees Celsius. One wind arrow branches into fresh water, Schmidt number 600, and seawater at 35 per mille, Schmidt number 660. From a shared zero, modeled transfer velocity is ${fresh.toFixed(2)} centimeters per hour in fresh water and ${sea.toFixed(2)} in seawater, ${drop} percent less. Each row has its own net flux calculation: multiply its velocity by its solubility and its CO₂ partial-pressure gap. The sign of the gap sets the direction.`, [
      label(33, 37, "SYNTHETIC  /  SAME WIND · SAME 20 °C · EQ. 3", "mist"),
      label(33, 244, "WIND 6 m/s", "lime"),
      line("M33 270H164C190 270 179 175 208 175m-17-10 17 10-17 10", "wind"),
      line("M164 270C190 270 179 365 208 365m-17-10 17 10-17 10", "wind"),
      ...rows.flatMap(({ y, name, sc, salty }) => [
        rect(219, y - 54, 220, 108, "deep", 9),
        line(`M219 ${y - 36}q22-10 44 0t44 0t44 0t44 0t44 0`, "steady"),
        label(234, y + 1, name),
        label(234, y + 31, `SCHMIDT ${sc}`, "mist"),
        ...(salty ? [[389, 20], [416, 25], [401, 38], [422, 40]].map(([cx, dy]) => dot(cx, y + dy, 3, "mist")) : []),
        line(`M439 ${y}H${zero}`),
      ]),
      line(`M${zero} 116V425`),
      label(zero, 455, "0", "mist", "middle"),
      label(zero, 99, "MODELED TRANSFER VELOCITY", "foam"),
      plot("water-transfer-velocity", [
        reveal(0, [
          ...rows.flatMap(({ y, k }) => [
            rect(zero, y - 24, k * scale, 48, "foam grow", 5, plotMark),
            text(zero + k * scale - 16, y + 9, `${k.toFixed(2)} cm/h`, "ink", "end"),
          ]),
          line(`M${zero + sea * scale} 205V335`, "rule dash"),
          label(zero + sea * scale - 15, 277, `−${drop}%`, "mist", "end"),
        ]),
      ]),
      reveal(1, [
        label(949, 99, "WHAT ELSE SETS NET CO₂ FLUX?", "mist"),
        ...rows.flatMap(({ y, k }) => [
          trace(`M${zero + k * scale} ${y}H944`, "steady"),
          text(965, y - 12, "× Solubility", "mist"),
          text(965, y + 29, "× CO₂ pressure gap", "mist"),
          rect(1250, y - 48, 171, 96, "deep", 8),
          line(`M1250 ${y}q14-8 28 0t28 0t28 0t28 0t28 0t28 0`, "steady"),
          trace(`M1323 ${y - 30}v60m-9-10 9 10 9-10M1323 ${y - 30}m-9 10 9-10 9 10`, "caution"),
          text(1363, y + 13, "?", "value pink", "middle"),
          label(1335, y + 81, "NET FLUX UNKNOWN", "mist", "middle"),
        ]),
        label(949, 483, "THE PRESSURE GAP SETS DIRECTION", "mist"),
      ]),
    ]);
    return { ...slide({
      tag: "08 / Transfer to another setting", title, lead, visual, focus: [0, .08, .72, .84],
      source: [hbib("wanninkhof-1992", "WANNINKHOF 1992"), " · SYNTHETIC CASES · EQ. 3 · APPENDIX A1 (SCHMIDT) · A2 (SOLUBILITY)"],
      steps: ["Use the transfer velocity for your water type, then multiply by solubility and the CO₂ pressure gap. The gap’s sign sets direction."],
      onStep(n) {
        title.textContent = n ? "Slower transfer doesn’t tell you the CO₂ flux." : "Seawater slows modeled transfer.";
        lead.textContent = n ? "To estimate flux, finish the calculation for each water type separately."
          : "Hold wind and temperature fixed. The higher Schmidt number means slower transfer across the surface.";
      },
    }), group: "What wind leaves out" };
  },
});
