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
    return diorama({
      id: "la-butte-du-lion", group: "after", title: "La Butte du Lion", kicker: "The Lion’s Mound",
      foot: [
        hbib("wallonie-butte", "Connaître la Wallonie"),
        " · ",
        hbib("waterloo-butte", "Comité Royal de Waterloo"),
        " · Lion enlarged for detail",
      ],
      beats: [
        { when: "18 June 1815", cam: { p: [5, 6, 34], t: [0, 2, 0] },
          say: "You face a low ridge. The Prince of Orange is wounded in the battle. There is no Lion’s Mound yet.",
          alt: "A low grassy ridge runs across the field. There is no cone or statue." },
        { when: "1824", cam: { p: [8, 9, 44], t: [0, 5, 0] },
          say: "King William I of the Netherlands wants to mark the spot where he thinks his son was wounded. Workers pile up earth from the battlefield.",
          alt: "A broad cone of earth rises above the ridge." },
        { when: "1826", light: "evening", cam: { p: [4, 11, 30], t: [0, 10, 0] },
          say: "A cast-iron lion now crowns the 41-metre mound. To remember the battle, the builders changed the very ground it was fought on.",
          alt: "A dark iron lion stands on a stone pedestal above the grassy cone, one paw resting on a ball." },
      ],
      capacity: { ground: 3200, army: 1400 },
      statics({ ground }) {
        for (let x = -60; x < 60; x += 2) for (let z = -60; z < 40; z += 2) {
          const y = 2 * Math.exp(-z * z / 100);
          ground.at(x, y - 2, z).box(0, 0, 0, 2.02, 4, 2.02, shade(z < -14 ? C.rye : C.grass, .75 + hash(x, z) * .35));
        }
      },
      paint({ army }, k) {
        army.begin();
        const rise = smooth(k(1)), crown = smooth(k(2));
        for (let i = 0; i < 20 * rise; i++) {
          const radius = 17 - i * .8;
          for (let z = -Math.floor(radius); z <= radius; z++) {
            const width = 2 * Math.sqrt(radius ** 2 - z ** 2);
            if (width > 0) army.at(0, .5 + i * .4, z).box(0, 0, 0, width, 3.8, 1.02,
              shade(i < 20 * crown ? C.grass : C.plough, .84 + hash(i, z) * .24));
          }
        }
        if (crown > 0) {
          army.at(0, 10, 0, 0, crown);
          army.box(0, .8, 0, 4, 1.6, 2.6, C.stone).box(0, 1.7, 0, 4.6, .3, 3, C.cream);
          lion.forEach((row, y) => {
            for (let x = 0; x < row.length; x++) if (row[x] === "#")
              army.box((x - 8) * .32, 2 + (10 - y) * .32, 0, .32, .32, x < 3 ? .32 : 1.2, C.dark);
          });
        }
        army.end();
      },
    });
  },
});
