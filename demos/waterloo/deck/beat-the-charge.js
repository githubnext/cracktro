window.CracktroDeck.slide({
  id: "beat-the-charge",
  scope: true,
  build({ hbib, C, diorama, terrain, hash }) {
    return diorama({
      id: "beat-the-charge", group: "trap", kicker: "Battlefield signals / Tambours", title: "Beat the charge",
      infantry: true,
      subject: { label: "View the drummer’s uniform", centre: [0, .68, .15], size: [.7, 1.36, .7] },
      foot: [hbib("quinet-waterloo", "Edgar Quinet"),
        " describes drums beating the charge as the Guard advanced at Waterloo. The rhythm here is our own."],
      beats: [
        { cam: { p: [1.4, 1.45, 4], t: [0, .52, 0], f: 32 },
          say: "Smoke hides the flag. How can you tell the men to advance?",
          alt: "Banks of powder smoke surround the waiting infantry. A drummer holds two sticks above a brass drum with red hoops." },
        { when: "La charge", drums: "attack", cam: { p: [3, 2.5, 7], t: [0, .55, 0], f: 35 },
          say: "They hear the charge and march out of the smoke. But how do you reach a marshal miles away?",
          alt: "The drummer strikes the drum. Blue coats emerge from the smoke on either side of him." },
      ],
      statics({ ground }) { terrain(ground, { heightAt: () => 0, soil: false }); },
      paint({ army }, k) {
        army.begin();
        const t = k(1);
        // The ranks march through the smoke; keep the foreground clear around the drum.
        for (let i = 0; i < 150; i++) {
          const size = 1 + hash(i, 1) * 1.6;
          const x = (hash(i, 2) - .5) * 12 + .45 * t;
          const z = -3.5 + hash(i, 3) * 2.4 + Math.min(2.3, Math.abs(x) * .54);
          army.cloud(x, .25 + hash(i, 4) * 1.7 + .22 * t, z, size, size * .8, i % 4 ? C.smoke : C.white, .8 - .35 * t);
        }
        for (let i = -4; i <= 4; i++) for (let r = 0; r < 4; r++) {
          if (!i && r < 3) continue;
          army.soldier(i * .87, 0, -1.6 - r * .8 + t * 2.5, 0, { phase: t * 2.5, lod: 2, scale: 1.25 });
        }
        const swing = .45 * Math.sin(t * Math.PI * 8);
        army.drummer(-swing, swing);
        army.end();
      },
    });
  },
});
