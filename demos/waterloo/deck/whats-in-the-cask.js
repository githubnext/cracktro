window.CracktroDeck.slide({
  id: "whats-in-the-cask",
  scope: true,
  build({ C, diorama, rgb }) {
    const gin = rgb("#91dbef");

    function shot(army, x) {
      const depth = d => -.29 + .5 * d;
      for (let d = -2.9; d < x - .22; d += .23) {
        if (d > -.6 && d < .39) continue;
        army.at(d, 1.03, depth(d), Math.atan2(1, .5)).box(0, 0, 0, .038, .038, .16, C.flash);
      }
      army.at(x, 1.03, depth(x))
        .box(0, 0, 0, .42, .24, .25, C.black)
        .box(0, 0, 0, .24, .42, .25, C.dark)
        .box(0, 0, 0, .3, .3, .36, C.black)
        .box(-.07, .1, .185, .09, .055, .02, C.steel);
    }

    function spill(army, burst, flow, pool) {
      // Keep the splinters and the arc in the last pose, even when the step is skipped.
      army.at(.28, 1.03, -.17, Math.PI / 6);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, r = .24 + burst * (.28 + i * .045);
        army.box(Math.cos(a) * r, Math.sin(a) * r * .73, burst * (.25 + i * .065),
          .06, .13 + i % 3 * .06, .05, i % 2 ? C.thatch : C.wheat, a + burst);
      }
      for (let i = 0; i <= 16 * flow; i++) {
        const t = i / 16;
        army.box(.22 * t, -.13 + .28 * t - 1.15 * t * t, t * 1.06, .17, .15, .12, gin)
          .box(.22 * t - .055, -.1 + .28 * t - 1.15 * t * t, t * 1.06 + .05, .04, .13, .05, C.snow);
        if (i % 3 === 1) army.box(-.34 * t, .4 * t - 1.3 * t * t, 1.3 * t, .07, .08, .07, C.snow);
      }
      if (pool) army.at(1, .025, .63, 0, pool)
        .box(0, 0, 0, 1.06, .04, .45, gin).box(.09, 0, .29, .62, .04, .15, gin)
        .box(-.07, .025, .06, .37, .02, .08, C.snow).box(.33, .08, 0, .08, .14, .08, C.snow);
    }

    return diorama({
      id: "whats-in-the-cask", group: "road", under: "campaign-rations", kicker: "Before battle / Campaign rations", title: "What’s in the cask?",
      foot: "Examples from different campaigns. A supply record cannot tell us who drank on the morning of 18 June.",
      beats: [
        { cam: { p: [0, 3.2, 10], t: [0, 1, 0], f: 32 },
          say: "Before battle, a soldier might get a drink with his rations. What was on hand depended on his unit and its supplies.",
          alt: "Three cups stand on a wooden table: wine for the French Guard, gin for British troops and a distilled spirit for the Prussian Third Corps." },
        { when: "Waterloo", say: "Thomas Morris of the British 73rd remembered collecting his company’s ration. A cannonball went straight through the cask.",
          alt: "The view closes in on the British cup. Behind it a hole appears in the side of the cask.",
          cam: { p: [0, 2.8, 5], t: [0, .72, 0], f: 35 } },
      ],
      labels: [
        { at: [0, 0], text: "French Guard · 1809 · Wine", cls: "fr", pos: [-3.25, 2.1, 0] },
        { at: [0, 1], text: "British troops · Gin", cls: "al", pos: [0, 2.1, 0] },
        { at: [0, 0], text: "Prussian III Corps · 1813 · Branntwein", cls: "pr", pos: [3.25, 2.1, 0] },
      ],
      statics({ ground }) {
        for (let i = -5; i <= 5; i++) ground.at(0, -.2, i).box(0, 0, 0, 18, .4, .98, i % 2 ? C.wood : C.woodDark);
        for (const x of [-3.25, 0, 3.25]) {
          for (let i = 0; i < 12; i++) {
            ground.at(x, 0, -.65, i * Math.PI / 6);
            const wood = i % 2 ? C.wood : C.bay;
            if (x === 0 && i === 1) {
              // Paint the middle of this stave separately so the shot can knock it out.
              ground.box(0, .39, .48, .29, .78, .09, wood).box(0, .535, .55, .32, .49, .09, wood)
                .box(0, 1.48, .48, .29, .44, .09, wood).box(0, 1.335, .55, .32, .15, .09, wood)
                .box(0, 1.02, .41, .32, .49, .04, C.black);
            } else ground.box(0, .85, .48, .29, 1.7, .09, wood).box(0, .85, .55, .32, 1.12, .09, wood);
            for (const y of [.3, 1.4]) ground.box(0, y, .58, .34, .12, .09, C.dark);
          }
          ground.at(x, 0, -.65).box(0, 1.63, 0, .89, .1, .89, C.wood);
          ground.at(x - .5, 0, .72).box(0, .28, 0, .58, .56, .58, C.steel)
            .box(0, .57, 0, .49, .03, .49, x < 0 ? C.red : x === 0 ? gin : C.cream);
          for (const y of [.14, .42]) ground.box(.38, y, 0, .22, .07, .07, C.steel);
          ground.box(.46, .28, 0, .07, .28, .07, C.steel);
        }
      },
      paint({ army }, k) {
        army.begin();
        const flight = k(1, .17, .71);
        if (flight) shot(army, -3 + flight * 4.82);
        if (flight < .66) army.at(0, 0, -.65, Math.PI / 6).box(0, 1.02, .515, .32, .48, .16, C.wood);
        else spill(army, k(1, .52, .82), k(1, .53, .85), k(1, .85, 1));
        army.end();
      },
    });
  },
});
