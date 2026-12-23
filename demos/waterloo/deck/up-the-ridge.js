window.CracktroDeck.slide({
  id: "up-the-ridge",
  scope: true,
  css: `
    .wl-view::after { content: ""; position: absolute; inset: 0; pointer-events: none;
      background: radial-gradient(ellipse, transparent 44%, #100d2099), linear-gradient(#100d20, transparent 24%, transparent 74%, #100d20); }
    .wl-up-the-ridge .wl-head { background: none; clip-path: none; text-shadow: 0 3px 10px #100d20; }
    .wl-up-the-ridge .wl-head h2 { font-size: 84px; }
  `,
  build({ diorama, terrain, ground, C, hash, mix, smooth }) {
    const ranks = Array.from({ length: 36 * 9 }, (_, i) => {
      const file = i % 36, row = Math.floor(i / 36);
      return {
        x: (file - 17.5) * 1.05 + (file < 18 ? -.55 : .55) + .25 * hash(i, 1),
        back: row * 1.95 + .65 * hash(i, 2), seed: hash(i, 3),
        standard: row === 1 && file % 8 === 3, lancer: file < 8 || file >= 28,
      };
    });
    const guns = [-15, -10, -5, -2, 3, 7, 12, 16];
    const front = k => 6 - 6 * k(0) - 7 * k.raw[1];
    return diorama({
      id: "up-the-ridge", group: "battle", battle: true, infantry: false,
      kicker: "Mont-Saint-Jean", title: "Charge!",
      first: 4800, ms: 4800, live: true, disc: { at: [.31, .29, -1], size: .085 },
      beats: [
        { light: "evening", cam: { p: [-9, 11, 24], t: [0, 1, 4], f: 52 },
          say: "Wave after wave. Nearly ten thousand French horsemen.",
          alt: "The view sweeps down among French cavalry galloping uphill. Tricolours bob above the ranks. Hooves thunder on both sides." },
        { say: "The guns open fire. For a moment the hill vanishes.",
          alt: "Cannon flash along the crest. Mud flies up beside the horses. The riders plunge into rolling powder smoke." },
      ],
      camera(cam, k) {
        const dive = smooth(k(0)), rush = k.raw[1], z = front(k);
        const shake = .04 * Math.sin(15 * k.t) + .08 * rush * Math.sin(24 * k.t);
        return {
          p: [mix(cam.p[0], 0, dive) + shake, mix(cam.p[1], 2.3 + rush * rush * 2.7, dive) + shake, z + mix(18, 6, dive) - rush * 2],
          t: [0, mix(1, 3.4, dive) + rush, z - 5], f: cam.f + 10 * rush,
        };
      },
      layers: ["ground", "army", "glow"], capacity: { ground: 11000, army: 16000, glow: 600 },
      statics({ ground: land }) {
        terrain(land, { wet: .55, z1: 26 });
        for (const x of guns) land.cannon(x, ground(x, -9), -9, 0);
      },
      paint({ army, glow }, k) {
        army.begin(); glow.begin();
        const z0 = front(k), rush = k.raw[1];
        for (const m of ranks) {
          const phase = k.t * 3 + m.seed * 6;
          const x = m.x + .14 * Math.sin(phase * .6), z = z0 + m.back + .12 * Math.sin(phase);
          const y = ground(x, z);
          army.shadow(x, y, z, .64, 1.36, C.mud);
          army.rider(x, y + .055 * Math.abs(Math.sin(phase * 5)), z, Math.PI, {
            phase, scale: .92, kind: m.lancer ? "lancer" : "cuirassier",
            color: m.seed < .12 ? C.grey2 : m.seed < .55 ? C.bayDark : C.bay,
          });
          if (m.standard) army.flag(x + .24, y + .85, z, -.55 + .2 * Math.sin(phase), "french", 1.15);
          if (m.seed < .35) army.cloud(x, y + .2, z + .8, 1.3, .65, C.soil, .45);
        }
        for (const [i, x] of guns.entries()) {
          const y = ground(x, -9) + .65;
          const t = (k.t / 3.2 + i * .13 + .065) % 1;
          army.cloud(x + t * 2, y + t, -9, 6, 2.5, C.smokeDark, .32);
          if (!rush) continue;
          army.cloud(x + 3 * t, y + 1.5 * t, -7.8 + t, 8, 5, C.smokeDark, .8 * Math.sin(Math.PI * t));
          army.puff(x, y, -7.6, t, 2.2);
          if (t < .22) {
            const size = 1 - t / .22;
            for (let j = 0; j < 24; j++) {
              const a = j * 2.4, r = (.25 + t * 6) * hash(j, i);
              glow.at(x + Math.cos(a) * r, y + Math.sin(a) * r, -7.5 + r, 0, size)
                .box(0, 0, 0, .08 + .36 * size, .12 + .35 * size, .6, j % 3 ? C.ember : C.flash, a);
            }
          }
          const hit = (t + .78) % 1, dx = x * .65, dz = -5.5 + hash(i, 4) * 5;
          const floor = ground(dx, dz);
          army.puff(dx, floor, dz, hit, 1.6, { color: C.soilDark, light: C.mud });
          for (let j = 0; j < 14; j++) {
            const a = j * 2.4, r = hit * (1 + hash(i, j));
            army.at(dx + Math.cos(a) * r, floor + 9 * hit * (1 - hit), dz + Math.sin(a) * r)
              .box(0, 0, 0, .09, .16, .09, C.mudDark, a + hit * 8);
          }
        }
        army.end(); glow.end();
      },
    });
  },
});
