// A massive graph, laid out by the vendored MSAGL engine and drawn by Cracktro's own viewer (engine/graph.js, graph.md).
// The data is the REAL file-level dependency graph of github/gh-aw's Go code (graph/gh-aw-go.mjs, extracted with gopls
// through lsp/lsp.mjs); its layout is precomputed into engine/assets/graph/gh-aw-go.layout.cgl and its tour into
// gh-aw-go.tour.json, so the slide only fetches
// those two files and never runs layout on stage.
// Nothing graph-related loads with the deck: graph.js, the layout and the tour load when the deck reaches a neighbouring
// slide (prefetch) or this one, and the WebGL viewer is built only on entry (graph.md Loading). CSS in .ct-graph-*.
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

  // A precompiled graph tour (TOUR in graph/gh-aw-go.mjs, compiled with MSAGL into gh-aw-go.tour.json: what
  // one `gh aw compile` runs, as shortest drawn paths and a camera route along the routed edge curves). Each press moves the same viewer to the next
  // stop, the first included (the slide opens in the tour's start state: zoomed in, nothing selected); STOPS keeps the step count right before the tour file loads (graph.test.mjs checks it).
  const STOPS = 5;

  window.CracktroDeck.slide({
    id: "feature-graph",
    css: `
    /* A massive graph (#feature-graph) that fills the whole window (screen: true); the header floats over it. */
    .ct.ct-graph { padding: 64px 80px 72px; gap: 22px; }
    .ct.ct-graph .cr-head { position: relative; z-index: 1; pointer-events: none; text-shadow: 0 2px 14px #000c; }
    .ct.ct-graph .cr-head h2 { font-size: 56px; }
    .ct.ct-graph > .ct-graph-board { position: absolute; inset: 0; display: grid; min-height: 0; overflow: hidden; }
    /* the window-sized graph layer carries a near-opaque scrim: a darker ground and a faint backdrop grid, so the
       graph's edges are the only lines that read */
    .cg-screen[data-graph="feature-graph"] { background: #010409d0; }
    /* light bands: a pale scrim and a light halo behind the header, so the graph and title read on the light ground */
    body.light .cg-screen[data-graph="feature-graph"] { background: #f6f8fad0; }
    body.light .ct.ct-graph .cr-head { text-shadow: 0 2px 14px #fffc; }
    .ct-graph-host { position: relative; min-height: 0; }
    .ct-graph-host > .cg-embed { height: 100%; }
    .ct-graph-wait { margin: auto; color: #9198a1; font: 400 26px var(--sans); text-align: center; }
    body.light .ct-graph-wait { color: #59636e; }
    .ct-graph-wait[hidden] { display: none; }
  `,
    build: ({ h, head, em, sound }) => {
      const wait = h("p", { class: "ct-graph-wait", role: "status" }, "Loading the graph viewer…");
      const host = h("div", { class: "ct-graph-host" }, wait);
      const header = head("Features · graphs", ["Draw ", em("thousands"), " of nodes, live"]);
      const board = h("div", { class: "ct-graph-board" }, host);
      const el = h("section", { class: "slide ct features ct-graph" }, board, header);
      /** @type {any} */
      let inner = null;
      let active = false;
      let dir = 1;
      const mount = async () => {
        await load();
        if (!inner) {
          inner = /** @type {any} */ (window).CracktroGraph.slide({
            id: "feature-graph",
            group: "features",
            precomputed: new URL("assets/graph/gh-aw-go.layout.cgl", base()).href,
            skin: "deck",
            tour: new URL("assets/graph/gh-aw-go.tour.json", base()).href,
            embed: true,
            screen: true,
            // Fitted views stay clear of the floating header (in the scaled slide) and the deck dock (in window px).
            inset: (/** @type {DOMRect} */ r) => {
              const b = board.getBoundingClientRect(), s = b.height / (board.offsetHeight || b.height || 1);
              return { top: header.getBoundingClientRect().bottom - r.top + 12 * s, bottom: 64 };
            },
            // Sound cues (silent while the deck is muted): a ping per lit path node, a chime as each stop settles.
            onNode: () => sound?.tourNode?.(),
            onStop: () => sound?.tourStop?.(),
          });
          wait.hidden = true;
          host.appendChild(inner.el);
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
        if (active) inner.enter(dir);
      };
      // From a neighbouring slide, load graph.js and prefetch the layout and tour; from then on the graph slide's own
      // listener prefetches on approach and releases its WebGL viewer when the deck moves away.
      globalThis.addEventListener?.("cracktro:slide", e => {
        const all = el.parentElement?.children;
        if (!inner && all && Math.abs([...all].indexOf(el) - /** @type {CustomEvent} */ (e).detail.index) === 1)
          mount().then(g => g.prefetch()).catch(() => {});
      });
      return {
        id: "feature-graph",
        group: "features",
        key: "graph",
        notes:
          "What: The real dependency graph of github/gh-aw's Go code: 1,937 files and 11,120 call dependencies between them, extracted with gopls through Cracktro's language-server client (lsp.md), laid out ahead of time by the vendored MSAGL engine and drawn by Cracktro's own WebGL viewer, each file colored by its package group and marked with an Octicon for its role: a shield for validation, a key for secrets and permissions, a lock for lock files, a checklist for jobs, a package for the compiler, engine marks for Copilot, Claude and Codex code, and a globe for network code; about half the files stay plain. A precompiled tour opens zoomed in on its dense middle with nothing selected and follows one gh aw compile through it in five stops, each selecting its subject, the camera flying along the drawn call paths: main.go's runCompileCmd through the 711-file cli package down to compileWorkflowFile; parsing, where ParseWorkflowFile reads the frontmatter and pkg/parser validates it against the JSON schema; compiling, where CompileWorkflowData in the 839-file workflow package generates the Actions YAML and buildJobs assembles it; the job builders for pre-activation, activation, the agent's main job and safe outputs; and finally compiler.go writing the .lock.yml, which compile_validation.go reads back and lock_validation.go can check for pinned action SHAs. Every hop is a real call edge in the graph. Edges are static call edges, so calls through interfaces or reflection are missing.\nWhy: Big graphs usually become hairballs or stall the browser; a precomputed layout, a worker for anything new, and focus with neighbours keep thousands of nodes readable and responsive on stage.\nWhen: The slide opens zoomed in on the graph's dense middle; press → for each of the five stops and ← to step back, or use the step buttons in the dock once the graph has focus; drag, scroll, search or click a node freely, use Fit to reset, and press f or ⛶ to fill the screen (Escape returns). With sound on (M), each stop chimes as the camera settles and each path node pings as it lights. ⌘/Alt+→ skips to the next slide.",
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
