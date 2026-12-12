// A repository as an isometric city (engine/city.js, city.md): issues are houses, pull requests towers, Actions runs
// factories, agentic workflows labs and main the town hall. Each step advances one SYNTHETIC story through the same
// city: Ducky files an issue, a Copilot lab opens a draft fix, its checks fail and a Claude lab investigates, then Mona
// merges and the issue closes. city.js loads only when the deck reaches a neighbouring slide or this one, and the WebGL
// viewer is built on entry and released on leave. CSS in .ct-city-*.
(() => {
  const SELF = /** @type {HTMLScriptElement | null} */ (typeof document !== "undefined" && document.currentScript) || null;
  // Slides live in deck/<id>.js; runtime.js and the engine files sit one level up.
  const base = () => new URL("../", SELF?.src || location.href).href;
  let loading = /** @type {Promise<void> | null} */ (null);
  const load = () =>
    (loading ||= new Promise((ok, no) => {
      if (/** @type {any} */ (window).CracktroCity) return ok(undefined);
      const s = document.createElement("script");
      s.src = new URL("city.js", base()).href;
      s.onload = () => ok(undefined);
      s.onerror = () => no(new Error("could not load city.js"));
      document.head.appendChild(s);
    }).catch(e => ((loading = null), Promise.reject(e))));

  // The story, one state per step (0 = the town before the story starts). Everything here is synthetic.
  const STORY = 4;
  /** @param {number} step */
  const state = step => {
    const ci = step < 2 ? null : { id: "run-35", name: "CI", status: step === 2 ? "running" : step === 3 ? "failure" : "success", for: "pull-35" };
    return {
      name: "octo-org/hello-city",
      branch: { name: "main", status: step === 4 ? "running" : "success" },
      issues: [
        { id: "issue-29", title: "Search ignores labels", state: "closed", labels: ["synthetic"] },
        { id: "issue-31", title: "Add a quick start", state: "open", assignee: "mona", labels: ["docs"] },
        { id: "issue-33", title: "Keyboard focus is lost after search", state: "open", labels: ["bug"] },
        ...(step >= 1 ? [{ id: "issue-34", title: "Dark mode flickers on load", state: step === 4 ? "closed" : "open", assignee: step >= 2 ? "copilot" : undefined, labels: ["bug"] }] : []),
      ],
      pulls: [
        { id: "pull-30", title: "Match labels in search", state: "merged", size: 120, checks: "success", review: "approved", author: "ducky", closes: "issue-29" },
        { id: "pull-32", title: "Add Primer skins", state: "open", size: 420, checks: "success", review: "pending", author: "ducky" },
        { id: "pull-28", title: "Refactor the parser", state: "draft", size: 260, author: "mona" },
        ...(step >= 2
          ? [{ id: "pull-35", title: "Fix the dark-mode flicker", state: step === 4 ? "merged" : step === 3 ? "open" : "draft", size: 64,
            checks: ci?.status === "running" ? "running" : ci?.status, review: step === 4 ? "approved" : "pending", author: "copilot", closes: "issue-34" }]
          : []),
      ],
      runs: [
        { id: "run-32", name: "CI", status: "success", for: "pull-32" },
        { id: "run-pages", name: "Pages", status: step === 4 ? "running" : "success", for: "branch" },
        ...(ci ? [ci] : []),
      ],
      agents: [
        { id: "aw-triage", name: "Issue triage", engine: "copilot", status: step === 1 ? "running" : "idle", for: step === 1 ? "issue-34" : undefined },
        { id: "aw-coding", name: "Coding agent", engine: "copilot", status: step === 2 ? "running" : step > 2 ? "success" : "idle", for: step >= 2 ? "issue-34" : undefined },
        { id: "aw-ci-doctor", name: "CI doctor", engine: "claude", status: step === 3 ? "running" : step === 4 ? "success" : "idle", for: step >= 3 ? "pull-35" : undefined },
        { id: "aw-docs", name: "Daily docs", engine: "codex", status: "idle" },
      ],
      people: [
        { id: "mona", avatar: "mona", label: "Maintainer", visits: step === 4 ? ["pull-35", "branch"] : ["branch", "pull-32"] },
        { id: "ducky", avatar: "ducky", label: "Contributor", visits: step >= 1 && step < 4 ? ["issue-34", "pull-32"] : ["pull-32", "issue-33"] },
      ],
      flows: [
        ...(step === 1 ? [{ from: "issue-34", to: "aw-triage", label: "triage", active: true }] : []),
        ...(step >= 2 ? [{ from: "issue-34", to: "aw-coding", label: "assigned", active: step === 2 }, { from: "issue-34", to: "pull-35", label: "fixes", active: step < 4 }] : []),
        ...(ci ? [{ from: "pull-35", to: "run-35", label: "checks", active: ci.status === "running" }] : []),
        ...(step >= 3 ? [{ from: "run-35", to: "aw-ci-doctor", label: "investigate", active: step === 3 }] : []),
        ...(step === 4 ? [{ from: "pull-35", to: "branch", label: "merged", active: true }] : []),
      ],
      events: [
        "Mona merged pull-30 and closed issue-29",
        "Ducky filed issue-34: Dark mode flickers on load",
        "Copilot opened a draft fix, pull-35",
        "CI failed on pull-35; the CI doctor is investigating",
        "Mona approved and merged pull-35; issue-34 closed",
      ].slice(0, step + 1).map(text => ({ text: `${text} (synthetic)` })),
    };
  };
  const FOCUS = [null, "issue-34", "aw-coding", "run-35", "pull-35"];

  window.CracktroDeck.slide({
    id: "feature-city",
    css: `
    /* The repository city (#feature-city): the WebGL city fills a demo board under the header, with one caption a step. */
    .ct.ct-city { padding: 80px 110px 120px; gap: 26px; }
    .ct-city-board { position: relative; display: grid; grid-template-rows: auto 1fr; gap: 14px; padding: 18px 22px 22px; }
    .ct-city-top { display: flex; gap: 24px; align-items: baseline; justify-content: space-between; }
    .ct-city-note { margin: 0; font: 600 28px/1.2 var(--sans); color: #c9d1d9; }
    .ct-city-note b { color: var(--ac); font-weight: 700; }
    .ct-city-note > span { display: none; }
    ${[0, 1, 2, 3, 4].map(k => `.ct-city[data-step="${k}"] .ct-city-note > [data-s="${k}"]`).join(", ")} { display: inline; }
    .ct-city-host { position: relative; min-height: 0; border-radius: 16px; overflow: hidden; }
    .ct-city-host > .ccity-embed, .ct-city-host > .ccity-embed > .ccity { position: absolute; inset: 0; }
    .ct-city-wait { position: absolute; inset: 0; display: grid; place-items: center; margin: 0; color: #9198a1; font: 400 26px var(--sans); text-align: center; }
    body.light .ct-city-wait { color: #59636e; }
    .ct-city-wait[hidden] { display: none; }
  `,
    build: ({ h, head, em, steps }) => {
      const wait = h("p", { class: "ct-city-wait", role: "status" }, "Building the city…");
      const host = h("div", { class: "ct-city-host" }, wait);
      const beats = [
        ["Issues are ", h("b", {}, "houses"), ", pull requests ", h("b", {}, "towers"), ", runs ", h("b", {}, "factories"), ", agents ", h("b", {}, "labs"), "."],
        ["Ducky files an issue: ", h("b", {}, "a house goes up"), "."],
        ["A Copilot lab picks it up and ", h("b", {}, "a draft tower rises"), "."],
        ["Checks fail: ", h("b", {}, "the factory turns red"), " and a Claude lab investigates."],
        ["Mona merges: ", h("b", {}, "the tower turns purple"), " and the issue closes."],
      ];
      const note = h("p", { class: "ct-city-note" }, beats.map((beat, i) => h("span", { "data-s": String(i) }, ...beat)));
      const el = h(
        "section",
        { class: "slide ct features ct-city" },
        head("Features · repository city", ["Your repo is a ", em("city")]),
        h("div", { class: "ct-demo ct-city-board" }, h("div", { class: "ct-city-top" }, note, h("div", { class: "ct-demo-label" }, "Synthetic · octo-org/hello-city")), host)
      );
      /** @type {any} */
      let city = null;
      let active = false;
      const show = (/** @type {number} */ step) => {
        const viewer = city?.viewer;
        if (!viewer) return;
        viewer.update(state(step));
        const id = FOCUS[step];
        if (id) viewer.select(id);
        else { viewer.select(null); viewer.fit(); }
      };
      const st = steps(el, STORY, { onStep: (/** @type {number} */ i) => active && show(i) });
      const mount = async () => {
        await load();
        city ||= /** @type {any} */ (window).CracktroCity.slide({
          id: "feature-city",
          embed: true,
          title: "octo-org/hello-city (synthetic)",
          data: () => state(Number(el.dataset.step) || 0),
        });
        if (!city.el.isConnected) host.appendChild(city.el);
        wait.hidden = true;
        return city;
      };
      const start = async () => {
        try {
          await mount();
        } catch (e) {
          wait.hidden = false;
          wait.textContent = `The city is unavailable here (${/** @type {Error} */ (e).message}). Serve the deck over http to load it.`;
          return;
        }
        if (!active) return;
        city.enter();
        show(Number(el.dataset.step) || 0);
      };
      // From a neighbouring slide, load city.js ahead of time; the viewer itself is built only on entry.
      globalThis.addEventListener?.("cracktro:slide", e => {
        const all = el.parentElement?.children;
        if (all && Math.abs([...all].indexOf(el) - /** @type {CustomEvent} */ (e).detail.index) === 1) load().catch(() => {});
      });
      return {
        id: "feature-city",
        group: "features",
        key: "city",
        notes:
          "What: A SYNTHETIC repository drawn as an isometric city by engine/city.js: issues are houses, pull requests are towers whose height follows the lines changed, Actions runs are factories, agentic workflows are labs marked with their engine, and the default branch is the town hall. Every building carries the GitHub Octicon and state colour for what it is: green open, purple merged or closed as completed, red failing, gray draft. Mona (maintainer) and Ducky (contributor) walk between the lots they work on, and packets glide along the roads for each human or agent hand-off. Each step advances one story: Ducky files issue-34; a Copilot coding-agent lab picks it up and opens draft pull-35; CI fails and the Claude CI doctor investigates; Mona approves and merges, the tower turns purple, the issue closes and Pages redeploys main. None of it is a real repository, person or run.\nWhy: Repository state is usually a stack of lists; as a city, the busy lots, the failures and who is working where read at a glance, and the same view can be fed from gh for a real repository.\nWhen: Press → for each step and ← to step back; once the city has focus, drag to pan, scroll or + and - to zoom, R rotates, 0 fits, click a building for its details and press f or the full-screen button to fill the screen. ⌘/Alt+→ skips to the next slide.",
        el,
        enter(/** @type {number | undefined} */ dir) {
          active = true;
          st.enter(dir);
          start();
        },
        leave() {
          active = false;
          city?.leave();
          city?.destroy();
        },
        steps: st.steps,
        onNext: st.onNext,
        onPrev: st.onPrev,
      };
    },
  });
})();
