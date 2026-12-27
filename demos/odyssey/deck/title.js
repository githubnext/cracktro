window.CracktroDeck.slide({
  id: "title",
  scope: true,
  css: `
    .slide.ody-cover.ody-shadow-cover h1 { font-size: 80px; line-height: .96; letter-spacing: -.065em; }
    .shadow-walker { animation: shadow-cross 1.65s cubic-bezier(.36,.03,.35,1) both paused; }
    .shadow-wave { transform-box: fill-box; transform-origin: center; transform: scaleY(.18); animation: shadow-flatten 1.65s ease both paused; }
    @keyframes shadow-cross { from { transform: translate(-308px, 132px); } to { transform: none; } }
    @keyframes shadow-flatten {
      0%, 45% { transform: scaleY(1); stroke: var(--teal); }
      80%, 100% { transform: scaleY(.18); stroke: var(--orange); }
    }
    .cr-still :is(.shadow-walker,.shadow-wave),
    html.motion-off :is(.shadow-walker,.shadow-wave) { animation: none; }
    @media (prefers-reduced-motion: reduce) {
      :is(.shadow-walker,.shadow-wave) { animation: none; }
    }
  `,
  notes: "What: A laptop turns a corner and enters a radio shadow.\nWhy: Odyssey gives each app a say in what to sacrifice when the one link gets worse.\nWhen: Open the walk with an imagined example, not a reconstruction of a trial.",
  graph: {
    soundtrack: {
      signal: { instrument: "glass", motif: ["route", "echo"], everyBars: 3, gain: .023, cutoff: 1250 },
    },
  },
  build({ h, preview, art, mono, path, rect, disc, g, building, tower }) {
    return { group: "The walk", el: h("section", { class: "slide ody ody-cover ody-shadow-cover" },
      h("div", {},
        h("p", { class: "ody-kicker" }, "Odyssey / A mobile systems field guide / 1997"),
        preview(h("h1", {}, "In the radio shadow, each app decides what to give up"), "title", [.08, .05, .84, .3]),
        h("p", { class: "ody-lead" }, "One laptop, one fading link."),
        h("p", { class: "ody-stamp" }, "Agile Application-Aware Adaptation for Mobility")),
      preview(art("A laptop follows the route into the radio shadow behind a building. The activity trace on its screen flattens as the link weakens.",
        [rect(0, 12, 740, 670, "mint", 16),
          path("M16 354 452 136l272 138-436 218Z", "cream"),
          path("M25 540 472 304l249 128-442 223Z", "ink"),
          path("M478 299 716 432 493 548 292 449Z", "orange"),
          path("M30 579 286 642l427-216M24 369l264 134 434-220", "thin"),
          building(245, 227, 228, 245, 102, "peach"),
          building(561, 194, 75, 120, 47), building(73, 250, 81, 103, 53),
          tower(99, 114),
          path("M52 554l134 37 293-133 121 32 88-47", "teal-line", { style: { stroke: "var(--cream)", strokeWidth: 9 } }),
          path("M52 554l134 37 293-133 121 32 88-47", "warm-line dash", { style: { strokeWidth: 4 } }),
          disc(52, 554, 11, "cream"), disc(688, 443, 11, "cream"),
          g({ class: "shadow-walker" },
            rect(388, 306, 184, 127, "ink", 10), rect(400, 318, 160, 96, "cream", 5),
            path("M389 424h182l32 34H357Z", "cream", { stroke: "var(--ink)", "stroke-width": 4 }),
            path("M459 444h42", "line"),
            path("M416 367h24l10-17 17 36 17-44 17 48 10-23h34", "warm-line shadow-wave",
              { style: { strokeWidth: 6 } })),
          mono(44, 649, "01  /  THE WALK"), mono(482, 578, "RADIO SHADOW", "start", "warm-text")],
        {}, "0 0 740 695"), "visual", [.06, .38, .88, .58])) };
  },
});
