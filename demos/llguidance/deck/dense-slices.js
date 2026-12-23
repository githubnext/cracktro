window.CracktroDeck.slide({
  id: "dense-slices",
  scope: true,
  build({ frame, s, label, figure }) {
    const data = {
      id: "dense-slices",
      chapter: "Slices",
      title: "One slice adds four bits, not five",
      lead: "Y excludes double quotes, backslashes and ASCII controls. A proof covers all five short runs, but the prior mask already admits blue.",
      rows: [
        ["plain class Y", "exclude \" and \\ and ASCII controls", "e.g. letters"],
        ["slice 1", "Y{1,10}", "turtle"],
        ["slice 2", "Y{1,30}  minus prior IDs", "11–30 characters"],
        ["slice 3", "Y+  minus prior IDs", "31+ characters"],
        ["remainder", "all unclaimed IDs", "quotes, escapes, …"],
        ["slice mask", "a, turtle, blue, cat, bird", "1101011"],
        ["prior mask", "quote, blue", "0011000"],
        ["bitwise OR", "blue overlaps; quote stays set", "1111011"]
      ],
      take: "One bitwise OR adds IDs 0, 1, 5 and 6. The quote stays set, and blue stays set once. Without a proof, walk the slice’s trie.",
      notes: [
        "For this example Y excludes the double quote, backslash, ASCII control codes through 0x1F, and DEL.",
        "In this simplified documentation example the first matching regex claims each token, so the groups are disjoint. The pinned Rust code instead builds a hierarchy with overlapping masks.",
        "The ordered cutoffs let a short slice qualify for a bounded string even when the longer slices cannot."
      ],
      source: "docs/optimizations.md"
    };

    const leaves = ["a", "turtle", '"', "blue", "\\n", "cat", "bird"];
    const bits = leaves.map((word, id) => ({
      word, id, x: 425 + 185 * id, member: /^[^"\\\x00-\x1f\x7f]{1,10}$/.test(word),
      prior: id === 2 || id === 3,
    }));
    const visual = figure(data,
      s("style", {}, `
        @keyframes ll-punch {
          0%, 18% { transform: translateY(-62px); }
          62%, 72% { transform: translateY(0); }
          100% { transform: translateY(-52px); }
        }
        @keyframes ll-punched { 0%, 55% { opacity: 0; } 62%, 100% { opacity: 1; } }
        @media screen and (prefers-reduced-motion: no-preference) {
          html:not(.motion-off) .ll.active:not(.cr-still,.still) .ll-punch {
            animation: ll-punch 1.85s ease-in-out both;
          }
          html:not(.motion-off) .ll.active:not(.cr-still,.still) .ll-punched {
            animation: ll-punched 1.85s both;
          }
        }`),
      label(12, 34, "prior mask", 34, "warm", "start"),
      label(12, 80, "Docs: first match", 29, "soft", "start"),
      label(12, 156, "Y{1,10}", 44, "cool", "start"),
      label(12, 266, "OR result", 40, "paper", "start"),
      label(12, 355, "token", 31, "soft", "start"),
      label(12, 401, "ID", 31, "soft", "start"),
      s("rect", { x: 320, y: 193, width: 1320, height: 118, rx: 12, fill: "var(--paper)", "fill-opacity": .08 }),
      bits.map(({ x, word, id, prior, member }) => [
        label(x, 34, prior ? "1" : "0", 34, prior ? "warm" : "soft"),
        label(x, 355, word, 35, prior ? "warm" : "paper"),
        label(x, 401, String(id), 31, "soft"),
        prior ? s("circle", { cx: x, cy: 252, r: 50, fill: "white", stroke: "var(--warm)", "stroke-width": 7 }) : [],
        !member ? label(x, 268, prior ? "1" : "0", 48, prior ? "warm" : "soft") : [],
      ]),
      s("g", { class: "ll-punch", transform: "translate(0 -52)" },
        s("rect", { x: 352, y: 154, width: 1256, height: 24, rx: 7, fill: "var(--cool)" }),
        bits.filter(bit => bit.member).map(({ x }) =>
          s("path", { d: `M${x-32} 174v44l32 34 32-34v-44Z`, fill: "var(--cool)" }))),
      bits.filter(bit => bit.member).map(({ x, prior }) =>
        s("g", { class: "ll-punched" },
          s("circle", { cx: x, cy: 252, r: 39, fill: "var(--cool)" }),
          label(x, 268, "1", 48, "white"),
          !prior ? label(x, 80, "+1", 34, "cool") : [])),
      label(795, 80, "prior", 30, "warm"),
      label(980, 80, "1 OR 1", 30, "warm"));
    return frame(data, visual, 28, 40);
  },
});
