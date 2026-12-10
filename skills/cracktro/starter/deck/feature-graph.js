// A massive graph, laid out by the vendored MSAGL engine and drawn by Cracktro's own viewer (engine/graph.js, graph.md).
// The data is a SYNTHETIC package ecosystem from graph/synthetic.mjs; its layout is precomputed into
// engine/assets/graph/synthetic-deps.layout.cgl, so the slide only fetches that packed layout and never runs layout on stage.
// graph.js loads beside runtime.js on first entry, so decks that never show this slide never fetch it (CSS in .ct-graph-*).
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

  // A graph tour: each press moves to the next stop of the same viewer. The worker compiles it with MSAGL (pageRank,
  // shortest drawn paths and a camera route along the routed edge curves); the numbers match facts() in
  // graph/synthetic.mjs and the bridges are BRIDGES there (graph.test.mjs checks both).
  const TOUR = [
    { caption: "2,400 synthetic packages and 3,852 dependencies, in eight teams: one precomputed layout, drawn with WebGL." },
    { node: "core/log", neighbors: true, caption: "core/log: 297 packages depend on it directly, so one change here reaches every team." },
    {
      group: "payments",
      path: ["web/checkout", "payments/api", "payments/ledger", "core/log"],
      caption: "Payments is an island of 280 packages: only two dependencies cross its border.",
    },
  ];

  window.CracktroDeck.slide({
    id: "feature-graph",
    css: `
    /* A massive graph (#feature-graph): a compact header so the viewer gets the slide. */
    .ct.ct-graph { padding: 64px 80px 72px; gap: 22px; }
    .ct.ct-graph .cr-head h2 { font-size: 56px; }
    .ct-graph-board { display: grid; min-height: 0; padding: 0; overflow: hidden; border-color: #30363d; }
    .ct-graph-host { position: relative; min-height: 0; }
    .ct-graph-host > .cg-embed { height: 100%; }
    .ct-graph-host .cg-cap { font-size: 24px; }
    .ct-graph-wait { margin: auto; color: #9198a1; font: 400 26px var(--sans); text-align: center; }
    .ct-graph-wait[hidden] { display: none; }
  `,
    build: ({ h, head, em }) => {
      const wait = h("p", { class: "ct-graph-wait", role: "status" }, "Loading the graph viewer…");
      const host = h("div", { class: "ct-graph-host" }, wait);
      const el = h(
        "section",
        { class: "slide ct features ct-graph" },
        head("Features · graphs", ["Draw ", em("thousands"), " of nodes, live"]),
        h("div", { class: "ct-demo ct-graph-board" }, host)
      );
      /** @type {any} */
      let inner = null;
      let active = false;
      const start = async () => {
        try {
          await load();
        } catch (e) {
          wait.textContent = `The graph viewer is unavailable here (${/** @type {Error} */ (e).message}). Serve the deck over http to load it.`;
          return;
        }
        if (!inner) {
          inner = /** @type {any} */ (window).CracktroGraph.slide({
            id: "feature-graph",
            group: "features",
            precomputed: new URL("assets/graph/synthetic-deps.layout.cgl", base()).href,
            skin: "deck",
            tour: TOUR,
            embed: true,
          });
          wait.hidden = true;
          host.appendChild(inner.el);
        }
        if (active) inner.enter();
      };
      return {
        id: "feature-graph",
        group: "features",
        notes:
          "What: A synthetic package ecosystem of 2,400 nodes and 3,852 edges, laid out ahead of time by the vendored MSAGL engine and drawn by Cracktro's own WebGL viewer, then a three-stop tour: the overview, the most depended-on package, and an island joined by two bridges, where the camera flies in over one bridge, along the shortest drawn path through the island and out over the other. Every package and team is invented by graph/synthetic.mjs.\nWhy: Big graphs usually become hairballs or stall the browser; a precomputed layout, a worker for anything new, and focus with neighbours keep thousands of nodes readable and responsive on stage.\nWhen: Press → for each view and ← to step back; drag, scroll, search or click a node freely, use Fit to reset, and press f or ⛶ to fill the screen (Escape returns). ⌘/Alt+→ skips to the next slide.",
        el,
        enter() {
          active = true;
          start();
        },
        leave() {
          active = false;
          inner?.leave();
        },
        steps: () => (inner?.steps ? inner.steps() : [0, TOUR.length - 1]),
        onNext: () => (inner ? inner.onNext() : false),
        onPrev: () => (inner ? inner.onPrev() : false),
        describe: () => inner?.describe?.(),
      };
    },
  });
})();
