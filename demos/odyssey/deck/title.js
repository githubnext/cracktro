window.CracktroDeck.slide({
  id: "title",
  experience: {
    soundtrack: {
      signal: { instrument: "glass", motif: ["route", "echo"], everyBars: 6, probability: .67, gain: .023, cutoff: 1250 },
    },
  },
  build({ h, art, mono, path, rect, disc, building, laptop, tower }) {
    return { group: "The walk", el: h("section", { class: "slide ody ody-cover" },
      h("div", {},
        h("p", { class: "ody-kicker" }, "Odyssey / A mobile systems field guide / 1997"),
        h("h1", {}, "Into the", h("br"), "Radio Shadow"),
        h("p", { class: "ody-lead" }, "When bandwidth falls, Odyssey lets each app decide what to give up."),
        h("p", { class: "ody-stamp" }, "Agile Application-Aware Adaptation for Mobility")),
      art("An open laptop follows a pedestrian route around a radio-shadowed city block.",
        [rect(0, 12, 740, 670, "mint", 16),
          path("M16 354 452 136l272 138-436 218Z", "cream"),
          path("M25 540 472 304l249 128-442 223Z", "ink"),
          path("M478 299 716 432 493 548 292 449Z", "orange"),
          path("M30 579 286 642l427-216M24 369l264 134 434-220", "thin"),
          building(245, 227, 228, 245, 102, "peach"),
          building(561, 194, 75, 120, 47), building(73, 250, 81, 103, 53),
          tower(99, 114),
          path("M52 554l134 37 293-133 121 32 88-47", "teal-line", { style: { stroke: "var(--cream)", strokeWidth: 9 } }),
          path("M52 554l134 37 293-133 121 32 88-47", "warm-line cover-route", { pathLength: 1, style: { strokeWidth: 5 } }),
          disc(52, 554, 11, "cream"), disc(688, 443, 11, "cream"),
          laptop(145, 463, 1.34),
          mono(44, 649, "01  /  THE WALK"), mono(482, 578, "RADIO SHADOW", "start", "reverse")],
        {}, "0 0 740 695")) };
  },
});
