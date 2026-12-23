window.CracktroDeck.slide({
  id: "measured-replay",
  scope: true,
  build({ frame, s, label, wire, ring, figure, ink, probes }) {
    const data = {
      id: "measured-replay",
      chapter: "Measured",
      title: "Both slice settings agree on all 261 bits",
      lead: "LLMatcher 1.3.0 · replay.py · Six probes per strip. At each prefix, both masks match an independent prefix test, with EOS checked separately.",
      rows: [
        ["Prefix", "3 / ,4 / ] / 3,4] / ,] / ]0", "Total set bits"],
        ["'[12'", "111100", "14"],
        ["'[12,'", "100100", "11"],
        ["'[12]'", "000000", "1 · EOS only"]
      ],
      take: "At '[12]', all six probes read zero. Which ID can the sampler still choose?",
      notes: [
        "Read columns three and six at '[12': the bracket survives and the bracket followed by zero does not.",
        "A comma leaves us needing a digit. A close leaves only ID 260, the end-of-sequence marker outside our six probes.",
        "The XOR compares all 256 byte IDs, four extra strings and EOS. Zero differences tell us neither whether a slice fired nor how much time it saved.",
        "So far viability predicts every ordinary bit. Keep the byte vocabulary and change the alphabet the grammar describes."
      ],
      source: "python/llguidance/_lib.pyi",
      evidence: {
        kind: "run",
        title: "LLMatcher 1.3.0 · byte vocabulary",
        file: "replay.py",
        first: 1,
        mark: [1, 4],
        lines: [
          "off b'[12' 111100 14 False",
          "off b'[12,' 100100 11 False",
          "off b'[12]' 000000 1 True",
          "default b'[12' 111100 14 False",
          "default b'[12,' 100100 11 False",
          "default b'[12]' 000000 1 True"
        ],
        note: "Run the bundled replay.py with llguidance==1.3.0 to reproduce this projection; the source link describes the Python interface.",
        href: "https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/python/llguidance/_lib.pyi"
      }
    };

    const ids = ["44, 48–57, 93, 256–257", "48–57, 257", "260 (EOS)"];
    const x = j => 373 + j * 92;
    const visual = figure(data,
      label(10, 50, "prefix", 26, "soft", "start"), label(234, 50, "slices", 26, "soft"),
      probes.map((t, j) => label(x(j), 48, t, 31)),
      wire("M328 53V64H878V53", 0),
      label(974, 50, "EOS", 27, "soft"), label(1130, 34, "XOR", 27),
      label(1130, 65, "of 261", 25, "soft"),
      label(1230, 50, "set bits · enabled IDs", 26, "soft", "start"),
      data.rows.slice(1).map(([input, bits, count], i) => {
        const y = 131 + i * 113;
        const eos = i === 2;
        return s("g", { tabindex: 0, "data-probe": input, role: "button",
          "aria-label": `${input}: both ${bits}, EOS ${Number(eos)}, zero differences in 261 bits, enabled IDs ${ids[i]}` },
          s("rect", { x: 6, y: y - 53, width: 1646, height: 106, fill: "transparent" }),
          label(12, y + 12, input, 33, "cool", "start"),
          ["default", "[]"].map((setting, k) => {
            const yy = y - 21 + k * 42;
            return s("g", {}, label(234, yy + 9, setting, 26, "soft"),
              [...bits].map((b, j) => s("g", {},
                s("rect", { x: x(j)-45, y: yy-20, width: 90, height: 40,
                  fill: b === "1" ? "var(--cool)" : "var(--soft)", "fill-opacity": b === "1" ? .25 : .065 }),
                label(x(j), yy + 11, b, 32, b === "1" ? "cool" : "soft"))));
          }),
          ink(eos ? "cool" : "soft", ring(974, y, 33), eos ? ring(974, y, 41) : null,
            label(974, y + 13, eos ? "1" : "0", 39, eos ? "cool" : "soft")),
          wire(`M1033 ${y-32}h18l19 32 -19 32h-18M1070 ${y}h24`, 170 * i),
          label(1130, y + 16, "0", 49, "cool"),
          label(1230, y - 8, `${count.split(" ")[0]} set`, 29, "paper", "start"),
          label(1230, y + 30, ids[i], 26, "soft", "start"));
      }));
    return frame(data, visual, 16, 40);
  },
});
