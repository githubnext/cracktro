window.CracktroDeck.slide({
  id: "pop-count",
  scope: true,
  build({ frame, s, label, wire, figure, ink, phase, edge, line, slot }) {
    const data = {
      id: "pop-count",
      chapter: "Trie",
      title: "Pop only the bytes that actually landed",
      lead: "Back at [12, count only speculative bytes. The stored rewind k assumes the last push succeeded.",
      rows: [
        ["1  ·  3", "push 3  →  interior", "pop 0  →  2"],
        ["4  ·  3,4]", "push ]  →  leaf   k = 4", "pop 4  →  5"],
        ["6  ·  ,4", "push 4  →  leaf   k = 1", "pop 1  →  7"],
        ["7  ·  ,]", "fail ]  →  skip   k = 2", "pop 2 − 1  →  8"]
      ],
      take: "After ,4 keep the comma for its sibling. After ,] discard just the comma: ] never landed.",
      notes: [
        "A successful interior node descends without a rewind, even when that node also marks a token.",
        "On success at a leaf, k counts the bytes from the pushed leaf back to the parent of the next node in traversal order.",
        "A failed edge advances the array cursor by the subtree span and rewinds k minus one bytes, since the failing byte was never pushed.",
        "The implementation schedules that rewind for the start of the next iteration."
      ],
      source: "docs/toktrie.md"
    };

    const stack = (x, path) => s("g", {},
      line(`M${x - 67} 119V313H${x + 67}V119`, "soft", 3),
      [...path].map((b, j) => s("g", {}, slot(x - 60, 264 - j * 48, 120, 46),
        label(x, 298 - j * 48, b, 35))));
    const stage = (i, index, path, effect, next) => {
      const x = 196 + 416 * i;
      return phase(i, label(x, 40, `index ${index}`, 30, "soft"), stack(x, path),
        i < 3 ? edge(x + 89, 216, x + 317, 200 * i) :
          ink("warm", wire(`M${x - 57} 80Q${x} 268 ${x + 57} 80m-14 12l14 -12 5 18`, 600),
            label(x, 125, "]", 39, "warm"), label(x + 110, 82, "fail", 27, "warm"),
            wire(`M${x + 95} 302V159m-12 16l12 -16 12 16`, 950),
            label(x + 137, 244, "pop", 25, "warm")),
        label(x, 362, effect, 31, i === 3 ? "warm" : "cool"),
        label(x, 406, next, 27));
    };
    const visual = figure(data,
      stage(0, 1, "3", "pop 0 → 2", "descend"),
      stage(1, 4, "3,4]", "pop 4 → 5", "k = 4 · empty"),
      stage(2, 6, ",4", "pop 1 → 7", "k = 1 · keep ,"),
      stage(3, 7, ",", "pop 2 − 1 → 8", "k = 2 · empty"),
      label(399, 183, "push ,4]", 26, "soft"), label(815, 183, "push ,4", 26, "soft"),
      label(1231, 183, "try ]", 26, "soft"));
    return frame(data, visual, 26, 40);
  },
});
