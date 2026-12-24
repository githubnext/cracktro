window.CracktroDeck.slide({
  id: "flat-walk",
  scope: true,
  build({ frame, s, label, wire, figure, ink, line, slot }) {
    const data = {
      id: "flat-walk",
      chapter: "Trie",
      title: "Rejecting a comma skips three slots",
      lead: "Lay out the trie in depth-first order. Change the committed prefix from '[12' to '[': a number must come first.",
      rows: [
        ["index", "path from root", "span at first index"],
        ["0", "ε", "10 nodes"],
        ["1 → 4", "3   3,   3,4   3,4]", "4 nodes"],
        ["5 → 7", ",   ,4   ,]", "3 nodes"],
        ["8 → 9", "]   ]0", "2 nodes"]
      ],
      take: "The span includes the rejected node. Jump from 5 to 8 without testing either child.",
      notes: [
        "The displayed paths identify nodes; each node stores its incoming byte rather than a copy of that whole path.",
        "For example, just after the opening bracket a number must begin, so the entire comma subtree can be skipped.",
        "After [12 all three first bytes survive, so the walk must actually inspect their children."
      ],
      source: "docs/toktrie.md"
    };

    const bytes = ["ε", "3", ",", "4", "]", ",", "4", "]", "]", "0"];
    const pos = i => 92 + 164 * i;
    const branch = (i, j, y) => wire(`M${pos(i)} 277V${y}H${pos(j)}V277`, 0);
    const visual = figure(data,
      label(12, 49, "prefix [", 36, "paper", "start"),
      label(12, 103, "reject comma at 5", 30, "warm", "start"),
      ink("warm", wire("M912 145C912 9 1404 9 1404 145m-14 -18l14 18 14 -18", 530)),
      label(1158, 110, "5 + 3 = 8", 36, "warm"),
      bytes.map((b, i) => {
        const color = i >= 5 && i < 8 ? "warm" : i === 8 ? "cool" : "soft";
        return s("g", {}, label(pos(i), 180, String(i), 29, color),
          slot(pos(i) - 82, 193, 164, 81, color, color === "soft" ? 0 : .1),
          label(pos(i), 251, b, 52, i === 5 ? "warm" : "paper"));
      }),
      line("M10 191H1650", "soft", 1),
      branch(1, 4, 310), ink("warm", branch(5, 7, 310)), branch(8, 9, 310),
      label(502, 355, "3 subtree · 4", 28, "cool"),
      label(1076, 355, "comma · 3", 28, "warm"), label(1486, 355, "] · 2", 28, "cool"),
      line("M92 295V395H1568V380"), label(830, 382, "root spans all 10", 25, "soft"));
    return frame(data, visual, 25, 40);
  },
});
