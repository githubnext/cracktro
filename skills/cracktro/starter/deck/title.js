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
    .ct-title-path > div.ct-title-shown { animation: rise .45s ease-out both; }
    .ct-title-path dt { color: var(--ac); font: 650 25px/1.2 var(--mono); }
    .ct-title-path dd { margin: 0; }
    .ct-title-install { display: flex; align-items: center; gap: 20px; padding: 12px 16px 12px 24px; border: 1px solid #3d444d; border-radius: 14px; background: #151b23; }
    .ct-title.home .ct-title-install code { flex: 1; color: #f0f6fc; font-size: 24px; user-select: text; }
    .ct-title-copy { padding: 8px 14px; border: 1px solid #9198a1; border-radius: 8px; background: #21262d; color: #f0f6fc; font: 600 22px/1.2 var(--sans); }
    .ct-title-status { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    .ct-title.home :is(a, button):focus-visible { outline: 3px solid var(--ac); outline-offset: 4px; }
    .ct-title.home .ct-title-cue { font: 500 22px/1.3 var(--mono); }
    html.motion-off .ct-title-path > div.ct-title-shown { animation: none; }
    @media (prefers-reduced-motion: reduce) { .ct-title-path > div.ct-title-shown { animation: none; } }
  `,
  build: ({ h, s, letters, resetIndex, TITLE }) => {
    resetIndex();
    const command = "gh skill install githubnext/cracktro skills/cracktro --agent universal";
    const mona = s("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" }, window.CracktroDeck.aw.icons.github.map(d => s("path", { d })));
    const repo = h(
      "a",
      {
        class: "ct-title-repo",
        href: "https://github.com/githubnext/cracktro",
        target: "_blank",
        rel: "noopener noreferrer",
        "aria-label": "githubnext/cracktro on GitHub",
      },
      mona,
      "githubnext/cracktro"
    );
    const snapshot = h("span", { class: "ct-title-stars ct-title-stars-snapshot" }, "Snapshot: 9 stars · 2026-12-17 UTC");
    const stars = h("span", { class: "ct-title-stars ct-title-stars-live" });
    const code = h("code", {}, command);
    const status = h("span", { role: "status", class: "ct-title-status" });
    const copy = h("button", { type: "button", class: "ct-title-copy", "aria-label": "Copy install command" }, "Copy");
    const selectCommand = () => {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copy.textContent = "Selected";
      status.textContent = "Command selected. Copy it with your keyboard.";
    };
    copy.addEventListener("click", () => {
      navigator.clipboard?.writeText(command).then(() => {
        copy.textContent = "Copied";
        status.textContent = "Install command copied.";
      }, selectCommand) ?? selectCommand();
    });
    const beats = [
      h("div", {}, h("dt", {}, "01 / Install"), h("dd", { class: "ct-title-install" }, code, copy, status)),
      h("div", {}, h("dt", {}, "02 / Generate"), h("dd", {}, "Invoke Cracktro in your agent and ask for a talk about your repo.")),
      h("div", {}, h("dt", {}, "03 / Present"), h("dd", {}, "Open the deck in a browser. This talk is the demo.")),
    ];
    const cues = ["→ Reveal the install command", "→ See what to ask", "→ See what you can present", "→ Explore the interactive slides"];
    const cue = h("p", { class: "ct-title-cue" });
    let step = 0;
    const paint = next => {
      step = next;
      beats.forEach((beat, i) => beat.classList.toggle("ct-title-shown", i < step));
      cue.textContent = cues[step];
      if (step === 0) {
        copy.textContent = "Copy";
        status.textContent = "";
      }
    };
    paint(0);
    return {
      id: "title",
      group: "intro",
      stepNav: true,
      enter: dir => paint(dir < 0 ? beats.length : 0),
      liveData: {
        query: "repo-stars",
        render(data, asOf) {
          if (typeof data?.repo !== "string" || data.repo.toLowerCase() !== "githubnext/cracktro") return;
          if (!Number.isSafeInteger(data.count) || data.count < 0) throw new Error("Invalid star count");
          stars.textContent = `Live: ${window.CracktroMeasurements.format({ value: data.count })} stars · ${asOf.slice(0, 10)} UTC`;
        },
        reset() { stars.textContent = ""; },
      },
      onNext() { if (step === beats.length) return false; paint(step + 1); return true; },
      onPrev() { if (step === 0) return false; paint(step - 1); return true; },
      steps: () => [step, beats.length],
      still: () => paint(beats.length),
      notes:
        "What: Install the skill, invoke Cracktro in your agent, then open the resulting deck in a browser.\nWhy: The deck your audience sees is the same one you can ask your agent to keep current.\nWhen: Press Right to reveal the command and copy it, then continue through the two remaining steps into the slide showcase.",
      el: h(
        "section",
        { class: "slide ct ct-title home" },
        h("div", { class: "kicker" }, "FROM REPO TO STAGE"),
        h("h1", {}, letters(TITLE, "l-grad")),
        h("p", { class: "ct-title-slogan" }, "Turn your repository into a talk your agent can keep current."),
        h("dl", { class: "ct-title-path" }, beats),
        cue,
        h("div", { class: "ct-title-source" }, repo, snapshot, stars)
      ),
    };
  },
});
