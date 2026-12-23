window.CracktroDeck.slide({
  id: "surface",
  scope: true,
  build({ s, art, slide, label, text, line, dot, rect, reveal, sea }) {
    const higher = (x, y) => [[0, 0], [30, 12], [8, 29], [43, 38], [55, 1]].map(([dx, dy]) => dot(x + dx, y + dy, 7, "foam"));
    const visual = art("The arrow points from higher CO2 partial pressure to lower. Reversing the gradient reverses the arrow; increasing wind widens it without turning it.", [
      rect(0, 31, 1440, 460, "deep", 17),
      line("M0 246 C155 214 215 273 362 242 S573 221 720 246 931 260 1078 239 1220 223 1440 246 V491 H0Z", "shelf"),
      line("M0 246 C155 214 215 273 362 242 S573 221 720 246 931 260 1078 239 1220 223 1440 246", "steady"),
      label(52, 94, "ATMOSPHERE", "mist"), label(52, 448, "OCEAN", "mist"),
      s("g", { class: "rotate-flow" }, line("M717 144V352m-21-26 21 26 21-26", "wind")),
      reveal(0, [text(205, 143, "Higher pCO₂ in air"), ...higher(243, 165), dot(265, 348, 7, "foam"),
        text(995, 384, "Ocean takes up CO₂")], 0),
      reveal(1, [text(205, 377, "Higher pCO₂ in water"), ...higher(243, 302), dot(265, 189, 7, "foam"),
        text(995, 195, "Ocean releases CO₂")]),
      line("M1000 91h350m-21-13 21 13-21 13", "steady"),
      reveal(0, label(1000, 65, "WIND HELD STEADY", "foam"), 1),
      reveal(2, [line("M1090 113h260m-21-13 21 13-21 13", "steady"),
        label(1000, 65, "STRONGER WIND", "foam")]),
      label(927, 293, "TRANSFER VELOCITY  k", "foam"),
      text(927, 327, "Scales the flux; does not set its sign.", "axis-label"),
    ]);
    return { ...slide({
      tag: "01 / Across the surface", title: "Wind sets speed, not direction.",
      lead: "The air–sea difference in CO₂ partial pressure sets the direction of net exchange.", visual,
      source: "WANNINKHOF 1992 · APPENDIX EQS. A1–A2 · SCHEMATIC",
      steps: [
        "Reverse the CO₂ partial-pressure difference; net flow reverses at the same wind.",
        "Increase transfer velocity with stronger wind; net flow increases without reversing.",
      ],
    }), experience: { soundtrack: sea }, group: "The wind at the surface" };
  },
});
