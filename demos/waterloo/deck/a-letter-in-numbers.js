window.CracktroDeck.slide({
  id: "a-letter-in-numbers",
  scope: true,
  css: `
    .wl-a-letter-in-numbers .wl-tag.sheet {
      background: transparent; color: #182346; border: 0; box-shadow: none;
      padding: 0; font: 700 38px/1.15 var(--mono); white-space: pre; text-align: center;
    }
    .wl-a-letter-in-numbers .wl-tag.transcript {
      font: italic 600 42px/1.2 Georgia, serif; color: #482b19;
    }
    .wl-a-letter-in-numbers .transcript::first-line { font-weight: 800; }
  `,
  build({ hbib, C, diorama, shade }) {
    function seal(brush, x, z, size) {
      brush.at(x, .18, z, .12, size)
        .box(0, 0, 0, .65, .1, .42, C.red)
        .box(0, .01, 0, .42, .1, .65, C.red)
        .box(0, .02, 0, .56, .1, .56, C.red)
        .box(0, .08, 0, .4, .04, .4, shade(C.red, .6))
        .box(0, .12, 0, .14, .05, .14, C.brass);
    }
    return diorama({
      id: "a-letter-in-numbers", group: "trap", kicker: "Battlefield signals / French ciphers", title: "A letter in numbers",
      foot: ["Source: ", hbib("reuters-napoleon-cipher", "Reuters Archive, 2 December 2012"),
        ". Illustrative numbers and English summary, not a facsimile."],
      beats: [
        { when: "20 Oct 1812", cam: { p: [0, 12, 1], t: [0, 0, 0], f: 38 },
          say: "Three years before Waterloo, you write from the Russian campaign. A cipher hides the message in rows of numbers. You sign it “Nap”.",
          alt: "A sheet on a wooden desk shows groups of numbers above Napoleon’s short signature, Nap." },
        { when: "Vilnius", say: "Your foreign minister, Maret, gets a transcript. Now he can read your plan to destroy the Kremlin. A cipher hides the words, but the letter still has to arrive.",
          alt: "Beside the numbered letter lies a second sheet summarizing Napoleon’s plan for the Kremlin in Moscow." },
      ],
      labels: [
        { text: "Cipher letter", cls: "fr", pos: [-2.7, .2, -1.62] },
        { text: "184  72  903\n 61  38  415\n726  94  108\n\n        Nap", cls: "sheet", pos: [-2.7, .2, .35] },
        { text: "Transcript for Maret", cls: "pr", at: [1], pos: [2.7, .2, -1.62] },
        { text: "Moscow\n\nPlan to destroy\nthe Kremlin", cls: "sheet transcript", at: [1], pos: [2.7, .2, .28] },
      ],
      layers: ["ground", "fold"],
      capacity: { fold: 12 },
      statics({ ground }) {
        for (let i = -5; i <= 5; i++)
          ground.at(i * 1.8, -.2, 0).box(0, 0, 0, 1.78, .4, 12, C.wood);
        for (const x of [-2.7, 2.7]) {
          ground.at(x + .06, .025, -.74, x * .014).box(0, 0, 0, 4.2, .05, 3.16, C.woodDark);
          ground.at(x, .08, -.8)
            .box(0, 0, 0, 4.2, .06, 3.16, C.cream)
            .box(0, .04, 0, 3.96, .02, 2.92, C.thatch)
            .box(0, .06, 0, 3.91, .02, 2.87, C.cream);
        }
        seal(ground, -3.9, .14, .8);
        ground.at(0, .13, -.8).box(-.06, 0, 0, .82, .08, .12, C.brass);
        for (const side of [-1, 1])
          ground.at(.23, .14, -.8 + side * .19, side * .78).box(0, 0, 0, .62, .08, .13, C.brass);
      },
      paint({ fold }, k) {
        fold.begin();
        if (k.raw[1] <= 0) {
          for (const side of [-1, 1]) {
            fold.at(2.7 + side * .98, .17, -1.48, side * .61).box(0, 0, 0, 2.38, .02, .04, C.thatch);
            fold.at(2.7 + side * .98, .17, -.08, -side * .61).box(0, 0, 0, 2.38, .02, .04, C.thatch);
          }
          seal(fold, 2.7, -.8, 1.35);
        }
        fold.end();
      },
    });
  },
});
