window.CracktroDeck.slide({
  id: "first-assaults",
  scope: true,
  build({ C, diorama, terrain, landmarks, ground, grid, places, smooth, mix, hash }) {
    const { allies } = window.WaterlooScenes;
    const NORTH = Math.PI, EAST = Math.PI / 2;
    const commandX = 1.25, commandZ = 15.5;
    const block = (x, z, w, d, yaw = NORTH, gx = .46, gz = .54) => [...grid(x, z, w, d, gx, gz, yaw)].map(([px, pz, r, i]) => ({ x: px, z: pz, dx: px - x, dz: pz - z, r, i, yaw }));

    // Reille's wing: each block leaves the ridge a little later than the last and never comes back.
    const [HX, HZ] = places.hougoumont;
    const siege = [[-11, 13, -12.8, 8.4], [-15.4, 13.4, -17.4, 8.6], [-20, 13, -21.4, 4.6], [-7, 13.4, -9.4, 5.2], [-24.4, 13.4, -20.6, -.8]]
      .map(([x, z, tx, tz], b) => ({ b, x, z, tx, tz, yaw: Math.atan2(HX - tx, HZ + 1 - tz), men: block(0, 0, 7, 5) }));
    const garrison = [...Array.from({ length: 11 }, (_, i) => [HX - 2.6 + i * .52, HZ + 3.05, 0]), ...Array.from({ length: 6 }, (_, i) => [HX + 2.75, HZ + .2 + i * .5, EAST]),
      ...Array.from({ length: 6 }, (_, i) => [HX - 2.85, HZ + .2 + i * .5, -EAST])];

    const columns = [5.4, 9.1, 12.8, 16.5].flatMap((x, c) => block(x, 0, 7, 9).map(m => ({ ...m, c, cx: x })));
    const START = 13.6, TOP = -4.9;
    const reserves = [[-2.4, 17.6, 9, 4], [3.6, 18.4, 9, 4], [-9, 17.8, 9, 4], [10.5, 18, 9, 4], [17.4, 18.2, 9, 4], [-16, 18, 9, 4]].map(([x, z, w, d]) => ({ x, z, men: block(x, z, w, d) }));
    const battery = [3.4, 5.6, 7.8, 10, 12.2, 14.4, 16.6];
    const hiddenLine = [0, 1].flatMap(r => Array.from({ length: 36 }, (_, i) => ({ r, i, x: 3.1 + i * .44 + r * .18, from: -13.4 - r * .6, to: -8.7 - r * .55 })));
    const behind = allies.filter(([x, , , row]) => !(row === 0 && x > 2.4 && x < 20));
    const charge = Array.from({ length: 45 }, (_, i) => ({ i, x: 4 + (i % 15) * .95 + hash(i, 2) * .4, back: Math.floor(i / 15) * 1.7 + hash(i, 3) * .9, grey: i % 15 > 8, a: hash(i, 7) }));
    const lancers = Array.from({ length: 44 }, (_, i) => ({ i, s: i % 2 ? 1 : -1, n: Math.floor(i / 2) }));
    const smudge = Array.from({ length: 190 }, (_, i) => ({ x: 42 + (i % 10) * .62 + hash(i) * .2, z: -9 + Math.floor(i / 10) * .8 + hash(i, 2) * .2 }));
    const flash = (glow, x, y, z, yaw, size = 1) => glow.at(x, y, z, yaw, size).box(0, 0, 0, .22, .22, .3, C.flash).box(0, 0, 0, .4, .12, .14, C.ember);

    return diorama({
      id: "first-assaults", group: "battle", battle: true, kicker: "Late morning to mid-afternoon", title: "Two attacks break on farm and ridge",
      alt: "The whole battlefield from above and behind the French ridge", ms: 3600, first: 1200,
      foot: "Height exaggerated. One figure stands for many men. Times are estimates.",
      notes: [
        { at: 1, to: 1, title: "The gate", text: "A few French soldiers broke through a gate at Hougoumont. Guardsmen forced it shut behind them. A young French drummer was spared." },
        { at: 2, to: 2, title: "The order for Grouchy", text: "In one account, a courier delivered Soult's 10 am order that afternoon. Britain's George Scovell could read some coded French messages in Spain in 1812. We don't know if this order was coded or if Wellington or Blücher read it." },
        { at: 3, to: 3, title: "A farmer as a map", text: "Decoster, a local farmer, was made to stay near the emperor and point out the land. He was an unwilling guide." },
        { at: 4, title: "The cask", text: "A soldier remembered a cannon shot going right through a ration cask, the barrel that held supplies for the men." },
      ],
      beats: [
        { time: "11:30", march: .5, light: "noon", cam: { p: [-3.4, 27, 38], t: [1.6, 0, 1.6], f: 47 },
          drums: "assemble", say: "Your plan is simple. Keep Wellington busy on his right, then break through near his centre.",
          alt: "The whole battlefield from above. The French army stands on the near ridge, Wellington's army on the far one. Two walled farms lie between them." },
        { when: "Around 11:30", time: "11:30", march: .5, cam: { p: [-18.4, 14.5, 21], t: [-13.4, 0, 3.3], f: 39 },
          drums: "march", say: "Hougoumont, a walled farm, is only a distraction. Yet it swallows more and more men.",
          alt: "Five blocks of French infantry leave the ridge one after another and end up around the walls of Hougoumont. Red soldiers fire from inside." },
        { when: "About 13:15", time: "13:15", march: .62, cam: { p: [-10, 7.6, 28], t: [25, -1.3, 0], f: 34 },
          drums: "alarm", say: "A dark smudge appears in the east. You hope for Grouchy, your own marshal. They are Prussians.",
          alt: "A gold-edged tricolour on a riderless white horse marks your command position. Far to the east, at the edge of the field, a dark mass with yellow flags has appeared." },
        { when: "About 13:30", time: "13:30", march: .66, badges: ["exhausts", "blinds"], cam: { p: [1.8, 15.5, 22.5], t: [8.6, .8, -4.6], f: 40 },
          drums: "charge", say: "General d'Erlon's columns cross the valley. The climb wears them out, and they cannot see over the top.",
          alt: "Four deep French columns have crossed the valley and climbed the opposite slope. They are close to the crest." },
        { when: "Soon after", time: "13:30", march: .67, badges: ["springs"], cam: { p: [18.4, 14.5, 13.5], t: [9.8, .6, -6.6], f: 42 },
          drums: "come back", say: "The hidden line steps up and fires. Then British cavalry charges through it, and your columns break.",
          alt: "A red line fires from the crest. British horsemen ride downhill into the French columns, which run back." },
        { when: "Mid-afternoon", time: "15:00", march: .72, cam: { p: [2.4, 21, 29], t: [7.2, 0, .2], f: 44 },
          say: "The cavalry rides too far, and your horsemen cut it up in turn. But the ridge still stands.",
          alt: "The British horsemen are scattered near the French guns, with French lancers closing in from both sides. The red line on the ridge is unbroken." },
      ],
      labels: [
        { at: [0, 0], text: "Your army", cls: "fr", pos: [-5.6, 4.6, 16] }, { at: [0, 0], text: "Wellington's army", cls: "al", pos: [-10, 4.6, -14] },
        { at: [0, 1], text: "Hougoumont", cls: "plain", pos: [HX, 4.2, HZ] }, { at: [0, 0], text: "La Haye Sainte", cls: "plain", pos: [3.4, 3.2, -3.4] },
        { at: [3, 3], text: "La Haye Sainte", cls: "plain", pos: [.4, 3.8, -3.6] },
        { at: [1, 1], text: "Your left wing", cls: "fr", pos: [-10.6, 3.6, 8.2] },
        { at: [2, 2], text: "Prussians", cls: "pr", pos: [44, 5.4, -2] }, { at: [2, 2], text: "You", cls: "fr", pos: [commandX, 6.9, commandZ] },
        { at: [3, 3], text: "D'Erlon's columns", cls: "fr", pos: [11, 3.6, .4] },
        { at: [4, 4], text: "British foot soldiers", cls: "al", pos: [7.4, 5.2, -9.4] }, { at: [4, 4], text: "British cavalry", cls: "al", pos: [12.4, 4.4, -4] },
        { at: [5, 5], text: "British cavalry", cls: "al", pos: [10.6, 3.4, 4.6] }, { at: [5, 5], text: "French lancers", cls: "fr", pos: [-.6, 4.4, 7] },
        { at: [5, 5], text: "Wellington's army", cls: "al", pos: [-3.4, 4.8, -10] },
      ],
      layers: ["ground", "army", "glow"], capacity: { ground: 12500, army: 14000, glow: 500 },
      statics({ ground: land }) {
        terrain(land, { x0: -36, x1: 40, z0: -13, z1: 26, wet: .3 });
        terrain(land, { x0: -36, x1: 40, z0: -27, z1: -13, wet: .3, soil: false });
        terrain(land, { x0: 40, x1: 58, z0: -27, z1: 26, wet: .3 });
        landmarks(land);
      },
      paint({ army, glow }, k) {
        army.begin(); glow.begin();
        const near = k.shot(1) > .5 && k.shot(2) < .5;

        // The left wing, pulled in block after block.
        for (const s of siege) {
          const formation = time => {
            const t = smooth((time - s.b * .13) / .48);
            const yaw = NORTH + (s.yaw - NORTH - (s.yaw > 0 ? 0 : -Math.PI * 2)) * smooth(t * 2 - 1);
            return { t, x: mix(s.x, s.tx, t), z: mix(s.z, s.tz, t), yaw, c: Math.cos(yaw - NORTH), n: Math.sin(yaw - NORTH) };
          };
          const rank = formation(k(1)), { x, z, yaw, t } = rank;
          for (const m of s.men) {
            const impact = .7 + hash(m.i, s.b) * .15;
            const hit = hash(m.i + s.b * 9, m.r) < .16 ? k(1, impact, .95) : 0;
            if (hit >= 1) continue;
            const pos = hit > 0 ? formation(impact) : rank;
            const px = pos.x + m.dx * pos.c + m.dz * pos.n, pz = pos.z - m.dx * pos.n + m.dz * pos.c;
            if (hit > 0) { army.death(px, ground(px, pz), pz, hit); continue; }
            army.soldier(px, ground(px, pz), pz, yaw, { army: "french", scale: 1, lod: near ? 2 : 1, phase: t * 9 + m.i * .05, pose: t >= 1 && m.r === 0 ? "aim" : "shoulder" });
            if (t >= 1 && m.r === 0 && k(1) > .75) {
              if (hash(m.i, s.b + 2) < .5) flash(glow, px + Math.sin(yaw) * 1.15, ground(px, pz) + .75, pz + Math.cos(yaw) * 1.15, yaw);
              else army.shot(px + Math.sin(yaw) * .7, ground(px, pz) + .7, pz + Math.cos(yaw) * .7, yaw, .4, .45);
            }
          }
          const fx = x - Math.sin(yaw) * 1.6, fz = z - Math.cos(yaw) * 1.6;
          army.flag(fx, ground(fx, fz), fz, 0, "french", 1);
        }
        for (const [i, [x, z, yaw]] of garrison.entries()) {
          army.soldier(x, ground(x, z) + .34, z, yaw, { army: "allied", scale: .9, lod: 1, pose: k(1) > .5 ? "aim" : "shoulder" });
          if (k(1) > .6 && hash(i, 5) < .55) flash(glow, x + Math.sin(yaw) * 1.05, ground(x, z) + 1, z + Math.cos(yaw) * 1.05, yaw);
        }
        army.flag(HX + 1.6, ground(HX, HZ + 1.6), HZ + 1.8, 0, "allied", 1.35);

        for (const r of reserves) {
          for (const m of r.men) army.soldier(m.x, ground(m.x, m.z), m.z, NORTH, { army: "french", scale: 1, lod: 0 });
          army.flag(r.x - 2.2, ground(r.x, r.z), r.z + 1, 0, "french", 1);
        }
        const heading = mix(NORTH, EAST * .91, smooth(k(2, 0, .5)) * (1 - smooth(k.shot(3))));
        army.mountedEmperor(commandX, ground(commandX, commandZ), commandZ, heading, { scale: 1.65 });

        // The hidden army. It stays behind the crest except for one line.
        for (const [x, z] of behind) army.soldier(x, ground(x, z), z, 0, { army: "allied", scale: 1, lod: 0 });
        for (let i = 0; i < 7; i++) army.flag(-19 + i * 6.2, ground(-19 + i * 6.2, -15.6), -15.6, 0, "allied", 1.25);
        const step = smooth(k(4, 0, .22));
        for (const m of hiddenLine) {
          const z = mix(m.from, m.to, step), y = ground(m.x, z);
          army.soldier(m.x, y, z, 0, { army: "allied", scale: 1, lod: 1, pose: step >= 1 && k(5) < .3 ? "aim" : "shoulder" });
          if (m.r === 0 && step >= 1 && k(5) === 0) {
            if (hash(m.i, 8) < .5) flash(glow, m.x + .1, y + .75, z + 1.15, 0, 1.2);
            else army.shot(m.x, y + .7, z + .7, 0, Math.min(.42, k(4, .22, .7)), .55);
          }
        }
        for (const x of [4, 11, 18]) army.flag(x, ground(x, mix(-14, -9.6, step)), mix(-14, -9.6, step), 0, "allied", 1.25);

        // The French guns on the near ridge.
        for (const x of battery) {
          army.cannon(x, ground(x, 10.2), 10.2, NORTH, { scale: 1 });
          if (k(3) > 0 && k(4) < .2) army.shot(x, ground(x, 10) + .7, 9.2, NORTH, (k(3) * 2.4 + hash(x)) % 1, .8);
        }

        // Four columns cross, climb, and break.
        const march = smooth(k(3)), rout = k(4, .4, 1), rally = smooth(k(5));
        for (const m of columns) {
          const seed = hash(m.i * 5 + m.c, m.r), falls = seed < .4 - m.r * .02;
          const impact = .24 + seed * .7, hit = falls ? k(4, impact, .5 + seed * .9) : 0;
          if (hit >= 1) continue;
          const retreat = hit > 0 ? smooth((impact - .4) / .6) : smooth(rout);
          const flee = retreat * (4.4 + hash(m.r, m.i + m.c) * 4) * (1 - m.r * .03), wide = retreat * (hash(m.i, m.r + m.c) - .5) * 3.4;
          const z = mix(mix(START, TOP, march) + m.dz + flee, 13.2 + m.dz * .8, rally), x = m.x + wide * (1 - rally * .7);
          if (hit > 0) { army.death(x, ground(x, z), z, hit); continue; }
          army.soldier(x, ground(x, z), z, rout > .02 && rally < .9 ? (hash(m.i, m.r) - .5) * .8 : NORTH, { army: "french", scale: 1, lod: 1, phase: z + m.i * .05 });
        }
        if (rout < .1) for (const c of [0, 1, 2, 3]) { const x = 5.4 + c * 3.7 - 1.9, z = mix(START, TOP, march) + 1.4; army.flag(x, ground(x, z), z, 0, "french", 1.15); }

        // British cavalry: through the line, down the slope, and one ridge too far.
        const ride = smooth(k(4, .34, 1));
        if (ride > 0) for (const m of charge) {
          const impact = .5 + m.a * .4, lost = m.a < .56 ? k(5, impact, .72 + m.a * .4) : 0;
          if (lost >= 1) continue;
          const far = lost > 0 ? smooth(impact / .55) : smooth(k(5, 0, .55));
          const loop = m.a >= .56 ? smooth(k(5, .55, 1)) : 0;
          const z = mix(-15.5 - m.back, .2 - m.back * 1.2, ride) + far * (7.6 + m.back * .4) - loop * (3 + m.a * 5), x = m.x + (hash(m.i, 9) - .5) * 5 * far;
          if (lost > 0) { army.death(x, ground(x, z), z, lost, 1.4); continue; }
          army.rider(x, ground(x, z), z, loop > .05 ? NORTH + (m.a - .8) : (m.a - .5) * .5, { army: "allied", kind: "dragoon", scale: 1.1, phase: z + m.i, ...(m.grey ? { color: C.snow, mane: C.grey2 } : {}) });
        }
        const close = smooth(k(5, .3, .95));
        if (close > 0) for (const m of lancers) {
          const side = m.s > 0 ? 24 : -7, x = mix(side + m.s * (m.n % 6) * 1.1, 10 + m.s * (3.4 + (m.n % 6) * 1.15), close), z = 3.2 + Math.floor(m.n / 6) * 1.7 + hash(m.i, 3) * .8;
          army.rider(x, ground(x, z), z, -m.s * EAST, { army: "french", kind: "lancer", scale: 1.1, phase: x + m.i });
        }

        if (k.shot(2) > 0) {
          for (const m of smudge) army.soldier(m.x, ground(m.x, m.z), m.z, -EAST, { army: "prussian", scale: 1.15, lod: 0 });
          for (const z of [-7, -2.4, 2.2]) army.flag(42.4, ground(42, z), z, .8, "prussian", 1.5);
        }
        army.end(); glow.end();
      },
    });
  },
});
