window.CracktroDeck.slide({
  id: "the-guard-recoils",
  scope: true,
  build({ C, armies, diorama, terrain, landmarks, ground, grid, smooth, mix, hash }) {
    const { emperor } = window.WaterlooScenes;
    const NORTH = Math.PI;
    // Two battalion columns, front rank first. The second one follows a little behind.
    const columns = [[-3.6, 0], [.8, 2.6]].flatMap(([x, back], c) => [...grid(x, back, 7, 9, .56, .64, NORTH)].map(([gx, gz, r, i]) => ({ x: gx, z: gz, r, i, c })));
    const FIRST = 4.4, MID = 1, NEAR = -2.9;
    const SHOULDER = { p: [1.1, 6.6, 25.5], t: [1.5, .9, -6], f: 32 };

    // Four ranks lie in the sunken lane and on the slope behind it, so the hill itself hides them.
    const line = [];
    for (let r = 0; r < 4; r++) for (let i = 0; i < 46; i++) {
      const x = -12.4 + i * .54 + (r % 2) * .2 + hash(i, r) * .08;
      const from = [-10, -10.9, -12.2, -13.1][r], to = [-8.2, -8.75, -9.4, -10.1][r];
      line.push({ x, r, i, from, to });
    }
    const SCALE = .92;
    function rising(brush, x, y, z, t, pose) {
      if (t <= 0) return brush.soldier(x, y, z, 0, { army: "footguard", pose: "lie", scale: SCALE });
      if (t >= 1) return brush.soldier(x, y, z, 0, { army: "footguard", pose, scale: SCALE, lod: 2 });
      const a = armies.footguard;
      const base = y + .12 * (1 - t), tilt = (1 - t) * Math.PI / 2;
      brush.at(x, base, z, 0, SCALE, tilt).box(-.09, .18, 0, .13, .36, .15, a.legs).box(.09, .18, 0, .13, .36, .15, a.legs);
      return brush.figureAt(x, base, z, 0, SCALE, .36, .012 + .043 * t, tilt).box(0, .55, 0, .36, .4, .24, a.coat)
        .box(0, .56, .125, .1, .38, .02, C.white).box(0, .82, .01, .2, .17, .2, C.skin).box(0, .97, 0, .24, .2, .24, a.hat);
    }

    // The whole ridge: every block starts behind the crest and ends on the slope in front of it.
    const host = [];
    for (let row = 0; row < 3; row++) for (let b = 0; b < 9; b++) {
      const cx = -21 + b * 5 + (row % 2) * 1.4;
      for (const [x, z, r, i] of grid(cx, 0, 8, 4, .5, .6, 0)) host.push({ x, z, r, i, b, row });
    }
    const horsemen = Array.from({ length: 34 }, (_, i) => ({ x: (i % 2 ? 11 : -17) + (i % 17) * .62 - 2, back: hash(i, 4) * 3 + (i % 3), i }));

    function wellington(brush, x, z, wave) {
      const y = ground(x, z);
      brush.horse(x, y, z, .5, { scale: 1.3 });
      brush.box(0, 1.0, -.05, .46, .12, .46, C.white).box(-.25, .8, .06, .12, .5, .18, C.black).box(.25, .8, .06, .12, .5, .18, C.black);
      brush.figureAt(x, y, z, .5, 1.3, 1);
      brush.box(0, 1.3, -.04, .38, .52, .28, C.dark).box(0, 1.64, -.03, .22, .2, .21, C.skin).box(0, 1.78, -.05, .2, .1, .2, C.wood);
      brush.box(.3, 1.7 + wave * .12, 0, .1, .56, .12, C.dark).box(.32 + wave * .16, 2.12 + wave * .12, 0, .62, .13, .24, C.black).box(.32 + wave * .16, 2.24 + wave * .12, 0, .36, .12, .2, C.black);
    }

    return diorama({
      id: "the-guard-recoils", group: "battle", battle: true, kicker: "The last attack", title: "The Guard walks into the trap",
      alt: "Dusk on the ridge of Mont-Saint-Jean",
      disc: frame => ({ at: [-.13, .09 - .06 * frame.reveal(5), -1], size: .078 }),
      ms: 3200,
      foot: "Height exaggerated. One figure stands for many men. Times are estimates.",
      notes: [
        { at: 0, to: 2, title: "The grumblers", text: "Old Guard veterans were called grognards, or grumblers. They could complain in front of the emperor himself." },
        { at: 4, to: 5, title: "What did he say?", text: "General Cambronne is credited with “The Guard dies, it does not surrender”, and with one much shorter word. He denied saying the first." },
      ],
      beats: [
        { when: "About 19:30", time: "19:30", march: 1, cam: SHOULDER,
          say: "One reserve is left: the Imperial Guard, your best soldiers, in tall fur hats.",
          alt: "At sunset, you look out from beside the gold-edged French command standard. Two columns of the Imperial Guard wait in the valley, facing a bare ridge." },
        { time: "19:30", march: 1, cam: { p: [1, 5, 13.2], t: [.3, 1.1, -7], f: 38 }, drums: "attack", say: "You send it in. The drums beat, and the columns climb.",
          alt: "Seen from behind, two columns in tall bearskin hats climb towards the setting sun." },
        { time: "19:30", march: 1, cam: { p: [1.6, 5.1, 7.2], t: [.3, 1.9, -9], f: 42 }, say: "The top of the hill looks empty. You see grass and sky.",
          alt: "The front ranks are almost at the crest. Nothing stands on it." },
        { time: "19:30", march: 1, badges: ["hides", "shields", "exhausts", "blinds", "springs"],
          say: "About 1,500 British Foot Guards were lying flat behind the crest. They stand up and fire.",
          alt: "A long line of red coats now stands on the crest that was empty, firing down into the front ranks of the Guard." },
        { time: "19:30", march: 1, cam: { p: [1.2, 5.2, 12], t: [.4, 1.4, -7], f: 40 },
          drums: "come back", say: "The Guard turns back. Accounts tell of a cry across the field: “La Garde recule!” The Guard is retreating.",
          alt: "The Guard comes back down the slope towards the viewer in broken groups. The red line holds the crest." },
        { when: "About 20:00", time: "20:00", march: 1, cam: { ...SHOULDER, t: [1.5, 1.8, -6] },
          say: "Wellington is said to wave his hat. The whole ridge comes down at you.",
          alt: "The view returns to your position beside the gold-edged French command standard. The ridge that looked empty is covered from side to side with red blocks, flags and horsemen coming down." },
      ],
      labels: [
        { at: [0, 0], text: "You", cls: "fr", pos: [2.2, 5, 15.5] }, { at: [5, 5], text: "You", cls: "fr", pos: [2.2, 5, 15.5] },
        { at: [0, 4], text: "Imperial Guard", cls: "fr", pos: n => [[-3.6, 2.4, 2], [-3.6, 2.4, -1.4], [-3.8, 3.6, -5], [1, 2.6, -2.2], [-3.4, 2.9, 0]][n] },
        { at: [3, 4], text: "British Foot Guards", cls: "al", pos: [-6, 4.95, -8.4] },
        { at: [5, 5], text: "Wellington", cls: "al", pos: [-.7, 5.3, -8.6] }, { at: [5, 5], text: "Allied army", cls: "al", pos: [-11.5, 5, -7] },
      ],
      layers: ["ground", "army", "glow"], capacity: { ground: 8600, army: 15000, glow: 400 },
      statics({ ground: land }) {
        terrain(land, { z0: -16, z1: 24, x0: -32, x1: 32, wet: .3 });
        landmarks(land, { only: "west" });
      },
      paint({ army, glow }, k) {
        army.begin(); glow.begin();
        if (k.shot(1) < .7 || k.shot(5) > .3) emperor(army, 2.2, 15.5, 1.8);

        const up = mix(0, FIRST - MID, smooth(k(1))) + (MID - NEAR) * smooth(k(2));
        const flight = k(4), end = k(5);
        for (const m of columns) {
          const falls = m.r < 4 && hash(m.i * 3 + m.c, m.r) < .62 - m.r * .12;
          const hit = falls ? k(3, .46 + hash(m.i, m.r + 5) * .16, .82 + hash(m.r, m.i) * .16) : 0;
          const loose = smooth(flight), late = (8 - m.r) * .02;
          const run = smooth(k(4, late, 1)) * (2.6 + hash(m.i, m.r) * 2.6) + smooth(end) * 6.4;
          const x = m.x + (hash(m.r, m.i + 9) - .5) * 2.4 * loose + (m.c ? .8 : -.8) * loose, z = FIRST + m.z - up + run;
          if (hit >= 1) continue;
          if (hit > 0) { army.death(x, ground(x, z), z, hit, 1.1); continue; }
          const turned = flight > late + .03;
          const yaw = turned ? (hash(m.i, m.r + 2) - .5) * .7 : NORTH;
          army.soldier(x, ground(x, z), z, yaw, { army: "guard", scale: .92, phase: up + run + m.i * .05, lod: k.shot(5) > .6 ? 1 : 2, pose: !turned && m.r === 0 && k(3) > .7 ? "aim" : "shoulder" });
        }
        if (flight < .02) for (const [x, back] of [[-1.4, .4], [3, 3]]) {
          const z = FIRST + back - up;
          army.flag(x, ground(x, z), z, .3, "guard", .85);
        }

        for (const m of line) {
          const t = smooth(k(3, .02 + hash(m.i, 6) * .06 + m.r * .03, .3 + m.r * .03));
          const down = smooth(k(5, hash(m.i) * .06, 1)) * 6.4, z = mix(m.from, m.to, t) + down;
          const y = down > 0 ? ground(m.x, z) : mix(ground(m.x, m.from), ground(m.x, m.to), t);
          rising(army, m.x, y, z, t, down > 0 ? "charge" : m.r < 2 && k(4) < .5 ? "aim" : "shoulder");
          if (m.r < 2 && k(3) > .36 && k(4) < 1) {
            // Half of the flashes and some smoke stay on the held frame, so a still shows the volley.
            const held = hash(m.i, m.r + 1) < .5 ? .06 : .4, lit = held < .1 && k(3) > .4 && k(4) === 0;
            const start = .38 + hash(m.i, m.r + 3) * .14;
            army.shot(m.x + .1, y + .7, z + .75, 0, k(3, start, 1) * held + k(4) * (1 - held), .5);
            if (lit) glow.at(m.x + .1, y + .68, z + 1.2).box(0, 0, 0, .3, .3, .3, C.flash).box(0, 0, .1, .5, .14, .14, C.ember).box(0, 0, .1, .14, .5, .14, C.ember);
          }
        }

        const wave = k(5);
        if (wave > 0) {
          for (const m of host) {
            const go = smooth(k(5, m.row * .05 + hash(m.b) * .05, .92)), z = mix(-14 - m.row * 3.4, 1.2 - m.row * 4.6 + hash(m.b, m.row) * 1.8, go) + m.z;
            army.soldier(m.x, ground(m.x, z), z, 0, { army: "allied", scale: .92, phase: z, lod: m.r ? 0 : 1, pose: m.r ? "shoulder" : "charge" });
          }
          for (const [b, row] of [[0, 0], [2, 0], [4, 0], [6, 0], [8, 0], [1, 2], [2, 2], [5, 2], [7, 2]]) {
            const go = smooth(k(5, row * .05 + hash(b) * .05, .92)), x = -21 + b * 5, z = mix(-14 - row * 3.4, 1.2 - row * 4.6 + hash(b, row) * 1.8, go);
            army.flag(x, ground(x, z), z, 0, "allied", 1.25);
          }
          for (const m of horsemen) {
            const z = mix(-17 - m.back, 5 - m.back, smooth(k(5, .1, 1)));
            army.rider(m.x, ground(m.x, z), z, 0, { army: "allied", kind: "dragoon", phase: z, scale: 1 });
          }
          wellington(army, -3.4, -8.5, Math.sin(wave * 14) * (1 - wave) + wave);
        }
        army.end(); glow.end();
      },
    });
  },
});
