window.CracktroDeck.slide({
  id: "shared-signal",
  scope: true,
  css: `
    .slide.ody h2 { font-size: 55px; text-wrap: balance; }
    .ody-show[aria-hidden="false"] .signal-pulse { animation: signal-cross .72s ease-out both; }
    @keyframes signal-cross { from { transform: translateX(-408px); } to { transform: none; } }
    .cr-still .ody-show .signal-pulse,
    html.motion-off .ody-show .signal-pulse { animation: none; }
    @media (prefers-reduced-motion: reduce) {
      .ody-show .signal-pulse { animation: none !important; }
    }
  `,
  experience: {
    soundtrack: {
      upcall: { instrument: "pluck", notes: [55, 62], cue: { step: 1 }, gain: .027, cutoff: 950 },
    },
  },
  notes: "What: The viceroy notifies an app when the estimate exits that app's registered range.\nWhy: One monitor can see competing traffic, but the application knows what it can give up.\nWhen: Separate the upcall from the application's later request to its warden.",
  build({ art, text, mono, rect, path, disc, g, draw, see, frame }) {
    const visual = art("Ordinary transfers feed a viceroy gauge. Its needle initially points inside the range the app registered.", [
      path("M935 40v440", "thin dash"),
      mono(28, 54, "ODYSSEY / MEASUREMENT"), mono(965, 54, "APPLICATION / POLICY"),
      text(32, 217, "Ordinary transfers", "label"),
      mono(32, 250, "PASSIVE OBSERVATION"),
      path("M32 278H583m-16-12 16 12-16 12", "teal-line"),
      disc(722, 220, 125, "ink"), disc(722, 220, 111, "cream"),
      path("M638 218a84 84 0 0 1 168 0", "thin", { style: { strokeWidth: 10 } }),
      path("M683 145a84 84 0 0 1 100 19", "teal-line", { style: { strokeWidth: 10 } }),
      g({ class: "needle" }, path("M722 220v-66", "warm-line", { style: { strokeWidth: 8 } })),
      disc(722, 220, 9, "ink"), mono(722, 270, "APP'S RANGE", "middle"),
      text(722, 389, "Viceroy estimates", "label", "middle"),
      see(1, [
        path("M800 127h425m-16-12 16 12-16 12", "warm-line dash"),
        g({ class: "signal-pulse" }, disc(1211, 127, 8, "orange")),
        mono(974, 110, "UPCALL / RANGE CROSSED", "start", "warm-text"),
        text(1250, 186, "App chooses", "label", "middle"),
      ]),
      see(2, [
        draw("M1250 205v141m-13-15 13 15 13-15", "teal-line"),
        mono(1230, 254, "SERVICE REQUEST", "end", "teal-text"),
        mono(1230, 279, "E.G. SMALLER IMAGE", "end"),
        rect(1084, 366, 330, 87, "mint", 12),
        text(1249, 405, "Warden serves", "label", "middle"),
        mono(1249, 433, "TYPE-SPECIFIC ACCESS", "middle"),
      ]),
    ], { "data-ody-summary": "The viceroy's estimate exits the app's registered range, prompting a dashed upcall. The app chooses and makes a separate solid service request to its type-specific warden. An upcall is not a reservation." });
    return frame("The design", "The division of labor", "Odyssey signals the change; the app chooses the response",
      "One monitor sees the shared link. Each app registers the range it can tolerate.", visual,
      "Mechanism schematic · notification is not a reservation or guarantee", 2);
  },
});
