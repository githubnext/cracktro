window.CracktroDeck.slide({
  id: "surface",
  scope: true,
  build({ s, art, slide, label, text, line, dot, rect, reveal }) {
    const visual = art("A cross-section has air above and sea below. The arrow shows the net direction, pointing from the side with higher CO2 partial pressure to the other side.", [
      rect(0, 31, 1440, 460, "deep", 17),
      line("M0 246 C155 214 215 273 362 242 S573 221 720 246 931 260 1078 239 1220 223 1440 246 V491 H0Z", "shelf"),
      line("M0 246 C155 214 215 273 362 242 S573 221 720 246 931 260 1078 239 1220 223 1440 246", "steady"),
      label(52, 94, "ATMOSPHERE", "mist"), label(52, 448, "OCEAN", "mist"),
      dot(525, 153, 9, "foam"), dot(563, 180, 7, "foam"),
      dot(834, 342, 9, "foam"), dot(867, 317, 7, "foam"),
      s("g", { class: "rotate-flow" }, line("M717 144V352m-21-26 21 26 21-26", "wind", { "stroke-width": 10 })),
      reveal(0, [text(205, 143, "Higher air CO₂", "value"), text(995, 384, "Ocean takes up CO₂")], 0),
      reveal(1, [text(205, 377, "Higher water CO₂", "value"), text(995, 153, "Ocean releases CO₂")]),
      label(927, 293, "TRANSFER VELOCITY  k", "foam"),
      text(927, 327, "Scales the flux; does not set its sign.", "axis-label"),
    ]);
    return { ...slide({
      tag: "01 / Across the surface", title: "Wind sets speed, not direction.",
      lead: "The air–sea CO₂ difference decides which way net exchange goes.", visual,
      source: "WANNINKHOF 1992 · APPENDIX EQS. A1–A2 · SCHEMATIC",
      steps: ["Reverse the CO₂ difference; net flow reverses without assigning a negative transfer velocity."],
    }), group: "The wind at the surface" };
  },
});
