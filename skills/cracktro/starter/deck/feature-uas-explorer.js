// A multi-agent run replayed from a Unified Agent Session recording: the UAS explorer (engine/uas-explorer.js) over a
// replay worker (engine/uas.js on engine/sim.js). The engine files load beside runtime.js on first entry, so decks that
// never show this slide never fetch them; the worker is created on enter and closed on leave (CSS in .ct-uas-*).
(() => {
  const SELF = /** @type {HTMLScriptElement | null} */ (typeof document !== "undefined" && document.currentScript) || null;
  // Slides live in deck/<id>.js; runtime.js and the engine files sit one level up.
  const base = () => new URL("../", SELF?.src || location.href).href;
  const ENGINE = ["sim.js", "uas.js", "uas-explorer.js", "uas-modules.js"];
  const GLOBALS = { "sim.js": "CracktroSim", "uas.js": "CracktroUAS", "uas-explorer.js": "CracktroUASExplorer", "uas-modules.js": "CracktroUASModules" };
  // The deck rewrites the hash when it opens the slide, before the explorer loads: keep a shared `&uas=` link for it.
  const LINK = (typeof location !== "undefined" && /[#&]uas=([^&]*)/.exec(location.hash)?.[1]) || null;
  let loading = /** @type {Promise<void> | null} */ (null);
  const script = (/** @type {string} */ file) =>
    new Promise((ok, no) => {
      if (/** @type {any} */ (window)[GLOBALS[file]]) return ok(undefined);
      const s = document.createElement("script");
      s.src = new URL(file, base()).href;
      s.onload = () => ok(undefined);
      s.onerror = () => no(new Error(`could not load ${file}`));
      document.head.appendChild(s);
    });
  // In order: each file reads the previous one's global when it runs.
  const load = () => (loading ||= ENGINE.reduce((p, f) => p.then(() => script(f)), Promise.resolve()).catch(e => ((loading = null), Promise.reject(e))));

  // The guided story: each press moves the same explorer (and the same replay worker) to the next perspective.
  const STORY = [
    { mode: "branches", layout: "git", time: "end", caption: "Five agents: main fans out to three subagents, and the researcher delegates once more." },
    { mode: "context", session: { label: "researcher" }, compare: [{ label: "main" }, { label: "researcher" }], time: "end", caption: "Context pressure, parent beside child: main compacts and resets; the researcher stays small." },
    { mode: "mcp", session: null, select: { from: "tools", sort: "result.chars", desc: true }, caption: "One web search returned the largest response: characters, measured before redaction, not tokens." },
    { mode: "economics", select: { from: "calls", sort: "cost.value", desc: true }, caption: "Cost accumulates in main: the starred step is the most expensive inference call." },
    { mode: "security", select: null, time: "end", caption: "Where controls intervened: a blocked host, a guard on push_files, a model policy and a failed safe output." },
  ];

  window.CracktroDeck.slide({
    id: "feature-uas-explorer",
    css: `
    /* A multi-agent run, replayed (#feature-uas-explorer): a compact header so the explorer's graph gets the slide. */
    .ct.ct-uas { padding: 64px 80px 72px; gap: 22px; }
    .ct.ct-uas .cr-head h2 { font-size: 56px; }
    .ct-uas-board { display: grid; min-height: 0; padding: 16px 26px 14px; border-color: #30363d; }
    .ct-uas-host { position: relative; min-height: 0; }
    .ct-uas-host > .uasx-embed { height: 100%; }
    .ct-uas-host .uasx { font-size: 18px; }
    .ct-uas-host .uasx :is(button, select, input) { font-size: 16px; min-height: 32px; }
    .ct-uas-host .uasx-caption { font-size: 24px; }
    .ct-uas-wait { margin: auto; color: #9198a1; font: 400 26px var(--sans); text-align: center; }
    .ct-uas-wait[hidden] { display: none; }
  `,
    build: ({ h, head, em }) => {
      const wait = h("p", { class: "ct-uas-wait", role: "status" }, "Loading the replay engine…");
      const host = h("div", { class: "ct-uas-host" }, wait);
      const el = h(
        "section",
        { class: "slide ct features ct-uas" },
        head("Features · recorded agent sessions", ["See ", em("inside"), " a multi-agent run"]),
        h("div", { class: "ct-demo ct-uas-board" }, host)
      );
      /** @type {any} */
      let inner = null;
      let active = false;
      const start = async () => {
        try {
          await load();
        } catch (e) {
          wait.textContent = `The UAS explorer is unavailable here (${/** @type {Error} */ (e).message}). Serve the deck over http to replay the recording.`;
          return;
        }
        if (!inner) {
          const X = /** @type {any} */ (window).CracktroUASExplorer;
          inner = X.slide({
            id: "feature-uas-explorer",
            group: "features",
            base: base(),
            model: new URL("uas.js", base()).href,
            sources: ["assets/uas/synthetic-fan-out.jsonl"],
            names: ["synthetic fan-out"],
            initial: { tracks: ["sessions", "inference", "context", "cost", "mcp", "security"] },
            story: STORY,
            embed: true,
            link: LINK,
            // The story drives these; the audience still has view tabs, zoom, tracks, playback and full screen (f).
            controls: { split: false, session: false, search: false, filters: false, link: false, summary: false },
          });
          wait.hidden = true;
          host.appendChild(inner.el);
        }
        if (active) inner.enter();
      };
      return {
        id: "feature-uas-explorer",
        group: "features",
        under: "simulators",
        notes:
          "What: The UAS explorer replaying a synthetic five-agent recording: a branch graph of delegation, then context pressure for a parent and its child, the largest MCP response, cumulative cost and the security interventions. Parsing, indexing and replay run in a micro-simulator worker; every view reads the same logical clock and selection. The recording is a labelled synthetic fixture, not a real run.\nWhy: Agentic execution hides its mechanics; one explorer with several perspectives over the same trace shows who delegated, what the context held, where cost accrued and where controls intervened, without an overloaded dashboard.\nWhen: Press → for each perspective and ← to step back; click, filter or switch views freely, then use Return to story. ⌘/Alt+→ skips to the next slide.",
        el,
        enter() {
          active = true;
          start();
        },
        leave() {
          active = false;
          inner?.leave();
        },
        steps: () => (inner?.steps ? inner.steps() : [0, STORY.length - 1]),
        onNext: () => (inner ? inner.onNext() : false),
        onPrev: () => (inner ? inner.onPrev() : false),
        describe: () => inner?.describe?.(),
      };
    },
  });
})();
