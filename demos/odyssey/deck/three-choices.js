window.CracktroDeck.slide({
  id: "three-choices",
  scope: true,
  experience: { soundtrack: false },
  css: `
    .tc-cap {
      transform-box: fill-box; transform-origin: center;
      fill: var(--peach); stroke: var(--orange); stroke-width: 4;
      --cr-tween: transform .68s cubic-bezier(.22,.7,.25,1), fill .68s ease, stroke .68s ease;
    }
    .tc-pick, .tc-extract { --cr-tween: transform .68s cubic-bezier(.22,.7,.25,1); }
    .tc-side :is(rect,path,circle) { --cr-tween: opacity .3s ease; }
    .ody[data-step="0"] .tc-side :is(rect,path,circle),
    .ody[data-step="1"] :is(.tc-row-web,.tc-row-speech) .tc-side :is(rect,path,circle),
    .ody[data-step="2"] :is(.tc-row-video,.tc-row-speech) .tc-side :is(rect,path,circle) { opacity: .4; }
    .tc-focus { fill: none; stroke: var(--teal); stroke-width: 4; opacity: 0; --cr-tween: opacity .3s ease; }
    .ody:not([data-step="0"]) .tc-cap-video,
    .ody:is([data-step="2"],[data-step="3"]) .tc-cap-web,
    .ody[data-step="3"] .tc-cap-speech { transform: scaleX(.5); fill: var(--cream); stroke: var(--teal); }
    .ody:not([data-step="0"]) .tc-pick { transform: translateX(180px); }
    .ody[data-step="3"] .tc-extract { transform: translateX(-480px); }
    .ody[data-step="1"] .tc-row-video .tc-focus,
    .ody[data-step="2"] .tc-row-web .tc-focus,
    .ody[data-step="3"] .tc-focus { opacity: 1; }
    .ody[data-step="1"] .tc-row-video .label,
    .ody[data-step="2"] .tc-row-web .label,
    .ody[data-step="3"] .label { fill: var(--teal); }
    .ody.cr-still :is(.tc-cap,.tc-pick,.tc-extract,.tc-focus,.tc-side *),
    html.motion-off :is(.tc-cap,.tc-pick,.tc-extract,.tc-focus,.tc-side *) { --cr-tween: none; }
    @media (prefers-reduced-motion: reduce) {
      :is(.tc-cap,.tc-pick,.tc-extract,.tc-focus,.tc-side *) { --cr-tween: none; }
    }
  `,
  notes: "What: One weak link, three apps, and three different ways to fit through it.\nWhy: Video and Web lower fidelity; speech keeps recognition and moves feature extraction to the laptop.\nWhen: After an upcall, each app decides which lever to use.",
  build({ hbib, art, text, mono, rect, path, g, at, see, frame, film, photo }) {
    const capsule = (cy, kind, before, after, at2, leftward) => [
      see(0, mono(740, cy - 34, before, "middle"), at2 - 1),
      see(at2, mono(740, cy - 34, after, "middle", "teal-text")),
      rect(590, cy - 20, 300, 40, `tc-cap tc-cap-${kind}`, 20),
      path(leftward ? `M780 ${cy + 40}h-80m14-11-14 11 14 11` : `M700 ${cy + 40}h80m-14-11 14 11-14 11`, "line"),
    ];
    const row = (kind, cy, name, lever, side, link) => g({ class: `tc-row tc-row-${kind}` },
      rect(2, cy - 66, 1436, 138, "tc-focus", 16),
      g({ class: "tc-side" }, text(14, cy - 4, name, "label"), mono(14, cy + 30, lever), ...side), ...link);
    const wave = cy => path(`M330 ${cy}h10l8-22 10 44 10-34 10 26 9-14h11`, "warm-line");

    const visual = art("One weak link sits between the laptop and the server. Each app's payload starts too wide for it. Xanim switches to a lower-detail video track, Netscape requests a more compressed image of the same size, and Janus moves feature extraction to the laptop so features cross the link instead of the raw utterance while matching stays on the server.", [
      rect(620, 40, 240, 440, "mint", 14),
      path("M620 40v440M860 40v440", "line dash"),
      mono(460, 24, "LAPTOP", "middle"), mono(740, 24, "ONE WEAK LINK", "middle", "teal-text"), mono(1160, 24, "SERVER", "middle"),

      row("video", 118, "Xanim video", "PICKS A SERVER TRACK", [
        film(416, 87),
        g({ class: "tc-pick" }, rect(906, 62, 116, 91, "peach", 12, { stroke: "var(--orange)", "stroke-width": 4 })),
        film(920, 76), film(1100, 76), film(1280, 76),
        see(0, mono(964, 176, "HIGH DETAIL", "middle", "warm-text"), 0), see(1, mono(964, 176, "HIGH DETAIL", "middle")),
        see(0, mono(1144, 176, "LOWER DETAIL", "middle"), 0), see(1, mono(1144, 176, "LOWER DETAIL", "middle", "warm-text")),
        mono(1324, 176, "BLACK & WHITE", "middle")],
        capsule(118, "video", "HIGH-DETAIL FRAMES", "LOWER-DETAIL FRAMES", 1, true)),

      row("web", 268, "Netscape Web", "ASKS FOR MORE COMPRESSION", [
        see(0, photo(396, 216, 128), 1), see(2, photo(396, 216, 128, true)),
        photo(1000, 216, 128), mono(1064, 326, "DISTILLER", "middle")],
        capsule(268, "web", "ORIGINAL IMAGE", "COMPRESSED IMAGE", 2, true)),

      row("speech", 418, "Janus speech", "MOVES WORK TO THE LAPTOP", [
        wave(418), mono(369, 470, "UTTERANCE", "middle"),
        g({ class: "tc-extract" }, at(905, 386, rect(0, 0, 170, 64, "peach", 14, { stroke: "var(--orange)", "stroke-width": 3 }),
          mono(85, 27, "FEATURE", "middle"), mono(85, 49, "EXTRACTION", "middle"))),
        at(1230, 386, rect(0, 0, 170, 64, "mint", 14, { stroke: "var(--teal)", "stroke-width": 3 }),
          mono(85, 38, "MATCHING", "middle"))],
        capsule(418, "speech", "RAW UTTERANCE", "FEATURES", 3, false)),
      see(0, mono(740, 512, "TOO WIDE FOR THE LINK", "middle", "warm-text"), 0),
      see(3, mono(740, 512, "ALL THREE FIT", "middle", "teal-text")),

      see(0, text(900, 512, "Remote: ship the raw utterance.", "", "start"), 2),
      see(3, text(900, 512, "Hybrid: send features; matching stays.", "", "start")),
    ]);
    return { group: "The design", ...frame("Three ways to adapt", "Video and Web cut bytes; speech moves work",
      "Start with three payloads that no longer fit. Each app has a different lever.", visual,
      ["Schematic, not to scale · Janus remote vs. hybrid held recognition quality constant (", hbib("odyssey", "Odyssey paper"), ")"], 3) };
  },
});
