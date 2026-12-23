window.CracktroDeck.slide({
  id: "surface",
  scope: true,
  css: `
    .surface-high, .surface-low, .surface-reference, .surface-turn, .surface-wide {
      transition: transform .55s cubic-bezier(.25,.65,.25,1);
    }
    [data-step="0"] .surface-turn { transform: rotate(180deg); }
    [data-step="1"] .surface-high, [data-step="2"] .surface-high { transform: translateY(145px); }
    [data-step="1"] .surface-low, [data-step="2"] .surface-low { transform: translateY(-145px); }
    [data-step="2"] .surface-reference { transform: translateX(-188px); }
    .surface-wide { transform: scaleX(.28); opacity: 0; }
    [data-step="2"] .surface-wide { transform: scaleX(1); opacity: 1; }
    :is(.cr-still,.motion-off) :is(.surface-high,.surface-low,.surface-reference,.surface-turn,.surface-wide) {
      transition: none;
    }
    @media (prefers-reduced-motion: reduce) {
      :is(.surface-high,.surface-low,.surface-reference,.surface-turn,.surface-wide) { transition: none; }
    }
  `,
  build({ s, art, slide, label, text, line, rect, reveal, sea }) {
    const seaLine = "M0 264C164 235 270 291 427 264S681 237 824 264 1046 287 1193 264 1350 242 1440 264";
    const upward = "M0-120 78-48H41V118H-41V-48H-78Z";
    const visual = art("An air–sea cross section. The net CO₂ arrow points from higher to lower partial pressure. At the same pressure gap, the wider arrow compares stronger wind against the original wind.", [
      rect(0, 28, 1440, 464, "deep", 0),
      line(`${seaLine}V492H0Z`, "shelf"),
      line(seaLine, "steady"),
      label(58, 88, "CO₂ PARTIAL PRESSURE", "mist"),
      label(58, 180, "AIR", "foam"),
      label(58, 325, "WATER", "foam"),
      s("g", { class: "surface-high" }, text(235, 180, "Higher pCO₂")),
      s("g", { class: "surface-low" }, text(235, 325, "Lower pCO₂")),
      line("M505 73V446"),
      label(905, 81, "NET CO₂ FLUX", "mist", "middle"),
      s("g", { transform: "translate(905 266)" },
        s("g", { class: "surface-reference" },
          s("g", { class: "surface-turn" }, line(upward, "foam", { transform: "scale(.28 1)" })),
          label(0, 176, "REFERENCE WIND", "mist", "middle"))),
      s("g", { transform: "translate(1093 266)" },
        s("g", { class: "surface-wide", "aria-hidden": "true" }, line(upward, "lime"))),
      reveal(2, [
        line("M717 138v-15h376v15"),
        label(905, 113, "SAME CO₂ PRESSURE GAP", "mist", "middle"),
        label(1093, 442, "STRONGER WIND", "lime", "middle"),
      ]),
      reveal(0, text(905, 470, "Net uptake by the ocean", "", "middle"), 0),
      reveal(1, text(905, 470, "Net release to the air", "", "middle"), 1),
      reveal(2, text(905, 470, "Wider arrow = more net release", "", "middle")),
    ]);
    return { ...slide({
      tag: "01 / Across the surface", title: "Wind sets speed, not direction.",
      lead: "The CO₂ partial-pressure gap sets direction. Wind changes how much crosses the surface.", visual,
      source: "WANNINKHOF 1992 · APPENDIX EQS. A1–A2 · SCHEMATIC",
      steps: [
        "Water now has higher CO₂ partial pressure. Net exchange reverses toward the air at the same wind.",
        "Hold the CO₂ pressure gap and solubility fixed. Stronger wind raises transfer velocity: the wider arrow shows more release in the same direction.",
      ],
    }), notes: [
      "What: The net arrow follows the sign of water-minus-air CO₂ partial pressure, not the wind.",
      "Why: Wind-driven transfer velocity scales net flux alongside solubility. At equal partial pressures, the bulk model gives zero net flux.",
      "When: Hold solubility and the pressure gap fixed in the final comparison; the arrow widths are schematic, not a measured ratio.",
    ].join("\n"), experience: { soundtrack: sea }, group: "The wind at the surface" };
  },
});
