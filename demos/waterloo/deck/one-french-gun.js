window.CracktroDeck.slide({
  id: "one-french-gun",
  scope: true,
  build({ hbib, C, diorama, terrain, hash }) {
    const east = Math.PI / 2;
    function gunner(army, x, z, yaw, phase) {
      army.soldier(x, 0, z, yaw, { scale: 1.42, lod: 2, pose: "none", phase })
        .box(0, .91, .12, .27, .035, .17, C.black)
        .box(0, 1.045, 0, .25, .025, .25, C.red)
        .box(0, .39, 0, .38, .06, .27, C.white)
        .box(0, .39, .145, .085, .055, .025, C.brass)
        .box(0, .76, 0, .36, .045, .24, C.red);
      for (const side of [-1, 1]) {
        army.box(side * .22, .71, 0, .12, .07, .17, C.red)
          .box(side * .22, .36, 0, .09, .1, .1, C.skin)
          .box(side * .09, .07, side * -.12 * Math.sin(phase * 7) + .02, .14, .14, .2, C.dark);
      }
    }
    return diorama({
      id: "one-french-gun", group: "trap", kicker: "Weapons of 1815 / French artillery", title: "One shot a minute",
      pixel: 1,
      foot: ["A ", hbib("wikipedia-canon-de-12", "French 12-pounder"), " had a crew of 15. Two are shown here."],
      beats: [
        { cam: { p: [2.5, 3.1, 9.3], t: [-.55, .7, 0], f: 30 }, when: "Loading",
          say: "Your cannon fires about once a minute. Where does that minute go? Some men bring ammunition while others load the gun.",
          alt: "Two French gunners flank a bronze cannon. One carries a round from the ammunition chest on the left." },
        { when: "Ready",
          say: "The loader steps away. For a moment the whole crew waits for one voice.",
          alt: "The loader has stepped back on the far side of the barrel. The gun commander stands to the left of the carriage." },
        { when: "Fire!",
          say: "At the command, the gun fires. The ball flies forward, but watch the wheels. The whole cannon rolls backwards.",
          alt: "Smoke billows to the right. The wheels have rolled left, away from their first tracks." },
        { when: "Recoil",
          say: "That backward kick is called recoil. Your men heave the gun back into place. Now the minute begins again.",
          alt: "The crew moves the cannon forward to its original tracks as the smoke thins." },
      ],
      labels: [
        { at: [0, 0], text: "Ammunition", pos: [-3.6, 1, 0] },
        { at: [1, 1], text: "Gun commander", cls: "fr", pos: [-1.7, 1.9, 1] },
        { at: [2, 2], text: "Recoil", pos: [-1.4, 1.6, 0] },
        { at: [3, 3], text: "Back in place", pos: [0, 1.7, 0] },
      ],
      statics({ ground }) {
        terrain(ground, { heightAt: () => 0, soil: false });
        ground.at(-3.6, 0, 0).box(0, .35, 0, 1.2, .7, .8, C.wood).box(0, .72, 0, 1.26, .1, .86, C.woodDark);
        for (const x of [-4, -3.2]) ground.at(x, 0, 0).box(0, .4, 0, .08, .8, .89, C.dark);
        ground.at(-3.6, .55, .45).box(0, 0, 0, .16, .22, .04, C.brass);
        for (const z of [-.69, .69]) ground.at(0, 0, z).box(-.7, .01, 0, 1.6, .04, .18, C.woodDark);
      },
      paint({ army }, k) {
        army.begin();
        const ready = k(1), fire = k(2), push = k(3);
        const recoil = 1.4 * (k(2, 0, .25) - push);
        army.cannon(0, 0, 0, east, { scale: 1.5, recoil, wheel: -recoil / .69, detailed: true });
        gunner(army, -1.7 - recoil, 1, east * .75, recoil);
        const carry = k(0);
        gunner(army, -3.4 + 5.25 * carry - 3.35 * ready, -1.4 + .75 * carry - .85 * ready,
          east * (1 - carry), carry * 3 + ready);
        if (!ready) army.box(0, .62, .28, .28, .28, .28, C.black);
        army.shot(1.56, 1.05, 0, east, fire * 2, 1.5);
        if (fire > 0 && push < 1) for (let i = 0; i < 34; i++) {
          const size = fire * (1 - push) * (.25 + hash(i, 1) * .6);
          army.at(1.6 + fire * hash(i, 2) * 2.1 + push, 1 + fire * hash(i, 3) * 1.25 + push, hash(i, 4) - .5)
            .box(0, 0, 0, size, size, size, i % 3 ? C.smoke : C.white);
        }
        army.end();
      },
    });
  },
});
