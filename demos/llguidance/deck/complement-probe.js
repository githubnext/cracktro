window.CracktroDeck.slide({
  id: "complement-probe",
  scope: true,
  build({ frame, s, label, wire, ring, figure, ink, rule }) {
    const data = {
      id: "complement-probe",
      chapter: "Measured",
      title: "Of these three starts, only CE passes both tests",
      lead: "LLMatcher 1.3.0 · replay.py · no_forcing · default slices. Which first byte (hex) can meet both conditions?",
      rows: [
        ["~A", "111", "all three viable"],
        ["U & ~A", "001", "only CE viable here"],
        ["61 · 'a'", "every valid suffix keeps 'a'", "blocked by U & ~A"],
        ["80", "cannot start valid UTF-8", "blocked by U & ~A"],
        ["CE", "append B1 to form α", "viable, not complete"]
      ],
      take: "CE alone is incomplete. Appending B1 proves that a valid suffix exists, so the guarded mask keeps CE.",
      notes: [
        "Each bit probes a separate first token at the empty prefix, not three successive transitions.",
        "For ~A, 61 needs a malformed extension to finish, whereas 80 already lies outside A.",
        "With the UTF-8 guard, neither first byte has a legal completion.",
        "CE survives both probes, but only the unguarded complement accepts CE alone."
      ],
      source: "docs/syntax.md",
      evidence: {
        kind: "run",
        title: "LLMatcher 1.3.0 · byte vocabulary",
        file: "replay.py",
        first: 13,
        mark: [16, 17],
        lines: [
          "Greek prefix empty next bytes ['CE', 'CF']",
          "Greek prefix ce next bytes ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9', 'BA', 'BB', 'BC', 'BD', 'BE', 'BF']",
          "Greek prefix cf next bytes ['80', '81', '82', '83', '84', '85', '86', '87', '88', '89']",
          "~ /(?s:.*)a(?s:.*)/ 61 / 80 / CE: 111",
          "/(?s:.*)/ & ~ /(?s:.*)a(?s:.*)/ 61 / 80 / CE: 001"
        ],
        note: "Run the bundled replay.py with llguidance==1.3.0 to reproduce this projection; the source link describes the Python interface.",
        href: "https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/python/llguidance/_lib.pyi"
      }
    };

    const visual = figure(data,
      label(145, 44, "~A · 111", 35, "cool"),
      label(587, 44, "valid UTF-8?", 32), label(1060, 44, "free of 'a'?", 32),
      label(1465, 44, "U & ~A · 001", 35, "cool"),
      [587, 1060].map(x => s("g", {}, [72, 182, 292].map(y => rule(x, y, x, y+40)), rule(x, 402, x, 420))),
      label(132, 160, "61", 48), wire("M206 144H565", 0), ring(587, 144, 21),
      wire("M610 144H1059", 220), label(824, 121, "'a'", 31),
      ink("warm", wire("M1060 112V176M1072 112V176", 480)),
      label(1110, 155, "every valid suffix keeps 'a'", 29, "warm", "start"),
      label(132, 270, "80", 48), wire("M206 254H586", 80),
      ink("warm", wire("M587 222V286M599 222V286", 300)),
      label(637, 265, "a continuation cannot start a scalar", 29, "warm", "start"),
      label(132, 380, "CE", 48), wire("M206 364H565", 160), label(370, 342, "+ B1", 34, "cool"),
      ring(587, 364, 21), wire("M610 364H1038", 390), label(824, 342, "CE B1", 31),
      ring(1060, 364, 21), wire("M1082 364H1360l-17 -12m17 12l-17 12", 610),
      label(1450, 385, "α", 76, "cool"));
    return frame(data, visual, 19, 40);
  },
});
