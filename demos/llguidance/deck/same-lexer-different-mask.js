window.CracktroDeck.slide({
  id: "same-lexer-different-mask",
  scope: true,
  build({ frame, h, s, label, ring, ink, edge, line, slot }) {
    const data = {
      id: "same-lexer-different-mask",
      chapter: "Nesting",
      title: "The second close needs a second caller",
      lead: "After x, both lexer residuals are {ε}. Probe the token ']]' with forcing disabled (no_forcing).",
      rows: [
        ["Prefix", "First ']'", "Second ']'"],
        ["'[x'", "'[x]' → Q = {ε}", "'[x]]' → ∅"],
        ["'[[x'", "'[[x]' → Q = {']'}", "'[[x]]' → {ε}"],
        ["Token ']]'", "both pass byte one", "0 shallow · 1 deep"]
      ],
      take: "Even the next terminal agrees. Only the second byte reveals which caller is still waiting.",
      notes: [
        "The local derivative describes the finished x lexeme, not the residual language of the entire sentence.",
        "After scanning x, both charts initially expose the same closing-bracket terminal.",
        "The first close exhausts the shallow parse but returns the deeper parse to a caller that still expects one more close.",
        "Caching a grammar-only token decision by lexer state alone would conflate these two contexts; forcing is a separate sampling policy."
      ],
      source: "docs/optimizations.md"
    };

    function nestingLab(trace) {
      let depth, consumed;
      const status = h("output", { "aria-live": "polite" });
      const control = (text, action) => {
        const button = h("button", { type: "button" }, text);
        button.addEventListener("click", action);
        return button;
      };
      const report = message => {
        const prefix = depth <= 6 ? "[".repeat(depth) + "x" + "]".repeat(consumed)
          : `[^${depth} x ]^${consumed}`;
        status.textContent = `${prefix} · ${depth - consumed} remaining · ${message}`;
        push.disabled = consumed > 0 || depth >= 12;
      };
      const reset = () => { depth = 1; consumed = 0; report("test ]]"); };
      const push = control("Push [", () => { depth++; report("test ]]"); });
      const probe = commit => {
        const remaining = depth - consumed;
        if (remaining < 2) {
          report(`reject byte ${remaining + 1} · unchanged`);
          return;
        }
        if (commit) consumed += 2;
        report(commit ? (depth === consumed ? "complete" : "consumed ]]") : `allow → ${remaining - 2} left`);
      };
      reset();
      return {
        el: h("div", { class: "ll-lab" }, trace,
          h("div", { class: "ll-controls" }, push, control("Test ]]", () => probe(false)),
            control("Consume ]]", () => probe(true)), control("Reset", reset), status)),
        reset,
      };
    }

    const stack = (x, base, count) => s("g", {},
      line(`M${x - 93} ${base - 101}v101h186v-101`, "soft", 3),
      Array.from({ length: count }, (_, j) => s("g", {},
        slot(x - 85, base - 47 - 47 * j, 170, 42),
        label(x, base - 17 - 47 * j, "await ]", 27, "cool"))),
      count ? [] : label(x, base - 23, "empty", 28, "soft"));
    const probe = (base, n) => {
      const color = n === 1 ? "warm" : "cool";
      return s("g", {}, label(110, base - 29, "[".repeat(n) + "x", 48),
        stack(357, base, n), edge(475, base - 42, 752, 0),
        label(615, base - 66, "pop ]", 30, "cool"), stack(875, base, n - 1),
        edge(995, base - 42, 1265, 520, color),
        label(1130, base - 66, n === 1 ? "no caller" : "pop ]", 30, color),
        ink(color, ring(1340, base - 42, 42)), label(1340, base - 27, String(n - 1), 43, color),
        label(1523, base - 31, n === 1 ? "reject" : "accept", 32, color));
    };
    const trace = s("svg", { width: 1660, height: 340, viewBox: "0 0 1660 340", class: "ll-figure",
      role: "img", "aria-label": data.rows.map(row => row.join(" ")).join(". ") },
      label(357, 28, "callers", 27, "soft"), label(875, 28, "after first ]", 27, "soft"),
      label(1430, 28, "bit after second ]", 27, "soft"), probe(158, 1), probe(311, 2));
    const visual = nestingLab(trace);
    return frame(data, visual, 21, 40);
  },
});
