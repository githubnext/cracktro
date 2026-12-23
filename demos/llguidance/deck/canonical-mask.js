window.CracktroDeck.slide({
  id: "canonical-mask",
  scope: true,
  build({ frame, s, label, wire, figure, edge, line }) {
    const data = {
      id: "canonical-mask",
      chapter: "Measured",
      title: "Default forcing omits valid ID 261",
      lead: "LLMatcher 1.3.0 · At '[[x', both modes validate ID 261 for ']]'. The toy encoder spells those same bytes as two copies of ID 93.",
      rows: [
        ["Validation", "validate_tokens([261])", "1 token valid"],
        ["Forced path", "compute_ff_tokens()", "[93,93]"],
        ["Default", "compute_bitmask()", "only 93"],
        ["no_forcing", "compute_bitmask()", "93 and 261"]
      ],
      take: "Default forcing offers only 93. With no_forcing, the sampler can start with 93 or 261.",
      notes: [
        "We added one ID to the list replay’s 261-entry vocabulary. This time a zero bit has no dead byte to explain it.",
        "The two outstanding calls fix both closes. Fast-forward uses the encoder’s split, so the default mask can return a singleton before any trie walk.",
        "Turning off forcing restores the combined token without changing the grammar. When we do need the walk, how many times must we test a shared first byte?"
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
      label(235, 43, "compute_bitmask()", 31), label(235, 91, "first IDs", 27, "soft"),
      label(693, 75, "]", 65), label(981, 75, "]", 65),
      [549, 837, 1125].map(x => line(`M${x} 89V113`)),
      label(235, 156, "default: 93", 34, "cool"),
      label(235, 206, "no_forcing: 93", 30, "cool"),
      edge(424, 168, 538, 0),
      [549, 841].map((x, i) => s("g", {},
        wire(`M${x} 139v77h284v-77`, 180 + 330 * i), label(x + 142, 193, "93", 48, "cool"))),
      label(1390, 155, "compute_ff_tokens()", 30),
      label(1390, 205, "→ [93,93]", 34, "cool"),
      label(235, 307, "default: omitted", 30, "warm"),
      label(235, 357, "no_forcing: 261", 30, "cool"),
      edge(424, 333, 538, 390),
      wire("M549 302v77h576v-77", 600), label(837, 355, "261", 48, "cool"),
      label(1390, 316, "validate_tokens([261])", 30),
      label(1390, 366, "→ 1 valid token", 32, "cool"));
    return frame(data, visual, 23, 40);
  },
});
