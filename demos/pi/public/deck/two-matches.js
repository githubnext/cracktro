// Illustrative lookup on two literal lines, not Pi's normalization or write pipeline.
// Source: earendil-works/pi@d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb:packages/coding-agent/src/core/tools/edit-diff.ts
window.CracktroDeck.slide({
  id: "two-matches",
  scope: true,
  css: `
    .context { display: flex; justify-content: space-between; align-items: baseline; }
    .context a { color: var(--pi-secondary); font: 500 28px/1.2 var(--mono); text-underline-offset: .2em; }
    .lookup { display: grid; grid-template-columns: 610px 680px; justify-content: space-between; margin: 12px 0; }
    .field { text-transform: none; letter-spacing: normal; font-size: 32px; }
    .column { display: grid; grid-template-rows: 40px auto auto; gap: 24px; }
    .probe, .line { display: flex; align-items: center; height: 124px; padding: 0 32px; }
    .probe {
      gap: 24px; cursor: pointer; border: 3px solid var(--pi-rule); border-radius: 12px;
      background: var(--surface); color: var(--pi-ink);
    }
    .probe::before { content: ""; width: 26px; height: 26px; border: 3px solid; border-radius: 50%; }
    .probe[aria-pressed="true"] { background: var(--pi-ink); color: var(--surface); border-color: var(--pi-ink); }
    .probe[aria-pressed="true"]::before { background: currentColor; box-shadow: inset 0 0 0 5px var(--pi-ink); }
    .probe:focus-visible { outline: 5px solid var(--pi-ink); outline-offset: 7px; }
    .line { background: var(--surface); border-left: 8px solid var(--pi-rule); white-space: pre; font-size: 54px; }
    .line mark { color: inherit; background: none; border-bottom: 6px solid; }
    .cr-connect-line { animation: none !important; stroke-width: 7; stroke-dasharray: 1; }
    .verdict { border-top: 3px solid var(--pi-rule); padding-top: 36px; }
    .result { display: flex; gap: 56px; align-items: center; font: 700 52px/1.15 var(--display); }
    .alternative { transform: translateY(calc(20px * (1 - var(--reveal-1, 1)))); opacity: var(--reveal-1, 1); }
    .count { font-size: 90px; min-width: 480px; }
    .result .pi-note { margin-top: 10px; font: 400 36px/1.25 var(--sans); }
  `,
  build: ({ h, connect, stepper }) => {
    const lines = ['login: "Submit"', 'signup: "Submit"'].map(text => h("code", { class: "line pi-literal" }, text));
    const probes = ["Submit", 'login: "Submit"'].map(text =>
      h("button", { type: "button", class: "probe pi-literal" }, text));
    const lookup = h("div", { class: "lookup" },
      h("div", { class: "column", role: "group", "aria-label": "Test oldText" },
        h("span", { class: "pi-label" }, "Test the model’s ", h("span", { class: "field" }, "oldText")), ...probes),
      h("div", { class: "column" }, h("span", { class: "pi-label" }, "Original file · unchanged"), ...lines));
    const verdict = h("div", { class: "verdict", role: "status" });
    const el = h("section", { class: "slide pi-slide" },
      h("div", { class: "context" },
        h("span", { class: "pi-label" }, "Hypothetical edit"),
        h("a", {
          href: "https://github.com/earendil-works/pi/blob/d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb/packages/coding-agent/src/core/tools/edit-diff.ts#L359-L374",
          target: "_blank", rel: "noopener noreferrer",
        }, "Pi’s duplicate check · edit-diff.ts ↗")),
      h("h2", {}, "“Submit” alone matches both buttons"),
      h("p", {}, "You asked: “Change the ", h("strong", {}, "login"), " button from Submit to Sign in.”"),
      lookup, verdict);

    const choices = probes.map((probe, index) => {
      const oldText = probe.textContent;
      const matches = lines.map(line => {
        const text = line.textContent;
        const at = text.indexOf(oldText);
        return { line, text, at };
      });
      const hits = matches.filter(({ at }) => at >= 0);
      const links = connect(lookup, hits.map(({ line }) => [probe, line]), { shape: "curve" });
      const paths = links.el.querySelectorAll("path");
      for (const path of paths) path.setAttribute("pathLength", "1");
      const unique = hits.length === 1;
      const result = h("div", { class: `result ${unique ? "alternative" : "pi-rejection"}` },
        h("span", { class: "count" }, `${hits.length} ${unique ? "match" : "matches"}`),
        h("div", {}, unique ? "Only the login line matches." : "Pi rejects the edit.",
          h("p", { class: "pi-note" }, unique
            ? "This tests uniqueness only. No retry or write."
            : "The model left “login” out of the text to find.")));
      probe.addEventListener("click", () => {
        const direction = index - presenter.current();
        if (direction) window.CracktroDeck.deck().step(direction);
      });
      return { probe, paths, result, oldText, matches };
    });
    const presenter = stepper(1, {
      el,
      describe: ["Including login in oldText isolates one line. This checks uniqueness only; the file stays unchanged."],
      onStep(step) {
        choices.forEach(({ probe, paths }, i) => {
          probe.setAttribute("aria-pressed", String(i === step));
          for (const path of paths) path.setAttribute("stroke-dashoffset", i === step ? "0" : "1");
        });
        const { result, matches, oldText } = choices[step];
        verdict.replaceChildren(result);
        for (const { line, text, at } of matches) {
          if (at < 0) line.textContent = text;
          else line.replaceChildren(text.slice(0, at), h("mark", {}, oldText), text.slice(at + oldText.length));
        }
      },
    });
    return {
      group: "product", el, ...presenter,
      graph: {
        operators: { scope: { op: "StepRise", params: { count: 1 } } },
        tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
          reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 700, value: 1 }],
        } },
        stepMs: 700, stillMs: 0,
        render({ values }) {
          const progress = values["--reveal-1"];
          for (const path of choices[0].paths) path.setAttribute("stroke-dashoffset", String(Math.min(1, 2 * progress)));
          for (const path of choices[1].paths) path.setAttribute("stroke-dashoffset", String(Math.min(1, 2 - 2 * progress)));
        },
      },
      notes: "What: A hypothetical model request says Submit, losing the user's login qualifier. Pi rejects the duplicate before writing.\nWhy: This what-if lookup tests literal text on two schematic lines, not Pi's normalization, a recorded run or an automatic retry. Each oldText must be unique in the original file; edits in one call must not overlap.\nWhen: Compare the two choices, then rewind to what the model received before it asked for the edit.",
    };
  },
});
