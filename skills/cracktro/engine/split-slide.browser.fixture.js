(() => {
  const { h, slide, load } = CracktroDeck;
  const steps = [
    { id: "actions", title: "GitHub Actions basics", summary: "Start a job when an event occurs, then run its steps on a runner.", checkpoint: "Identify the trigger, job, and runner." },
    { id: "agentic", title: "An agentic workflow", summary: "Give an agent a task and declare the changes it may request.", checkpoint: "Distinguish the trigger, task brief, and safe outputs." },
    { id: "run", title: "Watch a workflow run", summary: "Dispatch the workflow and follow its status in Actions.", checkpoint: "Check the job result and verify its output." },
  ];

  const template = step => h("section", { class: "slide course-template" },
    h("p", { class: "course-kicker" }, "Workshop tutorial"),
    h("h2", {}, step.title),
    h("p", {}, step.summary),
    h("section", { class: "course-checkpoint" }, h("h3", {}, "Checkpoint"), h("p", {}, step.checkpoint)));

  const visuals = {
    actions: () => h("img", { src: "./split-slide-actions.svg", alt: "An event starts a job. A runner carries out its steps." }),
    agentic: () => h("ol", { class: "course-flow", "aria-label": "Agentic workflow stages" },
      h("li", {}, "Trigger"), h("li", {}, "Task brief"), h("li", {}, "Safe outputs")),
    run: () => h("ol", { class: "course-flow", "aria-label": "Workflow run states" },
      h("li", {}, "Queued"), h("li", { "data-step": "1" }, "In progress"), h("li", { "data-step": "2" }, "Completed")),
  };

  load({
    content: async () => [...steps, { ...steps[0], id: "plain" }],
    parse: content => {
      for (const step of content) slide({
        id: step.id,
        build: ({ splitSlide, reveal }) => {
          const left = template(step);
          const visual = visuals[step.id]?.();
          const el = visual ? splitSlide(left, visual) : left;
          return {
            group: "course",
            notes: step.checkpoint,
            el,
            ...(step.id === "run" ? reveal(el, 2) : {}),
          };
        },
      });
    },
    css: `
      .course-template { display: flex; flex-direction: column; justify-content: center; gap: 24px;
        padding: 8%; font: 38px/1.35 var(--sans); }
      .course-template h2 { font-size: 84px; line-height: 1.05; }
      .course-template :is(p, h2, h3) { margin: 0; }
      .course-kicker { color: #58a6ff; font-size: 28px; text-transform: uppercase; }
      .course-checkpoint { border-inline-start: 4px solid #58a6ff; padding-inline-start: 24px; }
      .cr-split-visual { padding: 8%; }
      .course-flow { display: grid; width: 100%; gap: 24px; padding: 0; list-style: none; font: 42px/1.3 var(--mono); }
      .course-flow li { border: 2px solid #58a6ff; border-radius: 16px; padding: 24px; background: #161b22; color: #f0f6fc; }
    `,
    scheme: "dark",
  });
})();
