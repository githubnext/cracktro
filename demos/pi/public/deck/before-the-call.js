window.CracktroDeck.slide({
  id: "before-the-call",
  scope: true,
  css: `
    .slide.pi-slide { gap: 20px; padding: 78px 140px; }
    .slide .pi-note { max-width: none; }
    .proof { display: grid; grid-template-columns: 590px 1fr; align-items: center; }
    .proof pre {
      margin: 0; padding: 10px 32px; background: var(--surface);
      font: 500 34px/40px var(--mono); border-left: 8px solid transparent;
    }
    .proof .cr-reveal-lit { border-color: var(--pi-return); color: var(--pi-return); }
    .gloss { position: relative; margin-left: 72px; font-size: 36px; line-height: 1.2; }
    .gloss b.cr-reveal-item {
      position: absolute; left: -60px; color: var(--pi-return); outline: none;
      opacity: 0; transform: translateX(-36px);
    }
    .gloss b.cr-reveal-current { opacity: 1; transform: none; }
    .gloss strong { display: block; font-size: 40px; }
    .gloss span { display: block; color: var(--pi-secondary); }
    .gloss span.cr-reveal-item, .compile.cr-reveal-item {
      outline: none; transform: none;
    }
    .gloss span.cr-reveal-future, .compile.cr-reveal-future {
      opacity: 0; transform: translateX(-36px);
    }
    .compile {
      display: flex; justify-content: space-between; align-items: center;
      border-top: 2px solid var(--pi-rule); padding-top: 20px;
      font: 650 37px/1.2 var(--sans);
    }
    .compile code { font: 600 36px/1.2 var(--mono); }
    .compile b { color: var(--pi-return); }
    .disclosure { font-size: 28px; color: var(--pi-secondary); }
  `,
  build: ({ h, reveal }) => {
    const rows = [
      ["on:\n  issues:\n    types: [opened]", "A new issue asks why the edit failed.",
        "Give Pi read access to the issue and repository."],
      ["engine: pi\nmodel: copilot/auto", "Pi runs the loop.",
        "Copilot selects the model for inference."],
      ["tools:\n  edit: false\n  bash: false\n  cli-proxy: false", "Read the labels. Don’t retry the edit.",
        "Disable Pi’s native edit and write tools. With Bash off, the CLI proxy must be off too."],
      ["safe-outputs:\n  add-comment:\n    target: triggering\n    max: 1", "Propose one reply on this issue.",
        "A separate job can post at most one comment on the issue that triggered the run."],
    ];
    const el = h("section", { class: "slide pi-slide" },
      h("h2", {}, "gh-aw sets Pi’s limits before launch"),
      h("p", { class: "pi-note" }, h("strong", {}, "Markdown body: "),
        "Read both labels. Explain why “Submit” was ambiguous. Propose a reply, not a patch."),
      h("div", { class: "proof" }, rows.flatMap(([yaml, title, detail], step) => [
        h("pre", { "data-lit": step }, yaml),
        h("div", { class: "gloss" },
          h("b", { class: "cr-motion", "data-step": step, "aria-hidden": "true" }, "→"),
          h("strong", {}, title),
          h("span", { class: "cr-motion", "data-step": step }, detail)),
      ])),
      h("div", { class: "compile cr-motion", "data-step": 4 },
        h("code", {}, "issue.md"), h("b", {}, "→"), h("code", {}, "gh aw compile"),
        h("b", {}, "→"), h("code", {}, "issue.lock.yml"), h("b", {}, "→"), "Actions job on issue open"),
      h("p", { class: "disclosure" }, "Illustrative adaptation, not a recorded run. Provider setup and job permissions omitted."));
    return {
      group: "product",
      notes: "What: gh-aw sets Pi’s limits before launch. The Markdown body asks for an explanation of the failed edit, not another attempt.\nWhy: Pi runs the loop; copilot/auto selects inference. Read access plus tool restrictions let Pi investigate and request at most one comment on the triggering issue, not post it directly.\nWhen: After the Submit issue or local counterexample, compile the configured workflow and commit its source and lock before an issue opens. Next, inspect how the Actions job launches Pi.",
      el,
      ...reveal(el, 4, { describe: [
        "Distinguish the Pi engine from Copilot inference.",
        "Disable native edits, Bash and the CLI proxy.",
        "Limit the proposed comment to the triggering issue.",
        "Compile the Markdown into the Actions lock file before the issue opens.",
      ] }),
    };
  },
});
