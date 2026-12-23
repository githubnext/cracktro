window.CracktroDeck.slide({
  id: "feature-split-slide",
  scope: true,
  css: `
    .ct-split-lesson { grid-template-rows: auto auto; align-content: center; padding-inline-end: 60px; }
    .ct-split-flow { width: 100%; margin: 0; padding: 0 140px 0 24px; list-style: none;
      display: grid; gap: 20px; font: 400 28px/1.35 var(--sans); }
    .ct-split-flow li { display: grid; grid-template-columns: auto 1fr; gap: 4px 24px;
      border: 2px solid #536280; border-radius: 20px; padding: 22px 26px; background: #171d2d; color: #f0f6fc; }
    .ct-split-flow .cr-reveal-current { border-color: #5fed83; }
    .ct-split-flow b { grid-row: span 2; color: #5fed83; font: 600 28px/1.5 var(--mono); }
    .ct-split-flow strong { font-size: 32px; }
  `,
  build({ h, head, card, splitSlide, steps }) {
    const states = [
      ["Queued", "Waiting for a runner."],
      ["In progress", "The runner is executing the job."],
      ["Completed", "Open the job to check its result."],
    ];
    const heading = "Follow a workflow run";
    const instructions = "Start a run from Actions, then open its run page.";
    const checkpoint = "Find the job result and check whether it succeeded.";
    const lesson = h("section", { class: "slide ct features ct-split-lesson" },
      head("Features · split slide", heading, instructions),
      card("Checkpoint", "Verify the result", checkpoint));
    const flow = h("ol", { class: "ct-split-flow", "aria-label": "Workflow run states" },
      states.map(([label, detail], i) => h("li", { "data-step": i },
        h("b", { "aria-hidden": "true" }, `0${i + 1}`), h("strong", {}, label), h("span", {}, detail))));
    const el = splitSlide(lesson, flow);
    return {
      group: "features",
      el,
      notes: "What: The same lesson and checkpoint stay on the left while the run advances on the right.\nWhy: A visualization can augment a lesson without replacing its text.\nWhen: Advance twice to follow the job from queued to completed.",
      reading: { blocks: [
        { type: "text", text: instructions },
        { type: "table", caption: "Workflow run states", columns: ["State", "What it means"], rows: states },
        { type: "text", text: checkpoint },
      ] },
      ...steps(el, states.length - 1),
    };
  },
});
