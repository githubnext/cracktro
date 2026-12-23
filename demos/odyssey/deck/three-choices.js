window.CracktroDeck.slide({
  id: "three-choices",
  scope: true,
  experience: { soundtrack: false },
  css: `
    .ody .ody-lane { opacity: 1; transition: none; }
    [data-step="0"] .ody-lane-video .label,
    [data-step="1"] .ody-lane-web .label,
    [data-step="2"] .ody-lane-speech .label { fill: var(--teal); }
    .choices-payload, .choices-feature {
      transition: transform .68s cubic-bezier(.22,.7,.25,1);
    }
    .choices-payload {
      transform-box: fill-box;
      transform-origin: left center;
    }
    [data-step="1"] .choices-payload, [data-step="2"] .choices-payload { transform: scaleX(.42); }
    [data-step="2"] .choices-feature { transform: translateX(-338px); }
    .cr-still :is(.choices-payload,.choices-feature),
    html.motion-off :is(.choices-payload,.choices-feature) { transition: none; }
    @media (prefers-reduced-motion: reduce) {
      :is(.choices-payload,.choices-feature) { transition: none; }
    }
  `,
  notes: "What: Odyssey leaves each app in charge of its own adaptation.\nWhy: Speech can split its pipeline instead of changing recognition quality.\nWhen: After an upcall, the app decides which lever to use.",
  build({ art, text, mono, rect, path, disc, g, at, see, frame, pipe, film, photo }) {
    const visual = art("A shared link forks into three adaptation choices: Xanim selects a server track, Netscape requests more image compression, and Janus can move feature extraction to the laptop while matching stays on the server.", [
      pipe("M25 242H139Q200 242 200 182v-35q0-52 52-52h1123", 29),
      pipe("M200 242h1175", 29),
      pipe("M200 242v102q0 54 54 54h1121", 29),
      disc(200, 242, 48, "ink"), disc(200, 242, 34, "mint"),
      path("M180 242h40m-20-20v40", "line"), mono(31, 202, "ONE LINK"),

      g({ class: "ody-lane ody-lane-video" },
        text(321, 55, "Xanim video", "label"), mono(321, 143, "SELECT A SERVER TRACK"),
        rect(962, 51, 120, 87, "peach", 11, { stroke: "var(--orange)", "stroke-width": 3 }),
        film(751, 63), film(978, 63, 88, 63, "orange"), film(1203, 63),
        mono(795, 169, "HIGH DETAIL", "middle"), mono(1022, 169, "LOWER DETAIL", "middle", "warm-text"),
        mono(1247, 169, "GRAYSCALE", "middle")),

      g({ class: "ody-lane ody-lane-web" },
        text(321, 208, "Netscape Web", "label"), mono(321, 286, "REQUEST MORE COMPRESSION"),
        g({ class: "choices-web-image" },
          see(0, photo(751, 196, 128), 0),
          see(1, photo(751, 196, 128, true))),
        mono(931, 212, "ENCODED IMAGE BYTES"),
        rect(931, 234, 338, 16, "cream", 8),
        g({ class: "choices-payload" }, rect(931, 234, 338, 16, "teal", 8)),
        see(0, mono(931, 286, "ORIGINAL IMAGE"), 0),
        see(1, mono(931, 286, "MORE COMPRESSED IMAGE"))),

      g({ class: "ody-lane ody-lane-speech" },
        text(321, 354, "Janus speech", "label"), mono(321, 441, "MOVE WORK TO THE CLIENT"),
        rect(632, 370, 735, 56, "cream", 28),
        path("M958 376v44", "thin dash"),
        g({ class: "choices-feature" },
          at(1080, 398, rect(-117, -23, 234, 46, "orange", 23),
            mono(0, 6, "FEATURE EXTRACTION", "middle", "reverse"))),
        at(1283, 398, rect(-72, -23, 144, 46, "mint", 23), mono(0, 6, "MATCHING", "middle")),
        mono(742, 458, "LAPTOP", "middle"), mono(1181, 458, "SERVER", "middle"),
        see(0, text(632, 498, "Remote: send raw audio to the server."), 1),
        see(2, text(632, 498, "Hybrid: send features to the server for matching."))),
    ]);
    return frame("The design", "Three ways to adapt", "Video and Web cut bytes; speech moves work",
      "On the same link, each app decides what to change.", visual,
      "Schematic, not to scale \u00b7 speech recognition quality was unchanged in the prototype comparison", 2);
  },
});
