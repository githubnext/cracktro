window.CracktroDeck.slide({
  id: "la-butte-du-lion",
  scope: true,
  build({ hbib, diorama, C, hash, shade, smooth }) {
    const lion = [
      "           ## # ",
      "          ######",
      "         #######",
      " ##      ####  #",
      "#  ###########  ",
      "#  ##########   ",
      "#  ###########  ",
      " # ##   ###  ###",
      " #  #    ##  ## ",
      "   ##    ## ####",
      "   ###   #######",
    ];
    function person(army, coat) {
      army.box(0, .07, 0, .09, .14, .08, C.dark)
        .box(0, .205, 0, .13, .15, .1, coat)
        .box(0, .315, 0, .08, .08, .08, C.skin);
    }
    function modernSky(air, k, elapsed) {
      // Fly parallel to the final camera's image plane, behind the ridge.
      const yaw = Math.atan2(-16, 42);
      function place(x, y, scale, turn = 0, bank = 0) {
        return air.at(x * Math.cos(yaw) - 17 * Math.sin(yaw), y,
          -x * Math.sin(yaw) - 17 * Math.cos(yaw), yaw + turn, scale, bank);
      }
      const drift = smooth(k(3, .08, 1));
      for (const [x, y, size, color] of [[-22, 11, 1, C.red], [15, 12, .85, C.blue]]) {
        place(x + 3 * drift, y - 10 * (1 - drift), size)
          .box(0, -1.9, 0, .58, .44, .5, C.wood);
        for (const side of [-1, 1]) air.box(side * .22, -1.46, 0, .07, .56, .07, C.dark);
        [.7, 1.3, 1.9, 2.3, 2.5, 2.5, 2.1, 1.3].forEach((width, i) => {
          air.box(0, i * .34 - 1.1, 0, width, .35, width, color)
            .box(0, i * .34 - 1.1, 0, width * .36, .35, width + .04, C.yellow);
        });
      }
      for (const [direction, flight, color] of [[1, k(3, .33, 1), C.red], [-1, k(3, .55, 1), C.blue]]) {
        const distance = (direction > 0 ? 43 : 38) * flight + elapsed * (direction > 0 ? 19 : 24);
        const x = direction * (distance % 72 - 30);
        const arc = flight * Math.PI + elapsed * 1.5;
        const y = 17 + direction * 1.25 + .45 * Math.sin(arc);
        place(x, y, 1, direction < 0 ? Math.PI : 0, .65 + .15 * Math.sin(2 * arc))
          .box(0, 0, 0, 3.2, .36, .4, C.white)
          .box(1.65, 0, 0, .42, .26, .32, color)
          .box(.85, .24, 0, .6, .18, .34, C.dark)
          .box(0, 0, 0, .6, .14, 3.8, color)
          .box(-1.36, .32, 0, .48, .54, .16, color)
          .box(-1.36, 0, 0, .38, .12, 1.4, color);
      }
    }
    const ms = 4200;
    const slide = diorama({
      ms,
      id: "la-butte-du-lion", group: "after", title: "A monument reshapes the ridge", kicker: "The Lion’s Mound",
      foot: [
        hbib("wallonie-butte", "Connaître la Wallonie"),
        " · ",
        hbib("waterloo-butte", "Comité Royal de Waterloo"),
        " · ",
        hbib("waterloo-steps", "Waterloo 1815"),
      ],
      beats: [
        { when: "18 June 1815", cam: { p: [5, 6, 34], t: [0, 2, 0] },
          say: "You face a low ridge. The Prince of Orange is wounded in the battle. There is no Lion’s Mound yet.",
          alt: "A low grassy ridge runs across the field. There is no cone or statue." },
        { when: "1824", cam: { p: [-6, 8, 24], t: [0, 4.8, 11] },
          say: "William I wants to mark where he thinks his son was wounded. Workers carry earth from the battlefield, load by load.",
          alt: "Workers haul baskets of earth up the unfinished slope. Others shovel soil across the flat top." },
        { when: "1826", light: "evening", cam: { p: [2, 10, 10], t: [0, 10.8, 0] },
          say: "A cast-iron lion now crowns the 41-metre mound. To remember the battle, the builders changed the very ground it was fought on.",
          alt: "A dark iron lion stands on a stone pedestal above the grassy cone, one paw resting on a ball." },
        { when: "Today", light: "noon", cam: { p: [-16, 4.5, 42], t: [0, 4.7, 0], f: 29 },
          say: "Visitors climb 226 steps to reach the lion, 41 metres above the Belgian fields.",
          alt: "Tiny visitors climb a long staircase up the grassy cone. Hot-air balloons rise on either side as two planes cross above the lion." },
      ],
      layers: ["ground", "army", "air"],
      capacity: { ground: 3200, army: 2500, air: 64 },
      ambientTargets: { air: { type: "hover", amplitude: .45, period: 7 } },
      paintAmbient({ air }, k, sample) {
        air.begin();
        if (k(3) > 0) {
          // Narrative time stops at the last reveal; the ambient clock continues.
          const elapsed = Math.max(0, sample.ambientTime - sample.t) * sample.ambient.air.strength;
          modernSky(air, k, elapsed);
        }
        air.end();
      },
      statics({ ground }) {
        for (let x = -60; x < 60; x += 2) for (let z = -60; z < 40; z += 2) {
          const y = 2 * Math.exp(-(Math.max(0, Math.abs(z) - 18) ** 2) / 100);
          ground.at(x, y - 2, z).box(0, 0, 0, 2.02, 4, 2.02, shade(z < -14 ? C.rye : C.grass, .75 + hash(x, z) * .35));
        }
      },
      paint({ army }, k) {
        army.begin();
        const haul = k(1), rise = smooth(k(1, 0, .9));
        const finish = smooth(k(2, 0, .68)), turf = smooth(k(2, .3, .8)), crown = smooth(k(2, .8, 1));
        const grass = [.32, .68, .19];
        // Five metres per scene unit: one metre of rise per grassy terrace.
        const levels = Math.ceil(22 * rise + 19 * finish);
        for (let i = 0; i < levels; i++) {
          const radius = 17 - i * .375;
          for (let z = -Math.floor(radius * 2) / 2; z <= radius; z += .5) {
            const width = 2 * Math.sqrt(radius ** 2 - z ** 2);
            if (width > 0) army.at(0, 2 + i * .2, z).box(0, 0, 0, width, .4, .51,
              shade(i < 41 * turf ? grass : C.plough, .9 + hash(i, z) * .2));
          }
        }
        if (rise > 0 && k(2) < .3) {
          const scale = smooth(k(1, 0, .15)) * (1 - smooth(k(2, 0, .3)));
          for (let j = 0; j < 3; j++) {
            const angle = (j - 1) * .28;
            for (let n = 0; n < 7; n++) {
              const level = ((n + haul * 2 + j * .3) % 7) * levels / 7;
              const r = 17 - level * .375;
              army.figureAt(Math.sin(angle) * r, 2 + level * .2, Math.cos(angle) * r, angle, scale, .07, .09);
              person(army, n % 2 ? C.cream : C.blue);
              army.box(0, .365, 0, .16, .025, .15, C.wood)
                .box(0, .22, .11, .19, .17, .14, C.rye)
                .box(0, .32, .11, .16, .05, .12, C.soilDark);
            }
          }
          for (let n = -4; n <= 4; n++) {
            const z = 16 - levels * .375 - Math.abs(n) * .3;
            army.figureAt(n, 2 + levels * .2, z, .8, scale, .07, .09);
            person(army, n % 2 ? C.red : C.cream);
            const swing = .65 + .4 * Math.sin(haul * 26 + n);
            army.box(0, .365, 0, .16, .025, .15, C.wood)
              .box(.09, .22, .08, .03, .48, .03, C.wood, -swing)
              .box(.09, .22 - .24 * Math.cos(swing), .08 + .24 * Math.sin(swing), .13, .14, .035, C.steel, -swing)
              .box(.09, .055, .4, .45, .11, .32, C.soil);
          }
        }
        if (crown > 0) {
          army.at(0, 2 + levels * .2, 0, 0, .18 * crown);
          army.box(0, .8, 0, 4, 1.6, 2.6, C.stone).box(0, 1.7, 0, 4.6, .3, 3, C.cream);
          lion.forEach((row, y) => {
            for (let x = 0; x < row.length; x++) if (row[x] === "#")
              army.box((x - 8) * .32, 2 + (10 - y) * .32, 0, .32, .32, x < 3 ? .32 : 1.2, C.dark);
          });
        }
        const today = smooth(k(3, 0, .65));
        if (today > 0) {
          for (const [x, z] of [[-18, -6], [-17, -8], [-19, -7], [15, 10], [16, 9], [17, 8]]) {
            army.at(x, 2, z, 0, today * (.8 + .4 * hash(x, z)))
              .box(0, .55, 0, .18, 1.1, .18, C.wood)
              .box(0, 1.35, 0, 1.1, 1.25, 1.1, shade(C.grass, .53))
              .box(0, 2, 0, .75, .55, .75, shade(C.grass, .68));
          }
          army.at(0, 10.2, 1.5, 0, today).box(0, -.06, 0, .72, .14, 1.5, C.cream);
          const steps = 226;
          for (let i = 1; i <= steps * today; i++) {
            const y = 2 + 8.2 * i / steps, z = 17.4 - 15.375 * i / steps;
            army.at(0, y, z).box(0, -.1, 0, .72, .2, .07, C.cream);
            for (const x of [-.36, .36]) army.box(x, .09, 0, .045, .2, .07, C.dark);
            if ([16, 25, 85, 144, 149, 201].includes(i)) {
              army.figureAt(i % 2 ? -.13 : .13, y, z, 0, 1, .07, .09);
              person(army, i % 2 ? C.red : C.blue);
            }
          }
        }
        army.end();
      },
    });
    // StepRise moves the camera first, then leaves time to follow each load uphill.
    slide.graph.tracks.tracks.reveal = [
      { row: 0, value: 0, interp: "linear" },
      { row: 850, value: .38, interp: "linear" },
      { row: ms, value: 1 },
    ];
    return slide;
  },
});
