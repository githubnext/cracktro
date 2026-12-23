window.CracktroDeck.slide({
  id: "solo-trials",
  experience: { soundtrack: false },
  build({ art, text, mono, rect, path, g, at, see, draw, frame, film }) {
    const visual = art("On the short dip, both adaptive video and fixed JPEG 99 missed deadlines. Here the film tokens illustrate the mechanism, not counts.", [
      see(1, path("M0 296H1440v202H0Z", "mint")),
      rect(727, 36, 267, 234, "peach", 8), mono(861, 67, "BRIEF BANDWIDTH DIP", "middle", "warm-text"),
      path("M34 180H1400", "thin dash"),
      path("M934 79V264", "warm-line", { style: { strokeWidth: 7 } }),
      mono(1096, 99, "AFTER THE DEADLINE", "middle", "warm-text"),
      text(30, 63, "Video / Impulse-Down", "label"),
      text(31, 123, "Both policies mostly held JPEG 99."),
      film(348, 148, 112), film(474, 148, 112), film(600, 148, 112),
      g({ class: "film film-high", style: { transformOrigin: "820px 177px" } }, film(763, 148, 112, 63, "orange")),
      text(1125, 151, "14 vs. 12", "number"), mono(1125, 190, "MEAN DROPS"),
      mono(1125, 224, "ADAPTIVE / FIXED JPEG 99"), mono(1125, 253, "ADAPTIVE FIDELITY 0.98"),
      see(1, [
        g({ class: "arrival" }, text(31, 358, "Web / image deadline", "label"),
          text(31, 414, "0.42 s on the upward pulse", "number"),
          text(31, 464, "The authors report meeting the 0.4 s goal within experimental error.")),
      ], 1),
      see(2, g({ class: "arrival" }, text(31, 358, "Speech / no advantage", "label"),
        text(31, 414, "Adaptive matched always-hybrid", "number"),
        text(31, 464, "At 40 and 120 KB/s, offloading the entire recognition step did not help."))),
    ], { "data-ody-summary": "On Impulse-Down, adaptive video dropped a mean of 14 frames, standard deviation 6.5, versus 12, standard deviation 5.7, with fixed JPEG 99. Fidelity remained near full; adaptive fidelity was 0.98. Adaptive Web means were 0.35, 0.35, 0.42 and 0.36 seconds, in trace order; authors concluded the target was met within experimental error. Speech matched always-hybrid at the tested rates." });
    return frame("The experiments", "05 / One app at a time", "A brief dip leaves little time to adapt",
      "When bandwidth recovered before the player could switch tracks, adapting looked much like staying put.", visual,
      "Film strip is schematic · displayed study values are trial means", 2);
  },
});
