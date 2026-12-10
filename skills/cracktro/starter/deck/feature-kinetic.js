// Kinetic code storytelling (engine/kinetic.js, kinetic.md): one gh-aw workflow, written in Markdown, types itself in,
// then compiles into its lock file while connectors tie each block to the job it becomes. The scene is pure data; the
// engine owns timing, line identity, layout moves, connectors and cleanup. kinetic.js loads when the deck reaches a
// neighbouring slide or this one, so decks that never show a scene never fetch it. Illustrative content. CSS in .ct-kn.
(() => {
  const SELF = /** @type {HTMLScriptElement | null} */ (typeof document !== "undefined" && document.currentScript) || null;
  const base = () => new URL("../", SELF?.src || location.href).href;
  let loading = /** @type {Promise<void> | null} */ (null);
  const load = () =>
    (loading ||= new Promise((ok, no) => {
      if (/** @type {any} */ (window).CracktroKinetic) return ok(undefined);
      const s = document.createElement("script");
      s.src = new URL("kinetic.js", base()).href;
      s.onload = () => ok(undefined);
      s.onerror = () => no(new Error("could not load kinetic.js"));
      document.head.appendChild(s);
    }).catch(e => ((loading = null), Promise.reject(e))));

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
  // One beat per caption in slides.md; STEPS keeps the step count right before kinetic.js loads.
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
  `,
    build: ({ h, head, em }) => {
      const wait = h("p", { class: "ct-kn-wait", role: "status" }, "Loading the scene…");
      const stage = h("div", { class: "ct-kn-stage" }, wait);
      const el = h(
        "section",
        { class: "slide ct features ct-kn" },
        head("Features · kinetic code", ["Code that ", em("moves with the story")], "Each press types, links or focuses the next idea; the engine animates the change between beats."),
        stage
      );
      /** @type {any} */
      let sc = null;
      /** @type {any} */
      let hooks = null;
      let active = false;
      let dir = 1;
      const mount = async () => {
        await load();
        if (!sc) {
          sc = /** @type {any} */ (window).CracktroKinetic.scene(scene());
          hooks = sc.slide();
          wait.hidden = true;
          sc.mount(stage);
        }
        return sc;
      };
      const start = async () => {
        try {
          await mount();
        } catch (e) {
          wait.textContent = `The scene is unavailable here (${/** @type {Error} */ (e).message}). Serve the deck over http to load it.`;
          return;
        }
        if (active) hooks.enter(dir);
      };
      globalThis.addEventListener?.("cracktro:slide", e => {
        const all = el.parentElement?.children;
        if (!sc && all && Math.abs([...all].indexOf(el) - /** @type {CustomEvent} */ (e).detail.index) === 1) mount().catch(() => {});
      });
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
        enter(/** @type {number | undefined} */ d) {
          active = true;
          dir = d ?? 1;
          start();
        },
        leave(/** @type {number} */ d) {
          active = false;
          hooks?.leave(d);
        },
        steps: () => (hooks ? hooks.steps() : [0, STEPS]),
        onNext: () => (hooks ? hooks.onNext() : false),
        onPrev: () => (hooks ? hooks.onPrev() : false),
        describe: (/** @type {number} */ step) => hooks?.describe(step),
        remaining: () => (hooks ? hooks.remaining() : 0),
        still: () => hooks?.still(),
      };
    },
  });
})();
