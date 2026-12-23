window.CracktroDeck.slide({
  id: "one-french-gun",
  scope: true,
  build({ hbib, C, diorama, terrain, hash }) {
    const east = Math.PI / 2;
    return diorama({
      id: "one-french-gun", group: "trap", kicker: "Weapons of 1815 / French artillery", title: "One shot a minute",
      foot: ["A ", hbib("wikipedia-canon-de-12", "French 12-pounder"), " had a crew of 15. Only part of the crew is shown."],
      beats: [
        { cam: { p: [2, 3.6, 10], t: [0, .9, 0], f: 34 }, when: "Loading",
          say: "Your cannon fires about once a minute. Where does that minute go? Some men bring ammunition while others load the gun.",
          alt: "French gunners in blue stand by a bronze cannon. A man carries a round from the ammunition chest on the left." },
        { when: "Ready",
          say: "The loaders step away. For a moment the whole crew waits for one voice.",
          alt: "The loaders have drawn back from the barrel. The gun commander stands to the left of the carriage." },
        { when: "Fire!",
          say: "At the command, the gun fires. The ball flies forward, but watch the wheels. The whole cannon rolls backwards.",
          alt: "Smoke billows to the right. The wheels have rolled left, away from their first tracks." },
        { when: "Recoil",
          say: "That backward kick is called recoil. Your men heave the gun back into place. Now the minute begins again.",
          alt: "The crew moves the cannon forward to its original tracks as the smoke thins." },
      ],
      labels: [
        { at: [0, 0], text: "Ammunition", pos: [-3.6, 1, 0] },
        { at: [1, 1], text: "Gun commander", cls: "fr", pos: [-3.3, 1.7, 1.2] },
        { at: [2, 2], text: "Recoil", pos: [-1.4, 1.6, 0] },
        { at: [3, 3], text: "Back in place", pos: [0, 1.7, 0] },
      ],
      statics({ ground }) {
        terrain(ground, { heightAt: () => 0, soil: false });
        ground.at(-3.6, 0, 0).box(0, .35, 0, 1.2, .7, .8, C.wood).box(0, .72, 0, 1.26, .1, .86, C.woodDark);
        ground.soldier(-3.3, 0, 1.2, east, { scale: 1.3, lod: 2, pose: "none" });
        for (const z of [-.69, .69]) ground.at(0, 0, z).box(-.7, .01, 0, 1.6, .04, .18, C.woodDark);
      },
      paint({ army }, k) {
        army.begin();
        const ready = k(1), fire = k(2), push = k(3);
        const recoil = 1.4 * (k(2, 0, .25) - push);
        army.cannon(0, 0, 0, east, { scale: 1.5, recoil, wheel: -recoil / .69 });
        const crew = { scale: 1.2, lod: 2, pose: "none" };
        const carry = k(0) - ready;
        army.soldier(-3.4 + 4.4 * carry, 0, -1.9, east, { ...crew, phase: carry * 3 });
        if (!ready) army.box(0, .62, .28, .28, .28, .28, C.black);
        for (const side of [-1, 1]) {
          army.soldier(1.56 - ready, 0, side * (.6 + ready), side > 0 ? Math.PI : 0, crew);
          army.soldier(-.85 - recoil, 0, side * 1.15, east, { ...crew, phase: push * 2 });
        }
        army.shot(1.56, 1.05, 0, east, fire * 2, 1.5);
        if (fire > 0 && push < 1) for (let i = 0; i < 34; i++) {
          const size = fire * (1 - push) * (.4 + hash(i, 1) * .7);
          army.at(1.6 + fire * hash(i, 2) * 3 + push, 1 + fire * hash(i, 3) * 1.5 + push, hash(i, 4) - .5)
            .box(0, 0, 0, size, size, size, i % 3 ? C.smoke : C.white);
        }
        army.end();
      },
    });
  },
});
