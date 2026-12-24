window.CracktroDeck.slide({
  id: "derivative-lab",
  scope: true,
  build({ frame, h, s, label, wire, ring }) {
    const data = {
      id: "derivative-lab",
      chapter: "Lexer",
      title: "Both tags accept if. Only ID accepts ifx.",
      lead: "IF = 'if', L = [a-z], ID = L+. Feed i, f, x, then !. Double rings accept ε; a cross means the residual is empty.",
      rows: [
        ["Start · ε", "Live {IF, ID}", "Accept ∅"],
        ["i", "Live {IF, ID}", "Accept {ID}"],
        ["if", "Live {IF, ID}", "Accept {IF, ID}"],
        ["ifx", "Live {ID}", "Accept {ID}"],
        ["ifx!", "Live ∅", "Accept ∅"]
      ],
      take: "Pure derivatives track one lexeme. The lexer’s boundary policy decides when to end it.",
      notes: [
        "The two indexed regexes start together. A surviving tag has a nonempty residual language; an accepting tag also admits the empty suffix.",
        "After i, IF still needs f, while ID already accepts. After if, the residuals are ε for IF and [a-z]* for ID.",
        "One more letter kills IF but preserves ID. An exclamation mark kills both, and no further byte can revive an empty derivative.",
        "This lab never starts a new lexeme. An operational lexer might end a lexeme before punctuation and process that byte in a new context instead."
      ],
      source: "docs/optimizations.md"
    };

    function derivativeLab(data) {
      const graph = s("svg", { class: "ll-figure", width: 1660, height: 342,
        viewBox: "0 0 1660 342", role: "img" });
      const output = h("output", { "aria-live": "polite" });
      const history = [];
      let prefix;
      function draw(steps) {
        graph.setAttribute("aria-label", steps.map(({ byte, state }) => `${byte}: ${data.rows[state][2]}`).join(". "));
        graph.replaceChildren(label(82, 144, "IF", 42), label(82, 291, "ID", 42),
          ...steps.map(({ byte, state }, i) => {
            const x = 305 + i * 302;
            function track(y, dead, accepts, text) {
              return s("g", { color: dead ? "var(--warm)" : "var(--cool)" },
                i && !dead ? wire(`M${x-238} ${y}h173l-13 -10m13 10 -13 10`) : [],
                dead ? wire(`M${x-20} ${y-20}l40 40m0 -40l-40 40`) : ring(x, y, 61),
                accepts ? ring(x, y, 53) : [],
                dead ? [] : label(x, y+10, text, 28));
            }
            return s("g", {}, label(x, 36, byte, 36, "soft"),
              track(130, state >= 3, state === 2, ["if", "f", "ε"][state]),
              track(277, state === 4, state > 0 && state < 4, state ? "L*" : "L+"));
          }));
      }
      function update(byte, state) {
        history.push({byte, state});
        if (history.length > 5) history.shift();
        draw(history);
        output.textContent = `${prefix || "ε"}  ·  ${data.rows[state][1]}  ·  ${data.rows[state][2]}`;
      }
      function reset() {
        prefix = "";
        history.length = 0;
        update("ε", 0);
      }
      function feed(byte) {
        prefix = prefix.length >= 16 ? "…" + prefix.slice(-14) + byte : prefix + byte;
        const state = history.at(-1).state;
        if (state === 4 || byte === "!") update(byte, 4);
        else if (state === 0 && byte === "i") update(byte, 1);
        else if (state === 1 && byte === "f") update(byte, 2);
        else update(byte, 3);
      }

      const buttons = ["i", "f", "x", "!", "Reset"].map(key => {
        const button = h("button", { type: "button" }, key);
        button.addEventListener("click", key === "Reset" ? reset : () => feed(key));
        return button;
      });
      reset();
      return {
        el: h("div", { class: "ll-lab ll-derivative" }, graph,
          h("div", { class: "ll-controls" }, "Feed", buttons, output),
          h("div", { class: "ll-static" }, "ε → i → if → ifx → ifx!  ·  Both tags accept at if; only ID accepts at ifx.")),
        still: () => draw(["ε", "i", "f", "x", "!"].map((byte, state) => ({ byte, state }))),
        reset,
      };
    }

    const visual = derivativeLab(data);
    return frame(data, visual, 5, 40);
  },
});
