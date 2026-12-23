window.CracktroDeck.slide({
  id: "beat-the-charge",
  scope: true,
  build({ hbib, C, diorama, terrain }) {
    return diorama({
      id: "beat-the-charge", group: "trap", kicker: "Battlefield signals / Tambours", title: "Beat the charge",
      foot: [hbib("quinet-waterloo", "Edgar Quinet"),
        " describes drums beating the charge as the Guard advanced at Waterloo. The rhythm here is our own."],
      beats: [
        { cam: { p: [1.4, 1.45, 4], t: [0, .85, 0], f: 32 },
          say: "Your men can lose sight of a flag and still hear a drum. They know what a familiar beat means.",
          alt: "A French drummer holds two sticks above a brass drum with red hoops. Ranks of infantry wait behind him." },
        { when: "La charge", drums: "attack", cam: { p: [3, 2.5, 7], t: [0, .9, 0], f: 35 },
          say: "The drummers beat the charge. The column moves. How would you tell a distant commander which road to take?",
          alt: "The drummer strikes the drum as the ranks on either side advance." },
      ],
      statics({ ground }) { terrain(ground, { heightAt: () => 0, soil: false }); },
      paint({ army }, k) {
        army.begin();
        const t = k(1);
        for (let i = -4; i <= 4; i++) for (let r = 0; r < 4; r++) {
          if (!i && r < 3) continue;
          army.soldier(i * .87, 0, -1.6 - r * .8 + t * 2.5, 0, { phase: t * 2.5, lod: 2, scale: 1.25 });
        }
        army.soldier(0, 0, 0, 0, { pose: "down", scale: 1.35, lod: 2 });
        army.box(0, .44, .34, .5, .38, .4, C.brass).box(0, .65, .34, .54, .04, .44, C.cream);
        for (const y of [.25, .6]) army.box(0, y, .34, .55, .065, .45, C.red);
        for (const x of [-.18, 0, .18]) army.box(x, .43, .55, .025, .32, .025, C.white);
        for (const side of [-1, 1]) {
          const lift = .1 * side * Math.sin(t * Math.PI * 8);
          army.box(side * .21, .82 + lift, .29, .04, .04, .46, C.wood, .35 - lift * 4);
        }
        army.end();
      },
    });
  },
});
