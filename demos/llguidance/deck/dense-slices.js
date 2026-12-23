window.CracktroDeck.slide({
  id: "dense-slices",
  scope: true,
  build({ frame, s, label, wire, point, figure, ink, span }) {
    const data = {
      id: "dense-slices",
      chapter: "Slices",
      title: "One proof enables a whole slice",
      lead: "Y excludes double quotes, backslashes and ASCII controls. If every short run can continue, which IDs will the proof add?",
      rows: [
        ["plain class Y", "exclude \" and \\ and ASCII controls", "e.g. letters"],
        ["slice 1", "Y{1,10}", "turtle"],
        ["slice 2", "Y{1,30}  minus prior IDs", "11–30 characters"],
        ["slice 3", "Y+  minus prior IDs", "31+ characters"],
        ["remainder", "all unclaimed IDs", "quotes, escapes, …"]
      ],
      take: "OR sets IDs 0, 1, 5 and 6. It keeps the prior quote bit and counts blue just once. Without a proof, walk the slice’s trie.",
      notes: [
        "For this example Y excludes the double quote, backslash, ASCII control codes through 0x1F, and DEL.",
        "In this simplified documentation example the first matching regex claims each token, so the groups are disjoint. The pinned Rust code instead builds a hierarchy with overlapping masks.",
        "The ordered cutoffs let a short slice qualify for a bounded string even when the longer slices cannot."
      ],
      source: "docs/optimizations.md"
    };

    const leaves = ["a", "turtle", '"', "blue", "\\n", "cat", "bird"];
    const visual = figure(data,
      label(22, 49, "Docs example", 31, "paper", "start"),
      label(22, 90, "flat, first match", 27, "soft", "start"),
      point(1002, 12, 8),
      leaves.map((word, id) => {
        const x = 480 + 174*id;
        const member = Number(!/["\\]/.test(word)), prior = Number(id === 2 || id === 3);
        const color = member ? "cool" : "soft";
        return ink(color,
          wire(`M1002 12Q${x} 15 ${x} 59`, 0), point(x, 59, 7),
          label(x, 103, word, 33, color), label(x, 143, `ID ${id}`, 25, "soft"),
          member ? wire(`M${x} 153v35l-8-10m8 10 8-10`, 380) : [],
          [member, prior, member | prior].map((bit, row) => {
            const y = [225, 291, 376][row];
            const added = row === 2 && member && !prior;
            return [s("rect", { x:x-87, y:y-31, width:174, height:62, stroke:"var(--soft)",
              fill:"var(--cool)", "fill-opacity":added ? .19 : 0 }),
              label(x, y+13, String(bit), 39, bit && (row===0 || added) ? "cool" : "paper"),
              added ? span(x-39, x+39, y+24, 950) : []];
          }));
      }),
      label(22, 237, "slice Y{1,10}", 33, "cool", "start"),
      label(22, 303, "prior mask", 33, "paper", "start"),
      wire("M393 333H1611", 660), label(22, 389, "OR result", 33, "cool", "start"));
    return frame(data, visual, 28, 40);
  },
});
