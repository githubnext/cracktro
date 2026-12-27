// Kinetic code storytelling (engine/kinetic.js, kinetic.md): one gh-aw workflow, written in Markdown, types itself in,
// then compiles into its lock file while connectors tie each block to the job it becomes. The scene is pure data; the
// engine owns timing, line identity, layout moves, connectors and cleanup. kinetic.js loads when the deck reaches a
// neighbouring slide or this one, so decks that never show a scene never fetch it. Illustrative content. CSS in .ct-kn.
(() => {
  const c = (/** @type {number} */ n, /** @type {string} */ t) => `\x1b[${n}m${t}\x1b[0m`;
  const k = (/** @type {string} */ t) => c(36, t);
  const MD = [
    c(90, "---"),
    `${k("on")}: issues`,
    `${k("permissions")}: read-all`,
    `${k("safe-outputs")}:`,
    `  ${k("add-comment")}:`,
    c(90, "---"),
    c(1, "# Triage"),
    "Read the issue and reply",
    "with a one-line summary.",
  ];
  const LOCK = [
    `${k("name")}: Triage`,
    `${k("on")}: { ${k("issues")}: {} }`,
    `${k("jobs")}:`,
    `  ${k("agent")}:`,
    `    ${k("permissions")}: read-all`,
    `    ${k("steps")}: [ prompt, engine ]`,
    `  ${k("safe_outputs")}:`,
    `    ${k("needs")}: agent`,
    `    ${k("permissions")}: { ${k("issues")}: write }`,
  ];
  // One beat per caption in slides/feature-kinetic.md; STEPS keeps the step count right before kinetic.js loads.
  const scene = () => {
    const K = /** @type {any} */ (window).CracktroKinetic;
    return {
      label: "triage.md compiles into triage.lock.yml",
      panels: {
        md: K.code({ title: "triage.md", src: MD, show: "none" }),
        lock: K.code({ title: "triage.lock.yml", src: LOCK, show: "none" }),
      },
      layout: "md",
      beats: [
        { md: { show: "all", type: true }, say: "One Markdown file: settings on top, the prompt below." },
        { layout: ["md", "lock"], lock: { show: "all", type: true }, transfer: [{ from: "md", to: "lock", text: "gh aw compile" }], say: "Compiling writes a plain Actions workflow beside it." },
        { md: { focus: "7-9" }, lock: { focus: "4-6" }, links: [{ from: "md:7-9", to: "lock:4-6", label: "prompt" }], say: "The prompt becomes a read-only agent job." },
        { md: { focus: "4-5" }, lock: { focus: "7-9", mark: "9" }, links: [{ from: "md:4-5", to: "lock:7-9", label: "write" }], note: { at: "lock:9", text: "Only this job can write", side: "below" }, say: "Safe outputs become a separate job, the only one allowed to write." },
      ],
    };
  };
  const STEPS = 3;

  window.CracktroDeck.slide({
    id: "feature-kinetic",
    css: `
    /* Kinetic code story (#feature-kinetic): the stage fills the row under the header; kinetic.js styles the panels. */
    .ct.ct-kn { grid-template-rows: auto 1fr; }
    .ct-kn-stage { position: relative; min-height: 0; }
    .ct-kn-wait { margin: auto; color: #9198a1; font: 400 26px var(--sans); text-align: center; }
    body.light .ct-kn-wait { color: #59636e; }
    .ct-kn-wait[hidden] { display: none; }
    .ct-kn .kicker code { display: inline-block; margin-left: 16px; text-transform: none; }
    .ct-kn-preview { position: absolute; left: 400px; top: 240px; width: 640px; height: 360px; opacity: 0; pointer-events: none; }
  `,
    build: ({ h, s, head, em }) => {
      const wait = h("p", { class: "ct-kn-wait", role: "status" }, "Loading the scene…");
      const stage = h("div", { class: "ct-kn-stage" }, wait);
      const preview = s("svg", { class: "ct-kn-preview", viewBox: "0 0 640 360", "aria-hidden": "true", "data-cr-preview": "visual" },
        s("rect", { x: 24, y: 58, width: 234, height: 244, rx: 16, fill: "var(--surface)", stroke: "var(--ac)", "stroke-width": 5 }),
        s("rect", { x: 382, y: 58, width: 234, height: 244, rx: 16, fill: "var(--surface)", stroke: "var(--ac)", "stroke-width": 5 }),
        s("text", { x: 44, y: 97, fill: "var(--ac)", "font-size": 21, "font-family": "monospace" }, "triage.md"),
        s("text", { x: 402, y: 97, fill: "var(--ac)", "font-size": 21, "font-family": "monospace" }, "triage.lock.yml"),
        s("path", { d: "M48 132h95 M48 158h150 M48 184h120 M48 210h160 M48 236h105 M406 132h150 M406 158h108 M406 184h163 M406 210h130 M406 236h155 M406 262h85", fill: "none", stroke: "var(--ac)", "stroke-width": 8, "stroke-linecap": "round", opacity: ".7" }),
        s("path", { d: "M279 180h75 m-20-20 20 20-20 20", fill: "none", stroke: "var(--ac)", "stroke-width": 8, "stroke-linecap": "round", "stroke-linejoin": "round" }));
      const el = h(
        "section",
        { class: "slide ct features ct-kn" },
        head([h("span", {}, "Features · kinetic code"), h("code", {}, "triage.md → triage.lock.yml")],
          ["Code that ", em("moves with the story")], "Each press types, links or focuses the next idea; the engine animates the change between beats."),
        stage, preview
      );
      return {
        id: "feature-kinetic",
        group: "features",
        notes:
          "What: A gh-aw workflow written in Markdown types itself in, then compiles into its lock file in a second panel; each press links one block of the Markdown to the job it becomes, ending on the safe-outputs job, the only one allowed to write. The workflow is illustrative.\nWhy: Code explanations land when the code moves with the story: one idea per press, the same lines keeping their identity as panels split, focus shifts and connectors draw.\nWhen: Press → for each beat and ← to rewind one; entering from the next slide lands on the last beat. With reduced motion (Q) every beat appears at once.",
        el,
        reading: {
          summary: "A Markdown workflow compiles into a lock file: the prompt becomes a read-only agent job and safe outputs become a separate job that alone may write.",
          blocks: [
            { type: "code", text: `triage.md\n${MD.join("\n")}` },
            { type: "code", text: `triage.lock.yml\n${LOCK.join("\n")}` },
          ],
        },
        ...window.CracktroDeck.lazyEngine("kinetic", {
          el, wait, steps: STEPS, prewarm: "mount",
          error: message => `The scene is unavailable here (${message}). Serve the deck over http to load it.`,
          mount() {
            const sc = /** @type {any} */ (window).CracktroKinetic.scene(scene());
            const hooks = sc.slide();
            sc.mount(stage);
            return hooks;
          },
        }),
      };
    },
  });
})();
