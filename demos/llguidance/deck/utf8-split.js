window.CracktroDeck.slide({
  id: "utf8-split",
  scope: true,
  build({ frame, s, label, wire, point, figure, phase, rule }) {
    const data = {
      id: "utf8-split",
      chapter: "UTF-8",
      title: "CE and CF admit disjoint byte ranges",
      lead: "LLMatcher 1.3.0 · replay.py · no_forcing · toy byte IDs in hex. /[α-ω]/ matches one scalar.",
      rows: [
        ["Start", "{CE, CF}", "2 lead bytes"],
        ["After CE", "B1–BF only", "15 continuations"],
        ["After CF", "80–89 only", "10 continuations"],
        ["After CE B1", "EOS only", "α complete"]
      ],
      take: "Neither lead byte can end the match. Each selects a different range for the next byte.",
      notes: [
        "These are next-token masks from the same toy vocabulary, with byte IDs now displayed in hexadecimal.",
        "The range starts at α encoded as CE B1 and ends at ω encoded as CF 89.",
        "CE and CF each leave a nonempty residual, but neither residual contains the empty word.",
        "After CE B1 the residual contains only the empty word, so only EOS remains."
      ],
      source: "docs/syntax.md",
      evidence: {
        kind: "run",
        title: "LLMatcher 1.3.0 · byte vocabulary",
        file: "replay.py",
        first: 13,
        mark: [
          13,
          14,
          15
        ],
        lines: [
          "Greek prefix empty next bytes ['CE', 'CF']",
          "Greek prefix ce next bytes ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9', 'BA', 'BB', 'BC', 'BD', 'BE', 'BF']",
          "Greek prefix cf next bytes ['80', '81', '82', '83', '84', '85', '86', '87', '88', '89']"
        ],
        note: "Run the bundled replay.py with llguidance==1.3.0 to reproduce this projection; the source link describes the Python interface.",
        href: "https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/python/llguidance/_lib.pyi"
      }
    };

    const x = i => 442 + 18 * i;
    const range = (y, first, n, caption) => s("g", {},
      wire(`M371 ${y}H${x(first)-10}`, first ? 280 : 430),
      Array.from({ length: n }, (_, k) => s("rect", { x: x(first + k) - 8, y: y - 20,
        width: 16, height: 40, fill: "var(--cool)" })),
      label(x(first + (n - 1) / 2), y + 62, caption, 27, "cool"));
    const visual = figure(data,
      phase(0, label(99, 207, "start", 35), point(184, 195, 8),
        wire("M184 195Q206 109 276 109M184 195Q206 281 276 281", 0)),
      phase(1, label(323, 122, "CE", 42), range(109, 49, 15, "B1–BF · 15")),
      phase(2, label(323, 294, "CF", 42), range(281, 0, 10, "80–89 · 10")),
      rule(x(0), 364, x(63), 364),
      [0, 9, 16, 32, 49, 63].map(i => s("g", {}, rule(x(i), 355, x(i), 374),
        label(x(i), 405, (128 + i).toString(16).toUpperCase(), 27, "soft"))),
      phase(3, wire(`M${x(49)} 86V37H1192l15 -10m-15 10l15 10`, 610),
        label(1160, 48, "CE B1 → α → EOS only", 31, "cool", "end")));
    return frame(data, visual, 17, 40);
  },
});
