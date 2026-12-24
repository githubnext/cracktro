window.CracktroDeck.slide({
  id: "verdict",
  scope: true,
  build({ frame, label, wire, figure, ink, edge, state, rule, point }) {
    const data = {
      id: "verdict",
      chapter: "Verdict",
      title: "A valid token can have a zero bit",
      lead: "After '[[x', both modes validate ID 261 for ']]'. Default forcing follows the byte encoder’s split instead.",
      rows: [
        ["Split", "ID 93 ']' then ID 93 ']'", "[[x]]"],
        ["Combined", "ID 261 ']]'", "[[x]]"],
        ["Default", "next ID: 93 only", "bit 261 = 0"],
        ["no_forcing", "next IDs: 93 and 261", "bit 261 = 1"]
      ],
      take: "Validation checks the bytes. The mask tells the sampler which IDs it can choose.",
      notes: [
        "Back at the opening list, ']' finished '[12' but ']0' failed on the extra zero. Here no byte fails.",
        "Follow either path from '[[x'. Two copies of ID 93 and one copy of ID 261 reach the same accepting state.",
        "Does validation guarantee a sampling choice? No. Default forcing offers only 93. With no_forcing, the sampler can start with 93 or 261."
      ],
      source: "parser/src/tokenparser.rs",
      evidence: {
        kind: "run",
        title: "LLMatcher 1.3.0 · byte vocabulary",
        file: "replay.py",
        first: 7,
        mark: [11, 12],
        lines: [
          "no_forcing depth 1 token ]] 0",
          "no_forcing depth 2 token ]] 1",
          "no_forcing depth 3 token ]] 1",
          "no_forcing depth 16 token ]] 1",
          "default after [[x [93]",
          "%llguidance {\"no_forcing\":true} after [[x [93, 261]"
        ],
        note: "Run the bundled replay.py with llguidance==1.3.0 to reproduce this projection; the source link describes the Python interface.",
        href: "https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/python/llguidance/_lib.pyi"
      }
    };

    const visual = figure(data,
      state(96, 133, 85, "[[x", false, "paper", 52),
      edge(183, 133, 407, 0), label(295, 102, "93  ]", 43, "cool"),
      state(500, 133, 87, "[[x]", false, "paper", 48),
      edge(589, 133, 799, 250), label(694, 102, "93  ]", 43, "cool"),
      state(910, 133, 105, "[[x]]", true, "cool", 46),
      wire("M96 218Q96 336 226 336H780Q910 336 910 244m-12 16 12-16 12 16", 450),
      label(500, 311, "261  ]]", 55, "cool"),
      rule(1060, 25, 1060, 398),
      label(1360, 57, "MASK BIT 261", 36),
      label(1218, 127, "default", 33, "warm"),
      label(1502, 127, "no_forcing", 33, "cool"),
      ink("warm", point(1218, 242, 95)), label(1218, 292, "0", 144, "white"),
      state(1502, 242, 95, "1", false, "cool", 144),
      label(1218, 396, "only 93", 34), label(1502, 396, "93 or 261", 34));
    return frame(data, visual, 40, 40);
  },
});
