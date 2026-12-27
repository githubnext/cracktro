// A massive graph, laid out by the vendored MSAGL engine and drawn by Cracktro's own viewer (engine/graph.js, graph.md).
// The data is the REAL file-level dependency graph of github/gh-aw's Go code (graph/gh-aw-go.mjs, extracted with gopls
// through lsp/lsp.mjs); its layout is precomputed into engine/assets/graph/gh-aw-go.layout.cgl and its tour into
// gh-aw-go.tour.json, so the slide only fetches
// those two files and never runs layout on stage.
// Nothing graph-related loads with the deck: graph.js, the layout and the tour load when the deck reaches a neighbouring
// slide (prefetch) or this one, and the WebGL viewer is built only on entry (graph.md Loading). CSS in .ct-graph-*.
(() => {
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
    .ct-graph-counts { position: absolute; top: 64px; right: 80px; display: grid; text-align: right; font: 600 26px/1.4 var(--sans); pointer-events: none; text-shadow: 0 2px 14px #000c; }
    body.light .ct-graph-counts { text-shadow: 0 2px 14px #fffc; }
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
    .ct-graph-preview { position: absolute; left: 400px; top: 240px; width: 640px; height: 360px; opacity: 0; pointer-events: none; }
  `,
    build: ({ h, s, head, em, sound }) => {
      const wait = h("p", { class: "ct-graph-wait", role: "status" }, "Loading the graph viewer…");
      const host = h("div", { class: "ct-graph-host" }, wait);
      const header = head("Features · graphs", ["Draw ", em("thousands"), " of nodes, live"]);
      const counts = h("div", { class: "ct-graph-counts" },
        h("span", { class: "ct-mark-enter", "data-cr-chart-mark": "" }, "1,937 Go files"),
        h("span", { class: "ct-mark-enter", "data-cr-chart-mark": "", style: "--ct-delay: 120ms" }, "11,120 call dependencies"));
      // An illustrative network for the cold spatial pane; the live viewer owns the actual graph.
      const preview = s("svg", { class: "ct-graph-preview", viewBox: "0 0 640 360", "aria-hidden": "true", "data-cr-preview": "visual" },
        s("path", { d: "M80 105 205 70 300 145 205 255 80 105 95 255 205 255 300 145 430 75 555 125 430 75 470 235 555 125 555 260 470 235 300 145 345 285 470 235 205 255 345 285",
          fill: "none", stroke: "var(--ac)", "stroke-width": 5, opacity: ".7", "stroke-linejoin": "round" }),
        [[80, 105, 13], [205, 70, 18], [300, 145, 25], [205, 255, 17], [95, 255, 12],
          [430, 75, 15], [555, 125, 18], [470, 235, 22], [555, 260, 12], [345, 285, 14]].map(([cx, cy, r]) =>
          s("circle", { cx, cy, r, fill: "var(--surface)", stroke: "var(--ac)", "stroke-width": 6 })));
      const board = h("div", { class: "ct-graph-board", "data-cr-chart": "" }, host, counts, preview);
      const el = h("section", { class: "slide ct features ct-graph" }, board, header);
      /** @type {CracktroDeck.Sound & { tourNode?(): void, tourStop?(): void }} */
      const cues = sound;
      const lazy = window.CracktroDeck.lazyEngine("graph", {
        el, wait, steps: STOPS, prewarm: "mount",
        error: message => `The graph viewer is unavailable here (${message}). Serve the deck over http to load it.`,
        mount(base) {
          const inner = /** @type {any} */ (window).CracktroGraph.slide({
            id: "feature-graph",
            group: "features",
            precomputed: new URL("assets/graph/gh-aw-go.layout.cgl", base).href,
            skin: "deck",
            tour: new URL("assets/graph/gh-aw-go.tour.json", base).href,
            embed: true,
            screen: true,
            // Fitted views stay clear of the floating header (in the scaled slide) and the deck dock (in window px).
            inset: (/** @type {DOMRect} */ r) => {
              const b = board.getBoundingClientRect(), s = b.height / (board.offsetHeight || b.height || 1);
              return { top: header.getBoundingClientRect().bottom - r.top + 12 * s, bottom: 64 };
            },
            // Sound cues (silent while the deck is muted): a ping per lit path node, a chime as each stop settles.
            onNode: () => cues?.tourNode?.(),
            onStop: () => cues?.tourStop?.(),
          });
          host.appendChild(inner.el);
          return inner;
        },
      });
      return {
        id: "feature-graph",
        group: "features",
        key: "graph",
        notes:
          "What: The real dependency graph of github/gh-aw's Go code: 1,937 files and 11,120 call dependencies between them, extracted with gopls through Cracktro's language-server client (lsp.md), laid out ahead of time by the vendored MSAGL engine and drawn by Cracktro's own WebGL viewer, each file colored by its package group and marked with an Octicon for its role: a shield for validation, a key for secrets and permissions, a lock for lock files, a checklist for jobs, a package for the compiler, engine marks for Copilot, Claude and Codex code, and a globe for network code; about half the files stay plain. A precompiled tour opens zoomed in on its dense middle with nothing selected and follows one gh aw compile through it in five stops, each selecting its subject, the camera flying along the drawn call paths: main.go's runCompileCmd through the 711-file cli package down to compileWorkflowFile; parsing, where ParseWorkflowFile reads the frontmatter and pkg/parser validates it against the JSON schema; compiling, where CompileWorkflowData in the 839-file workflow package generates the Actions YAML and buildJobs assembles it; the job builders for pre-activation, activation, the agent's main job and safe outputs; and finally compiler.go writing the .lock.yml, which compile_validation.go reads back and lock_validation.go can check for pinned action SHAs. Every hop is a real call edge in the graph. Edges are static call edges, so calls through interfaces or reflection are missing.\nWhy: Big graphs usually become hairballs or stall the browser; a precomputed layout, a worker for anything new, and focus with neighbours keep thousands of nodes readable and responsive on stage.\nWhen: The slide opens zoomed in on the graph's dense middle; press → for each of the five stops and ← to step back, or use the step buttons in the dock once the graph has focus; drag, scroll, search or click a node freely, use Fit to reset, and press f or ⛶ to fill the screen (Escape returns). With sound on (M), each stop chimes as the camera settles and each path node pings as it lights. ⌘/Alt+→ skips to the next slide.",
        el,
        ...lazy,
        stepNav: true,
      };
    },
  });
})();
