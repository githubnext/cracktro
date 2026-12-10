// A small flow graph drawn with the SVG renderer (engine/graph.js, graph.md): the counterpart of #feature-graph's
// massive WebGL graph. The data is a SYNTHETIC release pipeline from graph/flow.mjs; its layered layout is precomputed
// into engine/assets/graph/flow.layout.cgl, its tour into flow.tour.json and its stage split into flow.split.json, so the
// slide never runs layout on stage. The graph builds stage by stage (trigger, build, test, ship), one → each, every
// stage's boxes and wires created from the split, before the tour starts on the whole pipeline.
// Like #feature-graph, the graph fills the whole window (screen: true) with the header floating over it, but with no
// scrim: the transparent skin leaves the slide's background untouched, and the skin reuses the starter's flow-diagram
// colors (.ct-flow-svg). Like #feature-graph, graph.js and the graph files load only from a neighbouring slide
// (prefetch) or on entry, never with the deck (graph.md Loading). CSS in .ct-gflow-*.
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
  // Stages in flow.split.json (graph/flow.mjs STAGES): the first shows on entry, each other one is a step.
  const STAGES = 4;
  // Boxes and wires in the starter's flow-diagram colors (.ct-flow-svg .node and .wire in deck.js), highlights in the
  // section accent; one palette entry, so every stage keeps the same box style.
  const SKIN = { base: "deck", bg: "transparent", fg: "#e6edf3", node: "#0d2118", stroke: "#3fb950", edge: "#3fb950", edgeOpacity: 0.6, accent: "var(--ac)", font: "var(--sans)", palette: ["#3fb950"] };

  window.CracktroDeck.slide({
    id: "feature-graph-flow",
    css: `
    /* A small SVG flow graph (#feature-graph-flow) that fills the whole window (screen: true), like #feature-graph;
       the header floats over it. No scrim: the deck's own background shows through. */
    .ct.ct-gflow { padding: 64px 80px 72px; gap: 22px; }
    .ct.ct-gflow .cr-head { position: relative; z-index: 1; pointer-events: none; text-shadow: 0 2px 14px #000c; }
    .ct.ct-gflow > .ct-gflow-board { position: absolute; inset: 0; display: grid; min-height: 0; padding: 0; overflow: hidden; border: 0; border-radius: 0; background: none; }
    .ct-gflow-host { position: relative; display: grid; min-height: 0; }
    .ct-gflow-host > .cg-embed { height: 100%; }
    .ct-gflow-wait { margin: auto; color: #9198a1; font: 400 26px var(--sans); text-align: center; }
    .ct-gflow-wait[hidden] { display: none; }
    /* The SVG renderer dims everything when nothing is selected; a few dozen boxes should read at full strength
       on the overview, so only a real selection or tour stop dims the rest. */
    :is(.ct-gflow-host, .cg-screen[data-graph="feature-graph-flow"]) .cg.hl:not(:has(.on)) :is(.cg-e, .cg-a, .cg-n, .cg-t, .cg-et) { opacity: 1; }
    /* A stage not yet built: its boxes and wires fade in when its step comes (beats the overview rule above). */
    :is(.ct-gflow-host, .cg-screen[data-graph="feature-graph-flow"]) .cg :is(.cg-e, .cg-a, .cg-n, .cg-t) { transition: opacity .45s ease; }
    :is(.ct-gflow-host, .cg-screen[data-graph="feature-graph-flow"]) .cg .ct-gflow-off { opacity: 0 !important; pointer-events: none; }
    @media (prefers-reduced-motion: reduce) { :is(.ct-gflow-host, .cg-screen[data-graph="feature-graph-flow"]) .cg :is(.cg-e, .cg-a, .cg-n, .cg-t) { transition: none; } }
  `,
    build: ({ h, head, em, sound }) => {
      const wait = h("p", { class: "ct-gflow-wait", role: "status" }, "Loading the graph viewer…");
      const host = h("div", { class: "ct-gflow-host" }, wait);
      const board = h("div", { class: "ct-demo ct-gflow-board" }, host);
      const header = head("Features · graphs", ["Or a ", em("small"), " flow, in crisp SVG"]);
      const el = h("section", { class: "slide ct features ct-gflow" }, board, header);
      /** @type {any} */
      let inner = null;
      let active = false;
      let dir = 1;
      // Stages shown (1..STAGES); the tour runs only once all are built.
      let built = 1;
      /** @type {{ stages: { stage: string, nodes: number[], edges: number[] }[] } | null} */
      let cut = null;
      /** @type {{ n: Element[], t: Element[], e: Element[], a: Element[] } | null} */
      let els = null;
      // A split that fails to load or match leaves one state: the whole pipeline, as before the split existed.
      let whole = false;
      const total = () => (cut ? cut.stages.length : whole ? 1 : STAGES);
      const stageCaption = () => {
        const shown = cut?.stages.slice(0, built);
        if (!shown) return "";
        const last = shown[shown.length - 1], steps = shown.reduce((n, st) => n + st.nodes.length, 0);
        return `${last.stage[0].toUpperCase()}${last.stage.slice(1)} stage: ${last.nodes.length} steps join, ${steps} so far.`;
      };
      // The SVG renderer draws one .cg-n/.cg-t per layout node and one .cg-e/.cg-a per layout edge, in layout order:
      // the split's indices pick them out. A split that does not match the drawing shows everything instead.
      const showBuilt = () => {
        if (!cut || !els) return;
        cut.stages.forEach((st, k) => {
          const off = k >= built;
          for (const i of st.nodes) for (const x of [els.n[i], els.t[i]]) x?.classList.toggle("ct-gflow-off", off);
          for (const i of st.edges) for (const x of [els.e[i], els.a[i]]) x?.classList.toggle("ct-gflow-off", off);
        });
        if (built < total()) inner?.viewer?.caption(stageCaption());
      };
      const build = (/** @type {number} */ n) => {
        const was = built;
        built = n;
        showBuilt();
        // The full pipeline is the tour's start state: replay it for its caption and view.
        if (built === total() && was < built && active) inner?.enter(1);
      };
      /** @type {Promise<any> | null} */
      let split = null;
      let wired = false;
      const mount = async () => {
        await load();
        if (!inner) {
          inner = /** @type {any} */ (window).CracktroGraph.slide({
            id: "feature-graph-flow",
            group: "features",
            precomputed: new URL("assets/graph/flow.layout.cgl", base()).href,
            tour: new URL("assets/graph/flow.tour.json", base()).href,
            renderer: "svg",
            skin: SKIN,
            embed: true,
            screen: true,
            // Fitted views stay clear of the floating header (in the scaled slide) and the deck dock (in window px).
            inset: (/** @type {DOMRect} */ r) => {
              const b = board.getBoundingClientRect(), s = b.height / (board.offsetHeight || b.height || 1);
              return { top: header.getBoundingClientRect().bottom - r.top + 12 * s, bottom: 64 };
            },
            onNode: () => sound?.tourNode?.(),
            onStop: () => sound?.tourStop?.(),
          });
          wait.hidden = true;
          host.appendChild(inner.el);
          split = fetch(new URL("assets/graph/flow.split.json", base()).href).then(r => (r.ok ? r.json() : null)).catch(() => null);
        }
        return inner;
      };
      const start = async () => {
        try {
          await mount();
        } catch (e) {
          wait.textContent = `The graph viewer is unavailable here (${/** @type {Error} */ (e).message}). Serve the deck over http to load it.`;
          return;
        }
        if (!wired) {
          // The viewer is built on entry only (ready()), so the split is matched against it then.
          wired = true;
          Promise.all([inner.ready(), split]).then(([, data]) => {
            // The viewer's own element: with screen it lives in the window-sized layer, outside the slide.
            const q = (/** @type {string} */ c) => [...inner.viewer.el.querySelectorAll(c)];
            const found = { n: q(".cg-n"), t: q(".cg-t"), e: q(".cg-e"), a: q(".cg-a") };
            if (!data || data.nodes !== found.n.length || data.edges !== found.e.length) {
              whole = true;
              built = 1;
              return;
            }
            cut = data;
            els = found;
            showBuilt();
          });
        }
        if (active) {
          inner.enter(dir);
          // enter() replays the tour state and its caption; a partly built pipeline keeps its stage caption.
          showBuilt();
        }
      };
      // From a neighbouring slide, load graph.js and prefetch the layout, tour and split (no viewer until entry).
      globalThis.addEventListener?.("cracktro:slide", e => {
        const all = el.parentElement?.children;
        if (!inner && all && Math.abs([...all].indexOf(el) - /** @type {CustomEvent} */ (e).detail.index) === 1)
          mount().then(g => g.prefetch()).catch(() => {});
      });
      return {
        id: "feature-graph-flow",
        group: "features",
        notes:
          "What: A synthetic release pipeline of 37 steps and 57 dependencies in four stages, laid out left to right ahead of time by the vendored MSAGL layered layout and drawn by Cracktro's SVG renderer in the deck's own box style. It builds stage by stage from a precomputed edge split (trigger, build, test, ship), then plays a precompiled tour of three stops: the 11 test checks, the publish gate that waits on 14 checks, and one push followed through that gate to production. Every step and stage is invented by graph/flow.mjs.\nWhy: Not every graph is massive; a few dozen boxes read best as crisp, inspectable SVG that matches the rest of the deck, while the same tours and precomputed layouts still apply.\nWhen: The slide opens on the four triggers; press → three times to add the build, test and ship stages, then once for each of the three stops and ← to step back, or use the step buttons in the dock once the graph has focus; drag, scroll or click a step freely, and press f or ⛶ to fill the screen (Escape returns). ⌘/Alt+→ skips to the next slide.",
        el,
        enter(/** @type {number | undefined} */ d) {
          active = true;
          dir = d ?? 1;
          built = dir < 0 ? total() : 1;
          showBuilt();
          start();
        },
        leave() {
          active = false;
          inner?.leave();
        },
        steps: () => [built - 1 + (inner?.steps ? inner.steps()[0] : 0), total() - 1 + STOPS],
        stepNav: true,
        onNext: () => {
          if (built < total()) return build(built + 1), true;
          return inner ? inner.onNext() : false;
        },
        onPrev: () => {
          if (inner?.steps && inner.steps()[0] > 0) return inner.onPrev();
          if (built > 1) return build(built - 1), true;
          return false;
        },
        describe: () => inner?.describe?.(),
      };
    },
  });
})();
