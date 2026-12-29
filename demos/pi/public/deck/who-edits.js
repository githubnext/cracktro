window.CracktroDeck.slide({
  id: "who-edits",
  scope: true,
  css: `
    .slide.pi-slide { gap: 28px; padding: 80px 140px; }
    .slide p { max-width: none; }
    .launch { display: grid; gap: 14px; }
    .launch pre {
      margin: 0; padding: 22px 30px; background: var(--surface);
      font: 500 34px/1.45 var(--mono); font-variant-ligatures: none;
    }
    .launch .cr-reveal-lit { color: var(--pi-return); font-weight: 700; }
    .loop { display: grid; grid-template-columns: 1fr 300px 1fr; }
    .pi-record { padding: 30px 34px; gap: 16px; }
    .pi-record h3 { font-size: 44px; }
    .pi-record .pi-literal { font-size: 40px; }
    .exchange {
      display: grid; align-content: space-evenly; text-align: center;
      font: 600 34px/1.2 var(--mono);
    }
    .exchange b { display: block; font: 500 80px/.85 var(--sans); }
    .loop .cr-reveal-item { outline: none; transform: none; }
    .loop .cr-reveal-future { opacity: 0; transform: translateX(-64px); }
    .loop .back { color: var(--pi-return); }
    .loop .back.cr-reveal-future { transform: translateX(64px); }
    .stream {
      border-top: 2px solid var(--pi-rule); padding-top: 20px;
      font-size: 36px; line-height: 1.35;
    }
    .stream strong { color: var(--pi-return); }
    .stream code { font: 600 34px/1 var(--mono); }
    .stream .cr-reveal-item { display: block; transform: none; outline: none; }
    .stream .cr-reveal-future { opacity: 0; transform: translateY(24px); }
  `,
  build: ({ h, reveal }) => {
    const el = h("section", { class: "slide pi-slide" },
      h("h2", {}, "One Pi process can run many turns"),
      h("div", { class: "launch" },
        h("span", { class: "pi-label" }, "gh-aw · default CLI · no driver or terminal (TTY) · abridged"),
        h("pre", {},
          h("span", { "data-lit": 0 }, "cat …/user.txt | pi --print --mode json"),
          " --no-session --no-approve … \\\n  --append-system-prompt …/system.txt … ",
          h("span", { "data-lit": 3 }, "2>&1 | tee …/pi-streaming.jsonl")),
        h("p", { class: "pi-note" },
          h("strong", {}, "--no-session"), " keeps turns in memory. ",
          h("strong", {}, "--no-approve"), " skips trust-gated project resources, not tool checks.")),
      h("div", { class: "loop" },
        h("div", { class: "pi-record" },
          h("span", { class: "pi-label" }, "Model · requests a read"),
          h("h3", {}, "Why did the edit fail?"),
          h("div", { class: "back cr-motion", "data-step": 2 },
            h("span", { class: "pi-label" }, "Next turn · same process"),
            h("h3", {}, "“Submit” matches twice. Include the login key."))),
        h("div", { class: "exchange" },
          h("div", {}, "read", h("b", { "aria-hidden": "true" }, "→")),
          h("div", { class: "back cr-motion", "data-step": 2 }, "toolResult",
            h("b", { "aria-hidden": "true" }, "←"))),
        h("div", { class: "pi-record" },
          h("span", { class: "pi-label" }, "Pi · runs the allowed tool"),
          h("h3", {}, "Read labels.yml"),
          h("pre", { class: "pi-literal cr-motion", "data-step": 1 }, 'login:  "Submit"\nsignup: "Submit"'))),
      h("p", { class: "stream" },
        h("strong", {}, "Host: "), "Drain Pi’s stdout continuously. It carries JSON events, one per line.",
        h("span", { class: "cr-motion", "data-step": 3 },
          "gh-aw uses ", h("code", {}, "2>&1"), " so the log can also contain stderr diagnostics.")),
      h("p", { class: "pi-note" }, "Illustrative read, not a recorded run. No file changes."));
    return {
      group: "product",
      notes: "What: gh-aw pipes the task to Pi without a terminal, appends system instructions and consumes the event stream. The default ephemeral CLI command is abridged.\nWhy: The model asks for a read. Pi runs it and feeds the result to the next turn in memory. Both labels match; no edit occurs. This is illustrative, not a recording.\nWhen: After the workflow compiles, follow one invocation. Next, inspect the JSON events, distinguishing Pi’s stdout from gh-aw’s merged log.",
      el,
      ...reveal(el, 3, { describe: [
        "Pi runs the permitted read of labels.yml and finds two Submit values.",
        "Pi returns both labels in a toolResult for the next model turn without restarting.",
        "gh-aw merges stderr into the event stream before tee saves the log.",
      ] }),
    };
  },
});
