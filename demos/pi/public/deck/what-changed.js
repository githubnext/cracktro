window.CracktroDeck.slide({
  id: "what-changed",
  scope: true,
  css: `
    .slide.pi-slide { gap: 28px; padding-top: 80px; }
    .slide p { max-width: none; }
    .proposal {
      display: flex; gap: 64px; align-items: center; padding: 40px;
      background: var(--surface); border-block: 3px solid var(--pi-ink);
    }
    .field { text-align: center; }
    .pi-label { display: block; margin-bottom: 18px; }
    .submit {
      display: block; padding: 20px 28px; border-radius: 16px;
      background: var(--pi-ink); color: var(--surface); font: 650 54px/1.15 var(--sans);
    }
    .reply { border-left: 8px solid var(--pi-return); padding-left: 40px; }
    .reply .pi-label { color: var(--pi-return); }
    .reply p { font: 650 46px/1.2 var(--sans); }
    .fork { width: 100%; fill: var(--pi-ink); }
    .condition { font: 650 40px var(--sans); }
    .field-name { font: 550 38px var(--mono); fill: var(--pi-secondary); }
    .receipt { font: 650 54px var(--mono); }
    .result { font: 700 48px var(--display); fill: var(--pi-return); }
    .trace { color: var(--pi-return); }
    .trace path { fill: none; stroke: currentColor; stroke-width: 10; }
    .trace .guide { stroke: var(--pi-rule); stroke-width: 3; stroke-dasharray: 10 10; }
    .trace circle { fill: currentColor; }
    .verdict { border-top: 2px solid var(--pi-rule); padding-top: 24px; text-align: center; font-weight: 650; }
  `,
  build: ({ h, s, svgLabel, stepper }) => {
    const field = name => h("div", { class: "field" },
      h("span", { class: "pi-label" }, name), h("span", { class: "submit" }, "Submit"));
    const label = svgLabel();
    const branch = (y, condition, evidence, effect) => {
      const d = `M400 190 C500 190 600 ${y} 700 ${y}`;
      const line = s("path", { d, pathLength: 1, "stroke-dasharray": 1, "stroke-dashoffset": 1 });
      const tip = s("circle", { cx: 400, cy: 190, r: 16, "data-cr-chart-mark": "" });
      const result = s("g", { opacity: 0 },
        label(1180, y - 12, effect, { class: "result" }),
        label(1180, y + 48, evidence, { class: "field-name" }));
      return {
        el: s("g", {},
          s("g", { class: "trace" }, s("path", { d, class: "guide" }), line, tip),
          label(750, y - 12, condition, { class: "condition" }),
          label(750, y + 48, "success: true", { class: "field-name" }),
          result),
        draw(t) {
          line.setAttribute("stroke-dashoffset", 1 - t);
          tip.setAttribute("transform", `translate(${300 * t} ${(y - 190) * t * t * (3 - 2 * t)})`);
          result.setAttribute("opacity", Math.max(0, 3 * t - 2));
          result.setAttribute("aria-hidden", String(t < 1));
        },
      };
    };
    const preview = branch(90, "If staged", "staged: true", "No comment");
    const write = branch(290, "If GitHub saves it", "commentId + url", "Posted reply");
    const prompts = [
      "Both results say “success”. Did the reporter get a reply?",
      "A preview can succeed without posting a single word.",
      "Look for the comment ID and link from the authorized writer.",
    ];
    const verdict = h("p", { class: "verdict", role: "status" });
    const el = h("section", { class: "slide pi-slide" },
      h("h2", {}, "Check what GitHub returned"),
      h("div", { class: "proposal" },
        field("Login"), field("Sign-up"),
        h("div", { class: "reply" },
          h("span", { class: "pi-label" }, "Example · Pi’s proposal · not posted"),
          h("p", {}, "“Both labels say Submit. Match the login field as well as its value.”"))),
      s("svg", { class: "fork", viewBox: "0 0 1640 380", "data-cr-chart": "comment-outcomes",
        role: "group", "aria-label": "Two alternative results from the gh-aw safe-output job" },
        label(0, 135, "gh-aw receipt", { class: "condition" }),
        label(0, 213, "output_id", { class: "receipt" }),
        label(0, 278, "Request recorded", { class: "field-name" }),
        preview.el, write.el,
        s("circle", { cx: 400, cy: 190, r: 16, fill: "var(--pi-return)" })),
      verdict);
    return {
      group: "finale", el,
      notes: "What: In the hypothetical issue, both labels still say Submit. Pi proposes a more precise match. No file changes and no reply is posted.\nWhy: An output_id is a receipt. The separate gh-aw writer can successfully preview without posting. Only a successful GitHub write returns the new issue comment’s ID and URL here.\nWhen: Ask which success the reporter can see. Compare alternatives, not steps of a run. In the Unified Agent Session, check safe_output.execution for status and staged, not just safe_output.request.",
      ...stepper(2, {
        el,
        describe: [
          "Trace the preview branch. The handler returns success: true and staged: true without creating a comment.",
          "Compare the other branch. If the authorized writer creates the comment, GitHub returns its ID and link. This example only proposes a reply.",
        ],
        onStep(step) { verdict.textContent = prompts[step]; },
      }),
      graph: {
        operators: { outcomes: { op: "StepRise", params: { count: 2 } } },
        tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
          reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 900, value: 1 }],
        } },
        stepMs: 900, stillMs: 0,
        render({ values }) {
          preview.draw(values["--reveal-1"]);
          write.draw(values["--reveal-2"]);
        },
      },
    };
  },
});
