window.CracktroDeck.slide({
  id: "whats-in-the-cask",
  scope: true,
  build({ C, diorama }) {
    return diorama({
      id: "whats-in-the-cask", group: "road", under: "campaign-rations", kicker: "Before battle / Campaign rations", title: "What’s in the cask?",
      foot: "Examples from different campaigns. A supply record cannot tell us who drank on the morning of 18 June.",
      beats: [
        { cam: { p: [0, 3.2, 10], t: [0, 1, 0], f: 32 },
          say: "Before battle, a soldier might get a drink with his rations. What was on hand depended on his unit and its supplies.",
          alt: "Three cups stand on a wooden table: wine for the French Guard, gin for British troops and a distilled spirit for the Prussian Third Corps." },
        { when: "Waterloo", say: "Thomas Morris of the British 73rd remembered collecting his company’s ration. A cannonball went straight through the cask.",
          alt: "The view closes in on the British cup. Behind it a hole appears in the side of the cask.",
          cam: { p: [0, 1.7, 5], t: [0, .95, 0], f: 34 } },
      ],
      labels: [
        { at: [0, 0], text: "French Guard · 1809 · Wine", cls: "fr", pos: [-3.25, 2.1, 0] },
        { at: [0, 0], text: "British troops · Gin", cls: "al", pos: [0, 2.1, 0] },
        { at: [0, 0], text: "Prussian III Corps · 1813 · Branntwein", cls: "pr", pos: [3.25, 2.1, 0] },
      ],
      statics({ ground }) {
        for (let i = -5; i <= 5; i++) ground.at(0, -.2, i).box(0, 0, 0, 18, .4, .98, i % 2 ? C.wood : C.woodDark);
        for (const x of [-3.25, 0, 3.25]) {
          for (let i = 0; i < 12; i++) {
            ground.at(x, 0, -.65, i * Math.PI / 6);
            const wood = i % 2 ? C.wood : C.bay;
            ground.box(0, .85, .48, .29, 1.7, .09, wood).box(0, .85, .55, .32, 1.12, .09, wood);
            for (const y of [.3, 1.4]) ground.box(0, y, .58, .34, .12, .09, C.dark);
          }
          ground.at(x, 0, -.65).box(0, 1.63, 0, .89, .1, .89, C.wood);
          ground.at(x - .5, 0, .72).box(0, .28, 0, .58, .56, .58, C.steel)
            .box(0, .57, 0, .49, .03, .49, x < 0 ? C.red : C.cream);
          for (const y of [.14, .42]) ground.box(.38, y, 0, .22, .07, .07, C.steel);
          ground.box(.46, .28, 0, .07, .28, .07, C.steel);
        }
      },
      paint({ army }, k) {
        army.begin();
        const size = k(1) * .32;
        if (size) army.at(.08, .98, -.05).box(0, 0, 0, size, size, .06, C.black);
        army.end();
      },
    });
  },
});
