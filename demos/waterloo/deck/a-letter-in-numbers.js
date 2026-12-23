window.CracktroDeck.slide({
  id: "a-letter-in-numbers",
  scope: true,
  css: `
    .wl-a-letter-in-numbers .wl-tag.sheet {
      background: transparent; color: #182346; border: 0; box-shadow: none;
      font: 700 38px/1.45 var(--mono); white-space: pre; text-align: center;
    }
  `,
  build({ hbib, C, diorama }) {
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
        { text: "Cipher letter", cls: "fr", pos: [-2.5, .2, -1.8] },
        { text: "184  72  903\n 61  38  415\n726  94  108\n\n        Nap", cls: "sheet", pos: [-2.5, .2, 1.2] },
        { text: "Transcript for Maret", at: [1], pos: [2.5, .2, -1.8] },
        { text: "Moscow\n\nPlan to destroy\nthe Kremlin", cls: "sheet", at: [1], pos: [2.5, .2, 1] },
      ],
      layers: ["ground"],
      statics({ ground }) {
        for (let i = -5; i <= 5; i++)
          ground.at(i * 1.8, -.2, 0).box(0, 0, 0, 1.78, .4, 12, C.wood);
        for (const x of [-2.5, 2.5])
          ground.at(x, .05, 0).box(0, 0, 0, 4.2, .1, 4.6, C.cream);
      },
      paint() {},
    });
  },
});
