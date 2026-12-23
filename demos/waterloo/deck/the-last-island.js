window.CracktroDeck.slide({
  id: "the-last-island",
  scope: true,
  build({ h, C, diorama, square, mix3, smooth, span, clamp, hash, shade }) {
    const NEAR = { p: [3.4, 6.6, 16.5], t: [1.6, 1.2, -8], f: 40 }, FAR = { p: [0, 15, 52], t: [0, 2, -16], f: 40 }, WATCH = { p: [0, 12.5, 31], t: [-.4, .2, -15], f: 42 };
    let sunset = 0;
    const CLOSE = { p: [.56, 4.15, 5.35], t: [.34, 3.2, 0], f: 32 };
    const TOP = 2.75, FOAM = [.8, .93, 1];
    function portrait(army) {
      // One hand props up the chin, the other holds the stick.
      army.at(-.38, TOP, -.33, .98)
        .box(0, .18, 0, .58, .36, .48, C.stoneDark)
        .box(0, .36, 0, .62, .09, .5, C.stone)
        .box(0, .46, .08, .46, .17, .59, C.coatDark);
      for (const side of [-1, 1]) {
        const x = side * .13;
        army.box(x, .46, .35, .18, .18, .32, C.cream)
          .box(x, .25, .47, .16, .38, .17, C.dark, -.15)
          .box(x, .06, .56, .17, .12, .29, C.black);
      }
      army.figureAt(-.38, TOP, -.33, .98, 1, .46, .028)
        .box(0, .68, .12, .43, .48, .29, C.coat, .38)
        .box(0, .86, .23, .44, .1, .3, C.coatDark, .38)
        .box(.22, .69, .31, .14, .39, .16, C.coat, -.58)
        .box(.2, .68, .46, .13, .29, .14, C.coatDark, .25)
        .box(.14, .82, .49, .13, .13, .14, C.skin)
        .box(-.24, .69, .28, .15, .39, .16, C.coat, -.46)
        .box(-.24, .51, .49, .14, .32, .14, C.coatDark, -1.18)
        .box(-.24, .44, .67, .12, .13, .13, C.skin)
        .box(-.24, .25, .83, .035, .67, .035, C.wood, -.7)
        .box(-.24, .006, 1.045, .18, .012, .025, C.mudDark);
      // Bowed head, broad bicorne and tricolour cockade.
      army.box(0, .98, .355, .28, .27, .28, C.skin, .52)
        .box(0, 1.04, .23, .29, .23, .09, C.bayDark, .52)
        .box(0, .887, .488, .07, .075, .07, C.skin, .52)
        .box(-.085, .936, .49, .065, .025, .025, C.dark, .52)
        .box(0, 1.11, .43, .79, .1, .35, C.black, .52)
        .box(0, 1.19, .475, .57, .12, .32, C.dark, .52)
        .box(0, 1.26, .515, .35, .08, .28, C.black, .52)
        .box(-.17, 1.105, .62, .1, .1, .03, C.red, .52)
        .box(-.17, 1.095, .638, .065, .065, .025, C.white, .52)
        .box(-.17, 1.087, .651, .035, .035, .02, C.blue, .52);
    }
    const swell = (x, z) => Math.round((Math.sin(x * .22 + z * .1) + Math.sin(z * .31 - x * .07)) * 1.6) / 10;
    // A calm, moonlit night: bright enough to read the rock, dark enough for the memories to glow.
    const VIGIL = { sun: [.4, .46, .66], amb: [.32, .36, .56], top: [.03, .04, .13], low: [.16, .2, .38], fog: [60, 190], dir: [-.4, .8, .5] };
    const riders = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) riders.push([-22 + c * 2.1 + (r % 2) * .8, -9 - r * 2.2 + (hash(r, c) - .5) * .7, r + c]);
    const column = [];
    for (let r = 0; r < 12; r++) for (let c = 0; c < 4; c++) column.push([12.5 + r * 1.15, -11 - r * .85 + c * 1.05, r]);
    const HEADING = Math.atan2(1.15, -.85);

    return diorama({
      id: "the-last-island", group: "after", title: "You spend six years explaining Waterloo", ms: 3000,
      subject: { label: "View Napoleon on St Helena", centre: [-.16, TOP + .67, -.16], size: [.9, 1.34, .8],
        visible: k => k.shot(6) >= 1 && !k.raw[7] },
      alt: "Napoleon's command flag, a gold-edged French tricolour, stands on a tiny rock in a huge ocean",
      foot: "The pose is imagined. The figures in the water illustrate his later accounts.",
      // The sun sets for the night of accounts and comes back for the last evening.
      disc: () => ({ at: [.13, .045 - sunset * .4, -1], size: .075 }),
      camera(cam, k) { sunset = clamp(smooth(k.raw[2]) - smooth(k.raw[6])); },
      notes: [
        { at: 0, to: 1, title: "The carriage show", text: "His captured carriage was put on show in London. It later went to Madame Tussaud's, and burned there in 1925." },
        { at: 0, to: 1, title: "Not at Waterloo", text: "The fighting was south of the village of Waterloo. The French called the battle Mont-Saint-Jean." },
      ],
      beats: [
        { when: "15 July 1815", light: "evening", cam: NEAR, drums: "ask to talk", say: "You surrender to a British warship. The British send you to St Helena, a small island in the Atlantic.",
          alt: "A gold-edged French tricolour marks Napoleon's place on a small rock. A warship lies on the calm sea, in front of a low sun." },
        { light: "dusk", cam: FAR, say: "Here you explain the battle. In your story, other men lose it.",
          alt: "The view pulls far back. The rock is tiny, the ocean is huge and the ship has gone." },
        { light: VIGIL, cam: WATCH, say: "You blame Marshal Ney, who led the great cavalry charge.",
          alt: "Night. On the left, bright French horsemen rise out of the waves." },
        { say: "But Ney rode at squares behind the hill. That hill had fooled you first.",
          alt: "Behind the glowing horsemen a ridge rises from the water, with red squares of infantry on its far side." },
        { say: "You blame Marshal Grouchy, who never came with his army.",
          alt: "On the right, a bright column of French soldiers marches away across the waves." },
        { say: "But you sent him away the day before, to chase the Prussians, with about 33,000 men.",
          alt: "A line of gold lights runs from Napoleon's rock to the marching column: his own order." },
        { when: "St Helena, 1815–1821", light: "evening", cam: CLOSE, say: "At Longwood House, you dictate your memoirs to your companions.",
          alt: "Close up on St Helena. Napoleon sits hunched in his grey coat and black bicorne, chin in one hand, a stick resting on the ground in the other." },
        { when: "5 May 1821", say: "You die at Longwood House, aged 51. The arguing goes on without you.",
          alt: "Only Napoleon's black hat remains on the rock above the Atlantic." },
      ],
      layers: ["ground", "army", "glow"], capacity: { ground: 9000, army: 500, glow: 3400 },
      labels: [
        { at: [2, 5], text: "Blamed: Marshal Ney", cls: "fr", pos: [-17.4, -1.5, -8] },
        { at: [3, 5], text: "Squares behind the hill", cls: "al", pos: [-12, 5, -31] },
        { at: [4, 5], text: "Blamed: Marshal Grouchy", cls: "fr", pos: [18.5, 4, -17] },
        { at: [5, 5], text: "Your order, 17 June", cls: "plain", pos: [9.6, -1.4, -2.5] },
      ],
      statics({ ground }) {
        for (let x = -100; x < 100; x += 2.5) for (let z = -112; z < 32; z += 2) {
          const y = swell(x, z), crest = hash(x, z) > .965 && z < 14;
          ground.at(x, y - .5, z).box(0, 0, 0, 2.52, 1, 2.02, shade(mix3(C.seaDark, C.sea, hash(x * .7, z)), .82 + y * .9));
          if (crest) ground.box(0, .55, 0, 1.3, .1, .3, FOAM);
        }
        // The rock: stacked courses, narrower towards the top.
        for (let level = 0; level < 5; level++) {
          const r = 3.7 - level * .62;
          for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) {
            const d = Math.hypot(x, z * 1.15) + hash(x + level, z) * .7;
            if (d < r) ground.at(x, level * .58 + .1, z).box(0, 0, 0, 1.02, .6 + (level < 4 ? hash(z, x) * .16 : 0), 1.02, shade(level > 3 ? C.stone : C.stoneDark, .78 + hash(x, z + level) * .4));
          }
        }
        // Extend the summit under the seat, past the edge of the central tile.
        ground.at(-.5, TOP - .35, -.5).box(0, 0, 0, 1, .68, 1, C.stone);
        for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = 4 + hash(i) * .5; ground.at(Math.cos(a) * r, .12, Math.sin(a) * r * .9, a).box(0, 0, 0, .5, .16, .9, FOAM); }
      },
      paint({ army, glow }, k) {
        army.begin(); glow.begin();
        const sail = smooth(k.raw[1]);
        if (k.shot(6) < 1) army.emperor(0, TOP, .2, Math.PI, 1.5);
        else if (!k.raw[7]) portrait(army);
        else {
          army.at(0, TOP, 0, -.25).box(0, .06, 0, .8, .12, .26, C.black).box(0, .17, 0, .54, .13, .22, C.black).box(0, .26, 0, .28, .09, .16, C.black);
        }
        if (sail < 1) {
          army.at(5.2 + sail * 60, -sail * 2, -27 - sail * 26, Math.PI / 2 + .25, 1.05);
          army.box(0, .7, 0, 1.6, 1.5, 6.4, C.woodDark).box(0, 1.35, 0, 1.66, .34, 6.5, C.yellow).box(0, 1.8, 0, 1.5, .4, 6, C.wood).box(0, 1.9, 3.8, .2, .2, 2, C.wood, -.4);
          for (const [z, m] of [[-2, 1], [.2, 1.2], [2.2, .95]]) {
            army.box(0, 4.6 * m, z, .16, 6.4 * m, .16, C.wood);
            for (const [y, w] of [[2.9, 3.6], [4.8, 3], [6.4, 2.2]]) army.box(0, y * m, z + .12, w, 1.45 * m, .12, C.cream);
          }
        }

        const fade = 1 - span(k.raw[6], 0, .32);
        const rise = (at, x) => Math.min(smooth(clamp(at * 1.5 - hash(x) * .5)), fade);
        const spray = (x, z, up) => { if (up > 0 && up < 1) glow.at(x, 0, z).box(0, up * .5, 0, .8, .3, .8, FOAM); };
        const ney = k(2), hill = Math.min(smooth(k(3)), fade), grouchy = k(4), order = Math.min(k(5), fade);
        if (ney > 0 && fade > 0) for (const [x, z, i] of riders) {
          const up = rise(ney, i), y = -2.6 + up * 2.75;
          if (up > 0) glow.rider(x, y, z, 2.6, { scale: 1.15, phase: i * .7 + ney * 2 });
          spray(x, z, up);
        }
        if (hill > 0) {
          for (let x = -28; x < -3; x += 1.5) for (let row = 0; row < 3; row++) {
            const height = (2.3 - Math.abs(row - 1) * .9) * Math.sin(clamp((x + 29.5) / 27) * Math.PI) ** .5;
            glow.at(x, hill * height - 1, -21 - row * 1.5).box(0, 0, 0, 1.52, 2, 1.52, shade(row ? C.grass : C.rye, .5 + hash(x, row) * .16));
          }
          for (const cx of [-22.5, -14.5, -6.5]) for (const [x, z, yaw] of square(cx, -30, 4, 1.05))
            glow.soldier(x, -2 + hill * 3.4, z, yaw, { army: "allied", scale: 1.7, lod: 0 });
        }
        if (grouchy > 0 && fade > 0) for (const [x, z, r] of column) {
          const up = rise(grouchy, r), go = (1 - grouchy) * 3;
          if (up > 0) glow.soldier(x - go, -1.9 + up * 2, z + go * .74, HEADING, { army: "french", scale: 1.35, phase: r * .4 + grouchy * 3, lod: 1 });
          spray(x - go, z + go * .74, up);
        }
        if (order > 0) for (let i = 0; i < 11; i++) if (order * 11 > i) glow.at(3.4 + i * .82, .45, -1 - i * .86, HEADING).box(0, 0, 0, .34, .3, .72, C.gold);
        army.end(); glow.end();
      },
    });
  },
});
