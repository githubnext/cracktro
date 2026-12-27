// A repository as an isometric city (Repotown release, repotown.md): issues are zoned plots, features buildings whose floors are their
// pull requests, Actions runs factories, agentic workflows agent factories and the default branch the central plaza. Each step advances one
// SYNTHETIC story through the same city: Ducky files an issue, a Copilot agent factory opens a draft floor on the Dark mode
// building, its checks fail and a Claude agent factory investigates, then Mona approves and merges and the issue closes. repotown.js loads only when the deck reaches a neighbouring slide or this one, and the WebGL
// viewer is built on entry and released on leave. It fills the whole window behind the slide (backdrop: true) while
// the header and step caption float over it. CSS in .ct-city-*.
(() => {
  // The story, one state per step (0 = the town before the story starts). Everything here is synthetic.
  const STORY = 4;
  /** @param {number} step */
  const state = step => {
    const ci = step < 2 ? null : { id: "run-35", name: "CI", status: step === 2 ? "running" : step === 3 ? "failure" : "success", for: "pull-35" };
    return {
      name: "octo-org/hello-city",
      branch: { name: "main", status: step === 4 ? "running" : "success" },
      features: [{ id: "feat-search", title: "Search" }, { id: "feat-dark", title: "Dark mode" }],
      issues: [
        { id: "issue-29", title: "Search ignores labels", state: "closed", labels: ["synthetic"] },
        { id: "issue-31", title: "Add a quick start", state: "open", assignee: "mona", labels: ["docs"] },
        { id: "issue-33", title: "Keyboard focus is lost after search", state: "open", labels: ["bug"] },
        // The scripted "assigned" flow below owns the handoff. An engine assignee spawns a second coder that outlives a rewind.
        ...(step >= 1 ? [{ id: "issue-34", title: "Dark mode flickers on load", state: step === 4 ? "closed" : "open", labels: ["bug"] }] : []),
      ],
      pulls: [
        { id: "pull-30", title: "Match labels in search", state: "merged", size: 120, checks: "success", review: "approved", author: "ducky", closes: "issue-29", feature: "feat-search", health: 88 },
        { id: "pull-32", title: "Add Primer skins", state: "open", size: 420, checks: "success", review: "pending", author: "ducky", health: 71 },
        { id: "pull-28", title: "Refactor the parser", state: "draft", size: 260, author: "mona", feature: "feat-search", health: 84 },
        ...(step >= 2
          ? [{ id: "pull-35", title: "Fix the dark-mode flicker", state: step === 4 ? "merged" : step === 3 ? "open" : "draft", size: 64,
            checks: ci?.status === "running" ? "running" : ci?.status, review: step === 4 ? "approved" : "pending", author: "copilot", closes: "issue-34", feature: "feat-dark", health: step === 3 ? 46 : 79 }]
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
    /* The repository city (#feature-city): the WebGL city fills the whole window behind the slide (backdrop: true); the
       header and the step caption float over it. */
    .ct.ct-city { padding: 64px 80px 72px; gap: 22px; }
    .ct.ct-city .cr-head { position: relative; z-index: 1; text-shadow: 0 2px 14px #000c; }
    .ct.ct-city .cr-head h2 { font-size: 56px; }
    body.light .ct.ct-city .cr-head { text-shadow: 0 2px 14px #fffc; }
    .ct-city-board { position: absolute; inset: 0; }
    .ct-city-cap { position: absolute; left: 80px; bottom: 96px; z-index: 1; display: flex; flex-direction: column; gap: 10px; align-items: flex-start; max-width: 1100px; }
    .ct-city-note { margin: 0; padding: 14px 20px; border: 1px solid var(--ui-line); border-radius: 14px; background: var(--ui-bg); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); font: 600 28px/1.25 var(--sans); color: #c9d1d9; }
    body.light .ct-city-note { color: #1f2328; background: #ffffffd9; }
    .ct-city-note b { color: var(--ac); font-weight: 700; }
    .ct-city-note > span { display: none; }
    ${[0, 1, 2, 3, 4].map(k => `.ct-city[data-step="${k}"] .ct-city-note > [data-s="${k}"]`).join(", ")} { display: inline; }
    .ct-city-host { position: absolute; inset: 0; }
    .ct-city-host > .cr-repotown, .ct-city-host > .cr-repotown > .ccity-root { position: absolute; inset: 0; }
    .ct-city-wait { position: absolute; inset: 0; display: grid; place-items: center; margin: 0; color: #9198a1; font: 400 26px var(--sans); text-align: center; }
    body.light .ct-city-wait { color: #59636e; }
    .ct-city-wait[hidden] { display: none; }
    .ct-city .kicker svg { width: 54px; height: 40px; margin-right: 16px; vertical-align: middle; }
    .ct-city-active .cr-dots { display: none; }
    body.light.ct-city-active .cr-repotown-backdrop { --city-bg: #f6f8fa; --city-fg: #1f2328; --ui-fg: #59636e; --ui-line: #d1d9e0; --ui-accent: #1a7f37; }
  `,
    build: ({ h, s, head, em, steps }) => {
      const wait = h("p", { class: "ct-city-wait", role: "status" }, "Building the city…");
      const host = h("div", { class: "ct-city-host" }, wait);
      const beats = [
        ["Issues are ", h("b", {}, "zoned plots"), ", features are ", h("b", {}, "buildings"), " with pull requests as ", h("b", {}, "floors"), ", and agents work in ", h("b", {}, "agent factories"), "."],
        ["Ducky files an issue: ", h("b", {}, "a plot is zoned"), "."],
        ["A Copilot agent factory picks it up and ", h("b", {}, "a draft floor goes up"), " on the Dark mode building", "."],
        ["Checks fail: ", h("b", {}, "the factory turns red"), " and a Claude agent factory investigates."],
        ["Mona approves and merges: ", h("b", {}, "the floor is occupied"), " and the issue closes."],
      ];
      const note = h("p", { class: "ct-city-note" }, beats.map((beat, i) =>
        h("span", { class: "ct-mark-enter", "data-cr-chart-mark": "", "data-s": String(i) }, ...beat)));
      const town = state(0);
      const skyline = s("svg", { viewBox: "0 0 112 84", fill: "none", stroke: "var(--ac)", "stroke-width": 2,
        "aria-hidden": "true", "data-cr-preview": "visual" },
        s("path", { d: "M4 54 56 28 108 54 56 80Z", fill: "var(--surface)" }),
        town.features.map(({ id }, i) => {
          const floors = town.pulls.filter(p => p.feature === id).length;
          const h = 12 + floors * 10;
          return s("g", { transform: `translate(${16 + i * 42} 50)` },
            s("path", { d: `M0 0v-${h}l18-9 18 9v${h}l-18 9Z`, fill: "var(--surface)" }),
            s("path", { d: `M0 -${h}l18 9 18-9M18 ${9 - h}V9` }),
            Array.from({ length: floors }, (_, n) => s("path", { d: `M0 -${10 + 10 * n}l18 9 18-9` })));
        }));
      const header = head([skyline, h("span", {}, "Features · Repotown")], ["Your repo is a ", em("city")]);
      const cap = h("div", { class: "ct-city-cap" }, note);
      const board = h("div", { class: "ct-city-board", "data-cr-chart": "" }, host, cap);
      const el = h("section", { class: "slide ct features ct-city" }, board, header);
      /** @type {any} */
      let city = null;
      let active = false;
      const show = (/** @type {number} */ step) => {
        const viewer = city?.viewer;
        if (!viewer) return;
        viewer.update(state(step));
        const id = FOCUS[step];
        viewer.select(id);
        if (!id) viewer.fit();
        else if (city.zen) viewer.focus(id);
      };
      const st = steps(el, STORY, { onStep: (/** @type {number} */ i) => active && show(i) });
      const enter = async () => {
        city ||= /** @type {any} */ (window).CracktroRepotown.slide({
          id: "feature-city",
          embed: true,
          backdrop: true,
          zen: true,
          // Reserve the caption band even if the slide is still a small spread preview at mount.
          inset: (/** @type {DOMRect} */ r) => ({ bottom: r.height * .2 }),
          title: "octo-org/hello-city (synthetic)",
          data: () => state(Number(el.dataset.step) || 0),
        });
        if (!city.el.isConnected) host.appendChild(city.el);
        const current = city;
        await current.enter();
        if (!active || city !== current) return;
        show(Number(el.dataset.step) || 0);
      };
      const lazy = window.CracktroDeck.lazyEngine("repotown", {
        el, wait, steps: STORY, prewarm: "load",
        error: message => `The city is unavailable here (${message}). Serve the deck over http to load it.`,
        mount: () => ({
          enter,
          leave() {
            city?.destroy();
            city?.el.remove();
            city = null;
          },
        }),
      });
      return {
        id: "feature-city",
        group: "features",
        key: "city",
        notes:
          "What: A SYNTHETIC repository drawn as an isometric city by the pinned Repotown release: issues are zoned plots, features are buildings whose floors are their pull requests (a draft floor is a wireframe, a merged one is occupied, an unapproved one is blocked behind a barrier, and cracked walls and a red health bar over the building show low health), standalone pull requests are towers whose height follows the lines changed, Actions runs are factories, agentic workflows are agent factories marked with their engine, trigger and safe outputs, and the default branch is the central plaza. Every building carries the GitHub Octicon and state colour for what it is: green open, purple merged or closed as completed, red failing, gray draft. Mona (maintainer) and Ducky (contributor) walk between the lots they work on, and packets glide along the roads for each human or agent hand-off. Each step advances one story: Ducky files issue-34; a Copilot coding-agent factory picks it up and opens draft pull-35 as a floor of the Dark mode building; CI fails and the Claude CI doctor investigates; Mona approves and merges, the floor is occupied, the issue closes and Pages redeploys main. None of it is a real repository, person or run.\nWhy: Repository state is usually a stack of lists; as a city, the busy lots, the failures and who is working where read at a glance, and the same view can be fed from gh for a real repository.\nWhen: Press → or ← to follow the story in Zen mode. Press Z or choose Exit Zen to explore, then Z to return. Drag to pan, scroll or + and - to zoom, R rotates, 0 fits, click a building to select it (and open its editor where it has one), Ctrl/Cmd-click it for its details, and press F with the city focused to toggle full screen. ⌘/Alt+→ skips to the next slide.",
        el,
        enter(/** @type {number | undefined} */ dir) {
          active = true;
          document.body.classList.add("ct-city-active");
          st.enter(dir);
          lazy.enter(dir ?? 1);
        },
        leave(/** @type {number} */ dir) {
          active = false;
          document.body.classList.remove("ct-city-active");
          lazy.leave(dir);
        },
        steps: st.steps,
        // The focused city keeps ←/→ for panning, so the deck dock shows step buttons.
        stepNav: true,
        onKey: (/** @type {KeyboardEvent} */ event) => city?.onKey(event),
        onNext: st.onNext,
        onPrev: st.onPrev,
      };
    },
  });
})();
