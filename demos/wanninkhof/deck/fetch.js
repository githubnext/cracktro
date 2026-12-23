window.CracktroDeck.slide({
  id: "fetch",
  scope: true,
  css: `
    .gust svg .tank-footprint { fill: var(--shelf); stroke: var(--foam); stroke-width: 4; }
    .gust[data-step="2"] svg .tank-footprint { fill: var(--deep); }
    .gust svg .tank-weir { fill: none; stroke: var(--foam); stroke-width: 2; opacity: .48; }
    .gust svg .tank-link { stroke-width: 3; }
    .gust svg .tank-air { stroke-width: 4; opacity: .72; }
    .gust svg .tank-mark { fill: var(--ocean); stroke-width: 5; stroke-dasharray: none; }
    html.motion-off .tank-survey :is(.draw,.reveal),
    .cr-still .tank-survey :is(.draw,.reveal) { animation: none; }
  `,
  build({ hbib, h, s, art, slide, label, text, line, trace, rect, reveal, plot, plotMark }) {
    const start = 110;
    const end = 1330;
    const alongTank = meters => start + (end - start) * meters / 100;
    const station = alongTank(80);
    const transfer = cmPerHour => 170 + 37 * (cmPerHour - 40);
    const average = transfer(54);
    const local = transfer(61);
    const rulerY = 417;
    const opening = "Would one probe match the whole tank?";
    const openingLead = "Fetch is the distance wind has blown over water. Compare one station with the entire tank.";
    const title = h("span", {}, opening);
    const lead = h("span", {}, openingLead);
    const descriptions = [
      "Plan of a 100 meter wind-wave tank at about 19 meters per second. The top ruler measures distance downwind, from left to right.",
      "A square marks the sampling station 80 meters downwind. The outline shows the full tank used for the average. A separate gas transfer ruler appears without either estimate.",
      "At about 19 meters per second, leaders connect the full tank and the station to two marks on a separate gas transfer ruler. At Schmidt number 600, the whole tank average is about 54 centimeters per hour and the station estimate about 61, a gap of about 7. These estimates were read from Figure 2 and do not establish an ocean correction.",
    ];
    const visual = art(descriptions[0], s("g", { class: "tank-survey" }, [
      label(start, 35, "DISTANCE DOWNWIND (m)", "mist"),
      label(end, 35, "100 m WIND–WAVE TANK / PLAN VIEW", "mist", "end"),
      line(`M${start} 82H${end}M${start} 72v20M${end} 72v20`),
      text(start, 67, "0 m", "axis-label mist"),
      text(end, 67, "100 m", "axis-label mist", "end"),
      rect(start, 112, end - start, 153, "tank-footprint", 8),
      line(`M${start + 18} 126V251M${end - 18} 126V251`, "tank-weir"),
      line("M162 210H998m-20-10 20 10-20 10", "steady tank-air"),
      label(162, 190, "WIND OVER WATER / ≈19 m/s", "foam"),
      plot("tank-station", reveal(1, [
        trace(`M${station} 77V265`, "caution tank-link"),
        rect(station - 11, 177, 22, 22, "caution tank-mark"),
        text(station, 67, "80 m", "pink", "middle"),
        label(station + 21, 195, "SAMPLING STATION", "pink"),
      ])),
      plot("tank-transfer-pair", [
        reveal(1, [
          label(170, 369, "GAS TRANSFER (cm/h, Sc 600)", "mist"),
          line(`M170 ${rulerY}H1280`),
          ...[40, 50, 60, 70].flatMap(value => [
            line(`M${transfer(value)} ${rulerY}v11`),
            text(transfer(value), 452, String(value), "axis-label mist", "middle"),
          ]),
        ]),
        reveal(2, [
          trace(`M${start + 8} 265v61H${average}v${rulerY - 326}`, "steady tank-link"),
          trace(`M${station} 265v61H${local}v${rulerY - 326}`, "caution tank-link"),
          label(170, 312, "WHOLE TANK AVERAGE", "foam"),
          label(station + 15, 312, "80 m ESTIMATE", "pink"),
          line(`M${average} ${rulerY - 13}l12 22h-24Z`, "steady tank-mark", plotMark),
          rect(local - 9, rulerY - 9, 18, 18, "caution tank-mark", 0, plotMark),
          text(average - 23, 407, "≈54", "foam value", "end"),
          text(local + 23, 407, "≈61", "pink value"),
          trace(`M${average} 462v10H${local}v-10`, "steady tank-link"),
          text((average + local) / 2, 508, "≈7 cm/h apart", "", "middle"),
          label(170, 508, "TANK ONLY / NO OCEAN CORRECTION", "mist"),
        ]),
      ]),
    ]));
    return { ...slide({
      tag: "05 / Check the tank", title,
      lead, visual,
      source: [hbib("wanninkhof-1992", "WANNINKHOF (1992)"), " · FIG. 2, P. 7374 · VALUES ESTIMATED FROM PLOTTED MARKS"],
      steps: descriptions.slice(1),
      onStep(n) {
        title.textContent = n === 2 ? "At the same wind, the station read higher." : opening;
        lead.textContent = n === 2
          ? "One pair from Fig. 2 at ≈19 m/s. Both estimates use the same reference (Schmidt number 600)."
          : openingLead;
        visual.setAttribute("aria-label", descriptions[n]);
      },
    }), group: "Field checks",
    notes: "What: Follow the tank outline and the 80 m probe to their separate marks on the same transfer ruler.\nWhy: Compare two estimates at one wind speed without treating probe distance as an explanation.\nWhen: Move from the tank to the question of instrument siting at Pyramid Lake.",
    };
  },
});
