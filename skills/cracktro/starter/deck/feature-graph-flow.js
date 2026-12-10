// A small flow graph drawn with the SVG renderer (engine/graph.js, graph.md): the counterpart of #feature-graph's
// massive WebGL graph. The data is a SYNTHETIC release pipeline from graph/flow.mjs; its layered layout is precomputed
// into engine/assets/graph/flow.layout.cgl and its tour into flow.tour.json, so the slide never runs layout on stage.
// The graph sits in the deck's usual demo box, and its skin reuses the starter's flow-diagram colors (.ct-flow-svg):
// the slide's background is untouched. graph.js loads beside runtime.js on first entry (CSS in .ct-gflow-*).
(() => {
  const SELF = /** @type {HTMLScriptElement | null} */ (typeof document !== "undefined" && document.currentScript) || null;
  // Slides live in deck/<id>.js; runtime.js and the engine files sit one level up.
  const base = () => new URL("../", SELF?.src || location.href).href;
  let loading = /** @type {Promise<void> | null} */ (null);
  const load = () =>
    (loading ||= new Promise((ok, no) => {
      if (/** @type {any} */ (window).CracktroGraph) return ok(undefined);
      const s = document.createElement("script");
      s.src = new URL("graph.js", base()).href;
      s.onload = () => ok(undefined);
      s.onerror = () => no(new Error("could not load graph.js"));
      document.head.appendChild(s);
    }).catch(e => ((loading = null), Promise.reject(e))));

  // TOUR in graph/flow.mjs, precompiled into flow.tour.json; STOPS keeps the step count right before it loads
  // (graph.test.mjs checks it).
  const STOPS = 3;
  // Boxes and wires in the starter's flow-diagram colors (.ct-flow-svg .node and .wire in deck.js), highlights in the
  // section accent; one palette entry, so every stage keeps the same box style.
  const SKIN = { base: "deck", bg: "transparent", fg: "#e6edf3", node: "#0d2118", stroke: "#3fb950", edge: "#3fb950", edgeOpacity: 0.6, accent: "var(--ac)", font: "var(--sans)", palette: ["#3fb950"] };

  window.CracktroDeck.slide({
    id: "feature-graph-flow",
    css: `
    /* A small SVG flow graph (#feature-graph-flow) inside the deck's demo box; no scrim, no window-sized layer. */
    .ct-gflow-board { display: grid; padding: 0; }
    .ct-gflow-host { position: relative; display: grid; min-height: 0; }
    .ct-gflow-host > .cg-embed { height: 100%; }
    .ct-gflow-wait { margin: auto; color: #9198a1; font: 400 26px var(--sans); text-align: center; }
    .ct-gflow-wait[hidden] { display: none; }
    /* The SVG renderer dims everything when nothing is selected; a few dozen boxes should read at full strength
       on the overview, so only a real selection or tour stop dims the rest. */
    .ct-gflow-host .cg.hl:not(:has(.on)) :is(.cg-e, .cg-a, .cg-n, .cg-t, .cg-et) { opacity: 1; }
  `,
    build: ({ h, head, em, sound }) => {
      const wait = h("p", { class: "ct-gflow-wait", role: "status" }, "Loading the graph viewer…");
      const host = h("div", { class: "ct-gflow-host" }, wait);
      const board = h("div", { class: "ct-demo ct-gflow-board" }, host);
      const el = h("section", { class: "slide ct features" }, head("Features · graphs", ["Or a ", em("small"), " flow, in crisp SVG"]), board);
      /** @type {any} */
      let inner = null;
      let active = false;
      let dir = 1;
      const start = async () => {
        try {
          await load();
        } catch (e) {
          wait.textContent = `The graph viewer is unavailable here (${/** @type {Error} */ (e).message}). Serve the deck over http to load it.`;
          return;
        }
        if (!inner) {
          inner = /** @type {any} */ (window).CracktroGraph.slide({
            id: "feature-graph-flow",
            group: "features",
            precomputed: new URL("assets/graph/flow.layout.cgl", base()).href,
            tour: new URL("assets/graph/flow.tour.json", base()).href,
            renderer: "svg",
            skin: SKIN,
            embed: true,
            onNode: () => sound?.tourNode?.(),
            onStop: () => sound?.tourStop?.(),
          });
          wait.hidden = true;
          host.appendChild(inner.el);
        }
        if (active) inner.enter(dir);
      };
      return {
        id: "feature-graph-flow",
        group: "features",
        notes:
          "What: A synthetic release pipeline of 37 steps and 57 dependencies in four stages, laid out left to right ahead of time by the vendored MSAGL layered layout and drawn by Cracktro's SVG renderer in the deck's own box style, then a precompiled tour of three stops: the 11 test checks, the publish gate that waits on 14 checks, and one push followed through that gate to production. Every step and stage is invented by graph/flow.mjs.\nWhy: Not every graph is massive; a few dozen boxes read best as crisp, inspectable SVG that matches the rest of the deck, while the same tours and precomputed layouts still apply.\nWhen: The slide opens on the whole pipeline; press → for each of the three stops and ← to step back, or use the step buttons in the dock once the graph has focus; drag, scroll or click a step freely, and press f or ⛶ to fill the screen (Escape returns). ⌘/Alt+→ skips to the next slide.",
        el,
        enter(/** @type {number | undefined} */ d) {
          active = true;
          dir = d ?? 1;
          start();
        },
        leave() {
          active = false;
          inner?.leave();
        },
        steps: () => (inner?.steps ? inner.steps() : [0, STOPS]),
        stepNav: true,
        onNext: () => (inner ? inner.onNext() : false),
        onPrev: () => (inner ? inner.onPrev() : false),
        describe: () => inner?.describe?.(),
      };
    },
  });
})();
