window.CracktroDeck.slide({
  id: "shared-signal",
  experience: {
    soundtrack: {
      upcall: { instrument: "pluck", notes: [55, 62], cue: { step: 1 }, gain: .027, cutoff: 950 },
    },
  },
  build({ art, text, mono, rect, path, disc, g, draw, see, frame, pipe }) {
    const visual = art("One shared pipe represents network capacity. Odyssey's viceroy watches ordinary transfers, estimates each share and notifies the app when it falls outside the app's registered range.", [
      path("M974 0v520", "thin dash"), mono(30, 43, "ODYSSEY · MEASUREMENT"), mono(1000, 43, "APPLICATION · POLICY"),
      pipe("M29 375H480C554 375 554 278 626 278H822", 62),
      pipe("M817 278h41q44 0 44 43v11q0 43 45 43h459", 28),
      pipe("M820 278h38q46 0 46-43v-10q0-43 43-43h160", 25),
      disc(722, 220, 125, "ink"), disc(722, 220, 111, "cream"),
      path("M638 218a84 84 0 0 1 168 0", "thin", { style: { strokeWidth: 10 } }),
      path("M683 145a84 84 0 0 1 100 19", "teal-line", { style: { strokeWidth: 10 } }),
      g({ class: "needle" }, path("M722 220v-66", "warm-line", { style: { strokeWidth: 8 } })),
      disc(722, 220, 9, "ink"), mono(722, 264, "APP’S RANGE", "middle"),
      text(722, 86, "Viceroy", "label", "middle"),
      mono(29, 438, "01 / PASSIVE TRAFFIC"), text(29, 476, "RPC logs observations; no probes."),
      text(568, 400, "Estimates each share"),
      see(1, [draw("M38 375H478C542 375 546 333 577 302"), disc(644, 197, 8, "orange"),
        text(1001, 237, "Upcall on range crossing"),
        draw("M793 120C889 80 941 117 1011 194m-20-4 20 4-5-20", "warm-line")]),
      see(2, [rect(1110, 106, 304, 101, "ink", 10), text(1262, 150, "App chooses", "label reverse", "middle"),
        mono(1262, 181, "E.G. SMALLER IMAGE", "middle", "reverse"),
        draw("M1302 211v91q0 25-25 25h-93v48m-8-13 8 13 8-13", "warm-line"),
        disc(1184, 375, 22, "orange"), text(1001, 436, "Warden serves that request"),
        mono(1001, 475, "TYPE-SPECIFIC ACCESS")]),
    ], { "data-ody-summary": "The RPC log records passive traffic observations. The viceroy estimates total bandwidth and available shares. A crossing triggers an upcall; the application picks fidelity and the warden implements type-specific access. This estimate is not a reservation." });
    return { group: "The design", ...frame("02 / The division of labor", "Share the estimate, not the policy",
      "One monitor sees the shared link. Each app registers the range it can tolerate.", visual,
      "Mechanism schematic · pipe widths are not allocations · notification is not a guarantee", 2) };
  },
});
