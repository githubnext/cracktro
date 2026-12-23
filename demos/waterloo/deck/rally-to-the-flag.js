window.CracktroDeck.slide({
  id: "rally-to-the-flag",
  scope: true,
  build({ h, hbib, C, diorama, terrain, hash }) {
    return diorama({
      id: "rally-to-the-flag", group: "trap", kicker: "Battlefield signals / Flags", title: "Find your flag",
      foot: [h("span", { "data-i18n": "rally-to-the-flag.source.article" }, "The "), hbib("nam-105th-eagle", "National Army Museum"),
        " holds the eagle of the French 105th Regiment, captured at Waterloo."],
      beats: [
        { cam: { p: [0, 2.3, 12], t: [0, 1.2, 0], f: 35 },
          drums: "form up", say: "A soldier loses sight of his friends. Where can he find them? He looks for the eagle above his regiment’s flag.",
          alt: "A brass eagle crowns a French tricolour above two ranks of blue coats. A cannon stands closer, on the left." },
        { when: "Fire!", say: "Smoke from your own cannon rolls across the line. Now where is the flag?",
          alt: "A cloud of powder smoke spreads from the muzzle and hides the flag from view." },
      ],
      labels: [{ at: [0, 0], text: "Rally here", cls: "fr", pos: [0, 2.95, 0] }],
      statics({ ground }) {
        terrain(ground, { heightAt: () => 0, soil: false });
        ground.cannon(-4, 0, 2, Math.PI / 2);
        for (let i = -6; i <= 6; i++) for (const z of [0, -1])
          ground.soldier(i * .68, 0, z, 0, { scale: 1.1, lod: 2 });
        ground.flag(-.32, 0, .2, 0).box(0, 2.58, 0, .24, .23, .14, C.brass)
          .box(.06, 2.74, 0, .16, .14, .15, C.gold);
        for (const side of [-1, 1]) ground.box(side * .22, 2.63, 0, .26, .12, .12, C.gold)
          .box(side * .36, 2.73, 0, .14, .17, .12, C.brass);
      },
      paint({ army }, k) {
        army.begin();
        const t = k(1);
        if (t > 0 && t < .2) army.shot(-2.5, 1, 2, Math.PI / 2, t * 5);
        if (t > 0) for (let i = 0; i < 90; i++) {
          const size = t * (.6 + hash(i, 1) * .8);
          army.at(-2.5 + t * hash(i, 2) * 4.7, 1 + t * (hash(i, 3) * 2.6 - .5), 1.5 + hash(i, 4))
            .box(0, 0, 0, size, size, size, i % 3 ? C.smoke : C.white);
        }
        army.end();
      },
    });
  },
});
