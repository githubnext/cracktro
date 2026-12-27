// Title: install the skill, then turn a repository into a talk.
window.CracktroDeck.slide({
  id: "title",
  css: `
    .ct-title.home { gap: 22px; padding-bottom: 70px; }
    .ct-title.home .ct-title-slogan { font-size: 44px; text-wrap: balance; }
    .ct-title-repo { display: inline-flex; align-items: center; gap: 12px; color: #c9d1d9; font: 600 25px/1.2 var(--mono); text-underline-offset: .2em; }
    .ct-title-repo svg { width: 32px; height: 32px; fill: currentColor; flex: none; }
    .ct-title-source { display: flex; align-items: center; gap: 16px; }
    .ct-title-stars { font: 500 20px/1.2 var(--mono); }
    .ct-title-stars:empty { display: none; }
    .ct-title-path { display: grid; gap: 14px; margin: 6px 0 0; text-align: left; width: min(1420px, 100%); }
    .ct-title-path > div { display: grid; grid-template-columns: 220px 1fr; align-items: center; gap: 16px; min-height: 72px; }
    .ct-title-path > div:not(.ct-title-shown) { visibility: hidden; }
    .ct-title.home > .kicker { animation: none; }
    .ct-title-graph > .kicker { --ct-rise: var(--kicker, 0); }
    .ct-title-graph .ct-title-path > div:nth-child(1) { --ct-rise: var(--reveal-1, 0); }
    .ct-title-graph .ct-title-path > div:nth-child(2) { --ct-rise: var(--reveal-2, 0); }
    .ct-title-graph .ct-title-path > div:nth-child(3) { --ct-rise: var(--reveal-3, 0); }
    .ct-title-graph > .kicker, .ct-title-graph .ct-title-shown {
      opacity: var(--ct-rise);
      transform: translateY(calc(.3em * (1 - var(--ct-rise)))) scale(calc(.94 + .06 * var(--ct-rise)));
      filter: blur(calc(6px * (1 - var(--ct-rise))));
    }
    .ct-title-path dt { color: var(--ac); font: 650 25px/1.2 var(--mono); }
    .ct-title-path dd { margin: 0; }
    .ct-title-install { display: flex; align-items: center; gap: 20px; padding: 12px 16px 12px 24px; border: 1px solid #3d444d; border-radius: 14px; background: #151b23; }
    .ct-title.home .ct-title-install code { flex: 1; color: #f0f6fc; font-size: 24px; user-select: text; }
    .ct-title-copy { padding: 8px 14px; border: 1px solid #9198a1; border-radius: 8px; background: #21262d; color: #f0f6fc; font: 600 22px/1.2 var(--sans); }
    .ct-title-status { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    .ct-title.home :is(a, button):focus-visible { outline: 3px solid var(--ac); outline-offset: 4px; }
    .ct-title.home .ct-title-cue { font: 500 22px/1.3 var(--mono); }
  `,
  build: ({ h, s, letters, resetIndex, TITLE }) => {
    resetIndex();
    /**
     * Scaffold replaces the placeholder with the graph and track documents.
     * @typedef {{ label: string, description: string }} IntroStep
     * @typedef {{
     *   kicker: string, slogan: string, repo: string, href: string, snapshot: string,
     *   command: string, install: string, generate: IntroStep, present: IntroStep, cues: string[], notes: string,
     *   copy: { label: string, ariaLabel: string, selected: string, selectionStatus: string, copied: string, copiedStatus: string }
     * }} IntroContent
     */
    /** @returns {string | { graph: CracktroDeck.SlideGraph & { content: IntroContent }, tracks: CracktroDeck.SlideGraph["tracks"] }} */
    const introDocuments = () => ("%INTRO%");
    const intro = introDocuments();
    if (typeof intro === "string") throw new Error("Scaffold the tutorial to load its intro documents.");
    const content = intro.graph.content;
    const { command, cues, copy: feedback, generate, present } = content;
    const enabled = window.location?.protocol !== "file:" && !window.CracktroDeck.reducedMotion?.();
    const mona = s("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false", "data-cr-preview": "visual" }, window.CracktroDeck.aw.icons.github.map(d => s("path", { d })));
    const repo = h(
      "a",
      {
        class: "ct-title-repo",
        href: content.href,
        target: "_blank",
        rel: "noopener noreferrer",
        "aria-label": `${content.repo} on GitHub`,
      },
      mona,
      h("span", {}, content.repo)
    );
    const snapshot = h("span", { class: "ct-title-stars ct-title-stars-snapshot" }, content.snapshot);
    const stars = h("span", { class: "ct-title-stars ct-title-stars-live" });
    const code = h("code", {}, command);
    const status = h("span", { role: "status", class: "ct-title-status" });
    const copy = h("button", { type: "button", class: "ct-title-copy", "aria-label": feedback.ariaLabel }, feedback.label);
    const selectCommand = () => {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copy.textContent = feedback.selected;
      status.textContent = feedback.selectionStatus;
    };
    copy.addEventListener("click", () => {
      navigator.clipboard?.writeText(command).then(() => {
        copy.textContent = feedback.copied;
        status.textContent = feedback.copiedStatus;
      }, selectCommand) ?? selectCommand();
    });
    const beats = [
      h("div", {}, h("dt", {}, content.install), h("dd", { class: "ct-title-install" }, code, copy, status)),
      h("div", {}, h("dt", {}, generate.label), h("dd", {}, generate.description)),
      h("div", {}, h("dt", {}, present.label), h("dd", {}, present.description)),
    ];
    const cue = h("p", { class: "ct-title-cue" });
    let step = 0;
    const paint = next => {
      step = next;
      beats.forEach((beat, i) => beat.classList.toggle("ct-title-shown", i < step));
      cue.textContent = cues[step];
      if (step === 0) {
        copy.textContent = feedback.label;
        status.textContent = "";
      }
    };
    paint(0);
    return {
      id: "title",
      group: "intro",
      techno: .2,
      graph: {
        ...(enabled ? { ...intro.graph, tracks: intro.tracks } : {}),
        soundtrack: { ready: { instrument: "pluck", notes: [72, 79], gain: .05, cue: { step: 3 } } },
      },
      stepNav: true,
      enter: dir => paint(dir < 0 ? beats.length : 0),
      liveData: {
        query: "repo-stars",
        render(data, asOf) {
          if (!data || typeof data !== "object" || !("repo" in data) || typeof data.repo !== "string" || data.repo.toLowerCase() !== content.repo.toLowerCase()) return;
          if (!("count" in data) || typeof data.count !== "number" || !Number.isSafeInteger(data.count) || data.count < 0) throw new Error("Invalid star count");
          stars.textContent = `Live: ${window.CracktroMeasurements.format({ value: data.count })} stars · ${asOf.slice(0, 10)} UTC`;
        },
        reset() { stars.textContent = ""; },
      },
      onNext() { if (step === beats.length) return false; paint(step + 1); return true; },
      onPrev() { if (step === 0) return false; paint(step - 1); return true; },
      steps: () => [step, beats.length],
      still: () => paint(beats.length),
      notes: content.notes,
      el: h(
        "section",
        { class: `slide ct ct-title home${enabled ? " ct-title-graph" : ""}` },
        h("div", { class: "kicker" }, content.kicker),
        h("h1", { "data-cr-preview": "title" }, letters(TITLE, "l-grad")),
        h("p", { class: "ct-title-slogan" }, content.slogan),
        h("dl", { class: "ct-title-path" }, beats),
        cue,
        h("div", { class: "ct-title-source" }, repo, snapshot, stars)
      ),
    };
  },
});
