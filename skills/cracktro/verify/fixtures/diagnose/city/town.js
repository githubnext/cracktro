// A city slide that loads engine/city.js and its game file only on entry, like the starter's #feature-city. Step 1
// merges the pull request, which closes the issue. Planted defect: Ducky's "clumsy" script throws after a moment.
(() => {
  const SELF = /** @type {HTMLScriptElement} */ (document.currentScript);
  const at = (/** @type {string} */ path) => new URL(path, SELF.src).href;
  const script = (/** @type {string} */ src) => new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = ok;
    s.onerror = () => no(new Error(`could not load ${src}`));
    document.head.append(s);
  });
  /** @type {Promise<unknown> | null} */
  let loading = null;
  const load = () => (loading ||= script(at("../../../../engine/city.js")).then(() => script(at("game.js"))));
  const data = (/** @type {number} */ step) => ({
    name: "octo-org/fixture-city",
    issues: [{ id: "issue-1", number: 1, title: "Flaky test", state: step ? "closed" : "open" }],
    pulls: [{ id: "pull-2", number: 2, title: "Fix the flaky test", state: step ? "merged" : "open", closes: "issue-1", checks: "success", review: step ? "approved" : "pending" }],
    people: [{ id: "mona", avatar: "mona", visits: ["pull-2"] }, { id: "ducky", avatar: "ducky", visits: ["issue-1"], script: "clumsy" }],
  });
  window.CracktroDeck.slide({
    id: "town",
    build: ({ h }) => {
      const el = h("section", { class: "slide fx", style: "padding:0" });
      /** @type {any} */
      let city = null;
      let step = 0, active = false;
      const show = () => city?.viewer?.update(data(step));
      return {
        el,
        enter() {
          active = true;
          step = 0;
          load().then(() => {
            if (!active) return;
            const C = /** @type {any} */ (window).CracktroCity;
            city ||= C.slide({ id: "town", embed: true, data: () => data(step), game: { game: "fixture", seed: "fixture" }, sound: false });
            if (!city.el.isConnected) el.append(city.el);
            city.enter();
            show();
          });
        },
        leave() { active = false; city?.leave(); },
        onNext() { if (step) return false; step = 1; show(); return true; },
        onPrev() { if (!step) return false; step = 0; show(); return true; },
        steps: () => [step, 1],
        describe: (/** @type {number} */ k) => (k === 1 ? "The pull request merges and closes the issue." : undefined),
      };
    },
  });
})();
