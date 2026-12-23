window.CracktroDeck.slide({
  id: "night-of-rain",
  scope: true,
  css: `.wl-night-of-rain .wl-tag.map { --tag: #8fb7ff; }`,
  build({ C, diorama, terrain, landmarks, ground, rain, hash, mix, shade, smooth, clamp, rgb }) {
    const { emperor, visibleLine } = window.WaterlooScenes;
    const NORTH = Math.PI, SOUTH = 0, LINE = 13.4, SUNK = [-9.5, -6.5, -3.5, -.5, 6.5, 9.5];
    const PUDDLE = rgb("#6d8398"), DROP = [1.5, 1.6, 1.75], BLANKET = [rgb("#8a8272"), rgb("#6f6a80"), rgb("#7c6a55")];
    // Bed places in the rye, far enough from the wheels for the crews to work.
    const BEDS = Array.from({ length: 21 }, (_, i) => [-14.6 + i % 7 * 2.5 + hash(i, 1) * .8, 17.2 + Math.floor(i / 7) * 1.9 + hash(i, 2) * .5, .5 + hash(i, 3) * .7]);
    const ROOM = { x: 9, z: 29.5, y: 1.1, s: 1.7 };

    // Only blanket, pack and hat show, so a sleeping man never reads as a fallen one.
    function sleeper(brush, x, z, yaw, i) {
      brush.at(x, ground(x, z), z, yaw, .95);
      brush.box(0, .05, 0, .95, .1, 1.7, shade(C.rye, .9));
      brush.figureAt(x, brush.y, z, yaw, .95, .16, .022)
        .box(0, .2, .12, .5, .24, 1.05, BLANKET[i % 3]).box(0, .33, .02, .36, .12, .66, shade(BLANKET[i % 3], 1.12));
      brush.at(x, ground(x, z), z, yaw, .95);
      brush.box(0, .22, -.72, .42, .26, .26, C.wood).box(0, .24, -.5, .2, .18, .2, C.skin).box(.46, .2, -.62, .24, .24, .24, C.dark).box(.46, .33, -.62, .06, .12, .06, C.red);
    }
    function sitter(brush, x, z, yaw, i) {
      brush.at(x, ground(x, z), z, yaw, .95).box(0, .1, .34, .36, .16, .6, C.white);
      brush.figureAt(x, brush.y, z, yaw, .95, .16).box(0, .36, 0, .5, .52, .4, BLANKET[i % 3]);
      brush.box(0, .7, .03, .2, .18, .2, C.skin).box(0, .88, .02, .27, .22, .27, C.dark).box(0, 1.02, .02, .06, .12, .06, C.red);
    }
    function stack(brush, x, z) {
      for (let i = 0; i < 4; i++) brush.at(x, ground(x, z), z, i * Math.PI / 2, .95).box(0, .55, -.2, .06, 1.15, .06, C.wood, .34).box(0, 1.17, .02, .04, .22, .04, C.steel, .34);
    }
    function heave(brush, x, z, yaw, lean) {
      brush.at(x, ground(x, z), z, yaw, .9, lean);
      brush.box(-.1, .2, .04, .13, .4, .15, C.white).box(.1, .2, -.16, .13, .4, .15, C.white, .5);
      brush.figureAt(x, brush.y, z, yaw, .9, .36, .028, lean).box(0, .58, 0, .36, .42, .24, C.french);
      brush.box(-.22, .66, .24, .1, .1, .48, C.french).box(.22, .66, .24, .1, .1, .48, C.french).box(0, .56, -.15, .24, .24, .08, C.wood);
      brush.box(0, .87, .01, .2, .17, .2, C.skin).box(0, 1.02, .01, .3, .16, .28, C.dark).box(.12, 1.1, .08, .06, .16, .06, C.red);
    }
    function battery(army, k) {
      const night = k(1), sink = .12 + .4 * smooth(night) - .4 * smooth(k(3));
      for (const [i, x] of SUNK.entries()) {
        const y = ground(x, LINE), work = night > 0 && night < 1 ? Math.sin(night * Math.PI * 6 + i) : 0;
        const fire = k(4, .05 + i * .08, .62 + [0, .85, .2, .6, .95, .4][i]), kick = fire > 0 ? Math.max(0, Math.sin(clamp(fire / .4) * Math.PI)) * .5 : 0;
        army.cannon(x, y, LINE, NORTH, { scale: 1.25, sink: sink - Math.max(0, work) * .1, tilt: work * .05, recoil: kick });
        for (let j = 0; j < 14 * clamp(sink * 3); j++) {
          const side = j % 2 ? .62 : -.62;
          army.at(x + side + (hash(i, j) - .5) * .3, y, LINE + (hash(j, i) - .5) * 1.5).box(0, .04, 0, .3, .14 + hash(j) * .2, .3, j % 3 ? C.mud : C.mudWet);
        }
        const push = k.shot(1) > .3 && k.raw[3] === 0;
        for (const [j, [dx, dz]] of [[-1.05, .5], [1.05, .6], [-.4, 1.9], [.45, 2]].entries()) {
          if (push) heave(army, x + dx * .95, LINE + dz, NORTH, .34 + work * .1 * (j % 2 ? 1 : -1));
          else army.soldier(x + dx * 1.15, ground(x + dx, LINE + dz), LINE + dz, NORTH, { scale: .9, lod: 2, pose: "none" });
        }
        army.shot(x, y + .95, LINE - 1.4, NORTH, fire, 2.3);
      }
    }
    // The farm kitchen is cut open towards the viewer.
    function breakfast(army, glow, t) {
      const { x, y, z, s } = ROOM;
      army.at(x, y, z, 0, s);
      for (let i = 0; i < 7; i++) army.box(-2.1 + i * .7, -.5, 0, .68, 1, 3.4, i % 2 ? C.wood : shade(C.wood, .86));
      army.box(0, .85, -1.75, 5, 1.7, .14, C.plaster).box(-2.5, .85, 0, .14, 1.7, 3.6, shade(C.plaster, .9)).box(0, 1.74, -1.75, 5.1, .12, .2, C.woodDark).box(-2.5, 1.74, 0, .2, .12, 3.6, C.woodDark);
      for (const wx of [-1.3, 1.3]) { army.box(wx, 1.05, -1.66, .8, .66, .06, C.woodDark); glow.at(x, y, z, 0, s).box(wx, 1.05, -1.62, .66, .52, .06, [.72, .78, .86]); }
      army.at(x, y, z, 0, s).box(0, .5, .1, 2.5, .08, 1.15, C.woodDark);
      for (const a of [-1.1, 1.1]) for (const b of [-.3, .5]) army.box(a, .24, b, .1, .48, .1, C.woodDark);
      // The map on the table: Grouchy's block is pushed towards the army, then goes back.
      army.box(.12, .56, .14, 1.3, .03, .9, C.cream).box(.08, .58, .1, .9, .01, .05, C.leaf).box(-.2, .58, .3, .05, .01, .5, C.sea).box(-.3, .62, .1, .24, .1, .18, C.french).box(-.02, .62, -.1, .2, .1, .14, C.red);
      const asked = smooth(clamp(t / .35)) - smooth(clamp((t - .62) / .3));
      army.box(.62 - asked * .5, .64, .4 - asked * .1, .2, .14, .16, C.blue);
      for (const [px, pz] of [[-.95, .3], [-.85, -.2], [1.05, .1]]) army.box(px, .56, pz, .3, .03, .3, C.steel).box(px, .59, pz, .15, .05, .13, C.mudWet);
      army.box(-.95, .66, -.02, .08, .2, .08, C.leafDark);
      emperor2(army, x - .55 * s, y, z - .75 * s);
      staffOfficer(army, x + 1.02 * s, y, z - .72 * s, -.5, asked);
      army.soldier(x - 1.95 * s, y, z - .9 * s, .6, { army: "guard", scale: 1.5, lod: 2 });
    }
    const emperor2 = (brush, x, y, z) => brush.emperor(x, y, z, .25, 1.75);
    // A staff officer: blue coat, gold shoulders, hat with a plume. His right arm reaches for the map.
    function staffOfficer(brush, x, y, z, yaw, reach) {
      brush.at(x, y, z, yaw, 1.6).box(-.1, .2, 0, .14, .4, .17, C.white).box(.1, .2, 0, .14, .4, .17, C.white);
      brush.figureAt(x, y, z, yaw, 1.6).box(0, .64, 0, .38, .5, .26, C.guard).box(0, .64, .14, .1, .44, .02, C.gold);
      brush.box(-.24, .86, 0, .16, .07, .2, C.gold).box(.24, .86, 0, .16, .07, .2, C.gold).box(.25, .64, 0, .1, .38, .13, C.guard).box(-.24, .76, .12 + reach * .12, .1, .1, .2 + reach * .36, C.guard);
      brush.box(0, .98, .01, .21, .18, .2, C.skin).box(0, 1.1, 0, .3, .1, .6, C.dark).box(0, 1.17, 0, .24, .1, .4, C.dark).box(0, 1.24, 0, .1, .06, .44, C.white);
    }

    return diorama({
      id: "night-of-rain", group: "road", key: "campaign-rations", kicker: "17 to 18 June 1815", title: "Your guns sink into the mud",
      alt: "The French camp behind its guns on a ridge",
      first: 600, ms: 3600, live: true,
      foot: "Times are approximate. The 09:00 scene illustrates one account. The marker shows progress, not an exact position.",
      notes: [
        { at: 1, to: 2, title: "When did it stop?", text: "The rain began on the afternoon of 17 June. Witnesses put its end anywhere from 06:00 to 09:00 on 18 June. That left little time for the ground to dry." },
        { at: 3, to: 3, title: "Could Napoleon ride?", text: "Yes. His horse attendant, Jardin Aîné, says Napoleon left Le Caillou on horseback around 09:30 on 18 June. Later writers suggested painful haemorrhoids. We don't know whether he had them or how much any pain limited him." },
        { at: 4, to: 4, title: "Why the late start?", text: "One account says General Drouot advised Napoleon to wait for drier ground. Historians disagree about how much the mud delayed the attack." },
      ],
      beats: [
        { time: "22:00", march: 0, words: "Prussians: near Wavre", light: "rain", cam: { p: [-17, 9.5, 31], t: [-4, 1, 13], f: 36 }, say: "The storm began this afternoon. Rain still lashes your camp. Wellington's army waits on the next ridge." },
        { time: "02:00", march: 0, words: "Prussians: near Wavre", cam: { p: [-15, 5, 19.6], t: [-7.6, 2.5, 15.1], f: 40 }, say: "The rain eases, then pours down again. Your men sleep in flattened rye, a tall grain. Your heavy guns sink into the mud.",
          alt: "Crews push at guns with sunken wheels. Behind them, men sleep under blankets in the rain." },
        { time: "08:00", march: 0, words: "Prussians: you see none", light: "dawn", cam: { p: [12.6, 7, 38.5], t: [10, 2.75, 29.4], f: 34 }, drums: "wake up", say: "Breakfast at a farm called Le Caillou. Soult, your chief of staff, wants Grouchy's 33,000 men called back. You wave it off.",
          alt: "In the farmhouse, the gold-edged French command flag marks your place at the map table. A staff officer reaches for the block that represents Grouchy's men." },
        { time: "09:00", march: .1, words: "Prussians: on the road", cam: { p: [6.4, 6.6, 25], t: [3.6, 3.1, 13], f: 34 }, say: "The rain has stopped, but the ground is still soft. In one account, your gunners advise you to wait for it to dry.",
          alt: "Two gunners face your gold-edged command flag. The rain has stopped, but puddles still surround the cannons." },
        { time: "11:30", march: .5, words: "Prussians: halfway to you", light: "noon", cam: { p: [.6, 9.4, 27.5], t: [.4, -1.1, -4], f: 38 }, say: "Your guns open fire across the valley. You can see Wellington's ridge. You can't see the road from Wavre.",
          alt: "The guns fire across the valley at a thin red line on the far ridge. The Prussian marker is halfway along its road." },
      ],
      labels: [
        { at: [0, 0], text: "Your guns", cls: "fr", pos: [-3.5, 5, LINE] }, { at: [0, 0], text: "Your camp", cls: "fr", pos: [-9, 3.1, 18.4] },
        { at: [1, 1], text: "Wheels in the mud", cls: "fr", pos: [-9.4, 3.9, LINE] }, { at: [1, 1], text: "Asleep in the rye", cls: "plain", pos: [-9.2, 2.5, 19.3] },
        { at: [2, 2], text: "Your flag", cls: "fr", pos: [ROOM.x - .9, 3.7, ROOM.z - 1.2] }, { at: [2, 2], text: "Staff officer", cls: "fr", pos: [ROOM.x + 1.8, 3.6, ROOM.z - 1.2] },
        { at: [2, 2], text: "Grouchy's men", cls: "map", pos: [ROOM.x + 1.3, 2.5, ROOM.z + .8] },
        { at: [3, 3], text: "Your gunners", cls: "fr", pos: [1.1, 4.7, 13.9] }, { at: [4, 4], text: "Wellington's ridge", cls: "al", pos: [4.6, 5, -9] },
      ],
      layers: ["ground", "army", "glow", "rain"], capacity: { ground: 9400, army: 5200, glow: 24, rain: 1120 },
      statics({ ground: field }) {
        terrain(field, { x0: -30, x1: 26, z0: -18, z1: 36, wet: .6 });
        landmarks(field, { alliance: false });
        for (let i = 0; i < 1500; i++) {
          const x = -24 + hash(i, 4) * 34, z = 16.4 + hash(i, 5) * 9;
          if (x > 3 && z > 22 || BEDS.some(([bx, bz]) => Math.abs(bx - x) < 1.05 && Math.abs(bz - z) < 1.05)) continue;
          const tall = .5 + hash(i, 6) * .35;
          field.at(x, ground(x, z), z, hash(i) * 6, 1, (hash(i, 7) - .5) * .3).box(0, tall / 2, 0, .1, tall, .1, shade(C.rye, .75 + hash(i, 8) * .4)).box(0, tall, 0, .15, .2, .15, C.wheat);
        }
      },
      paint({ army, glow, rain: drops }, k) {
        const wet = mix(mix(.55, 1, k.shot(1)), 0, smooth(clamp(k.raw[2] / .45)));
        drops.begin();
        if (wet > 0) rain(drops, k.ambientTime, { cx: -9, cz: 21, amount: wet, count: 1100, size: 30, top: 14, color: DROP });
        drops.end();
        // Reuse the camp poses when only the rain needs repainting.
        const state = k.raw.join();
        if (army.state === state && army.motion === army.figureMotion) return;
        army.state = state;
        army.motion = army.figureMotion;
        army.begin(); glow.begin();
        battery(army, k);
        const awake = k.raw[2] >= .5;
        for (const [i, [x, z, yaw]] of BEDS.entries()) {
          if (awake) { if (i % 3 !== 1) army.soldier(x, ground(x, z), z, NORTH, { scale: .82, lod: 1 }); }
          else if (i % 6 === 2) sitter(army, x, z, yaw + 2.4, i); else sleeper(army, x, z, yaw, i);
        }
        for (const [x, z] of [[-8.1, 16.3], [-3.1, 16.5], [1, 18]]) if (!awake) stack(army, x, z);
        for (const [x, z] of [[-13, 14.8], [-5, 16.1], [2.4, 17], [-9.8, 21.6]]) {
          army.at(x, ground(x, z), z).box(0, .75, 0, .08, 1.5, .08, C.woodDark);
          if (!awake) glow.at(x, ground(x, z), z).box(0, 1.6, 0, .26, .32, .26, C.lantern);
        }
        const dry = 1 - .35 * smooth(k(3)) - .3 * smooth(k(4));
        for (let i = 0; i < 46; i++) {
          const x = -16 + hash(i, 11) * 30, z = 10.6 + hash(i, 12) * 6.6;
          army.at(x, ground(x, z), z).box(0, .015, 0, (.6 + hash(i, 13)) * dry, .04, (.4 + hash(i, 14) * .5) * dry, PUDDLE);
        }
        if (k.raw[2] > 0 && k.shot(3) < 1) breakfast(army, glow, k(2, .1, 1));
        if (k.raw[3] > 0) {
          emperor(army);
          for (const [i, x] of [.5, 1.7].entries()) {
            const z = 13.7 + i * .25, nod = Math.sin(k(3) * Math.PI * 4) * .06 * +(k(3) < 1);
            army.at(x, ground(x, z), z, SOUTH + .45, 1.15, nod).box(-.1, .2, 0, .13, .4, .15, C.white).box(.1, .2, 0, .13, .4, .15, C.white);
            army.figureAt(x, army.y, z, SOUTH + .45, 1.15, .36, .055, nod).box(0, .58, 0, .36, .42, .24, C.french).box(0, .58, .13, .1, .36, .02, C.white);
            army.box(-.22, .6, .02, .1, .36, .13, C.french).box(.24, .66, .14, .1, .1, .36, C.french).box(0, .87, .01, .2, .17, .2, C.skin).box(0, 1.04, .01, .28, .24, .28, C.dark).box(0, 1.2, .08, .06, .14, .06, C.red);
          }
        }
        if (k.raw[3] > 0) visibleLine(army);
        army.end(); glow.end();
      },
    });
  },
});
