window.CracktroDeck.slide({
  id: "exact-mask",
  scope: true,
  build({ frame, s, label, wire, ring, figure, ink, phase, rule, probes }) {
    const data = {
      id: "exact-mask",
      chapter: "Trace",
      title: "Four stay live. Two complete the list.",
      lead: "SYNTHETIC · Try each token at '[12'. Which 1s still need a suffix? Double rings mark an empty witness ε.",
      rows: [
        ["1 · '3'", "'[123' + ']'", "→ '[123]'"],
        ["1 · ',4'", "'[12,4' + ']'", "→ '[12,4]'"],
        ["1 · ']'", "'[12]' + ε", "→ '[12]'"],
        ["1 · '3,4]'", "'[123,4]' + ε", "→ '[123,4]'"],
        ["0 · ',]'  0 · ']0'", "both quotients empty", "no witness"]
      ],
      take: "EOS is separate. It is blocked at '[12' but allowed immediately after ']' or '3,4]'.",
      notes: [
        "The strip projects the mask onto six illustrative tokens, all tested from the same prefix.",
        "The first two tokens leave an open slot. A closing bracket is a witness for each, so both bits are one.",
        "The double rings mark the two complete lists. They need no further byte, so EOS can follow immediately.",
        "The last two tokens have no suffix witness. Neither a missing digit nor a byte beyond the close can be repaired by appending more bytes."
      ],
      source: "README.md"
    };

    const probe = i => {
      const x = 155 + i * 270;
      const color = i < 4 ? "cool" : "warm";
      const suffix = i < 2
        ? s("g", {}, wire(`M${x-56} 116v87h112v-87`, 0), label(x, 174, "']'", 38, "cool"))
        : i < 4
          ? s("g", {}, ring(x, 151, 55), ring(x, 151, 46), label(x, 168, "ε", 50, "cool"))
          : wire(`M${x-40} 111l80 80m0 -80l-80 80`, 0);
      return ink(color, label(x, 54, `'${probes[i]}'`, 43), suffix,
        s("rect", { x: x-135, y: 244, width: 270, height: 99, fill: "currentColor",
          "fill-opacity": i < 2 ? .08 : i < 4 ? .19 : .055 }),
        wire(`M${x-134} 244h268`, 180), label(x, 317, i < 4 ? "1" : "0", 68, color));
    };
    const visual = figure(data, [0, 1, 2, 3].map(i => phase(i, probe(i))), phase(4, probe(4), probe(5)),
      Array.from({ length: 7 }, (_, i) => rule(20 + 270*i, 245, 20 + 270*i, 343)),
      label(290, 400, "need a closing ']'", 30),
      label(830, 400, "complete now", 30, "cool"),
      label(1370, 400, "no suffix works", 30, "warm"));
    return frame(data, visual, 15, 40);
  },
});
