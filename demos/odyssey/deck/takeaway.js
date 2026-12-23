window.CracktroDeck.slide({
  id: "takeaway",
  experience: {
    soundtrack: {
      return: { instrument: "glass", motif: ["echo", "route"], transpose: -12, beats: 2,
        everyBars: 8, probability: .7, gain: .023, cutoff: 800 },
    },
  },
  build({ art, text, mono, rect, path, disc, g, draw, see, frame, pipe }) {
    const dial = (x, label, cls, icon) => [
      disc(x, 319, 104, "ink"), disc(x, 319, 91, "cream"),
      path(`M${x - 70} 323a70 70 0 0 1 140 0`, "thin", { style: { strokeWidth: 7 } }),
      icon,
      g({ class: `lever ${cls}` }, path(`M${x} 319v-53`, "warm-line", { style: { strokeWidth: 8 } })),
      disc(x, 319, 10, "ink"), text(x, 453, label, "label", "middle"),
    ];
    const visual = art("A call and a static map share one pipe. Predict which layer should estimate capacity and which should decide what to trim.", [
      pipe("M720 47v48q0 66-65 66H405q-62 0-62 62v89", 38),
      pipe("M720 48v47q0 66 66 66h249q62 0 62 62v89", 38),
      pipe("M720 15v101", 66), disc(720, 123, 42, "ink"), disc(720, 123, 30, "mint"),
      path("M705 133a17 17 0 1 1 30 0m-15-6 10-12", "teal-line"),
      mono(788, 63, "ONE CONSTRAINED LINK"),
      see(0, [text(720, 227, "Who measures?", "label", "middle"),
        text(720, 282, "Who chooses?", "label", "middle")], 0),
      see(1, [
        draw("M720 129v15q0 17-70 17H405q-62 0-62 62", "teal-line"),
        draw("M720 129v15q0 17 70 17h245q62 0 62 62", "teal-line"),
        text(720, 244, "OS estimates", "label", "middle"), text(720, 284, "available shares", "", "middle"),
      ]),
      dial(343, "Audio call", "dial-a", path("M291 350h16l14-17 14 31 16-22 14 8h20", "teal-line")),
      dial(1097, "Static map", "dial-b", path("M1059 340l22 10 23-10 27 9v20l-27-9-23 10-22-10Zm22 10v20m23-30v20", "teal-line")),
      see(1, [
        text(343, 490, "Lower the bitrate; keep it live.", "", "middle"),
        text(1097, 490, "Defer detailed tiles; keep the overview.", "", "middle"),
      ]),
    ], { "data-ody-summary": "The OS estimates shares for both applications. The call chooses to lower its bitrate to stay live; the map can defer detailed tiles while preserving the overview. This hypothetical design is not an Odyssey experiment." });
    return frame("The shared link", "07 / Transfer exercise", "Let each app choose what to trim",
      "A live call and a static map compete. What belongs to the OS, and what belongs to the apps?", visual,
      "Hypothetical design exercise · advance for one possible policy", 1);
  },
});
