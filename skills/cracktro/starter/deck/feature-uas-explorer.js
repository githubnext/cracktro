// A multi-agent run replayed from a Unified Agent Session recording: the UAS explorer (engine/uas-explorer.js) over a
// replay worker (engine/uas.js on engine/sim.js). The engine files load beside runtime.js on first entry, so decks that
// never show this slide never fetch them; the worker is created on enter and closed on leave (CSS in .ct-uas-*).
(() => {
  // The deck rewrites the hash when it opens the slide, before the explorer loads: keep a shared `&uas=` link for it.
  const LINK = (typeof location !== "undefined" && /[#&]uas=([^&]*)/.exec(location.hash)?.[1]) || null;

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
    /* Stack the security lane labels and counts within the fixed SVG gutter. */
    .ct-uas-host svg[aria-label^="Security controls"] > [data-lane] > text:first-of-type { transform: translateY(-9px); }
    .ct-uas-host svg[aria-label^="Security controls"] > [data-lane] > text.mono { transform: translateY(9px); }
    .ct-uas-wait { margin: auto; color: #9198a1; font: 400 26px var(--sans); text-align: center; }
    .ct-uas-wait[hidden] { display: none; }
    .ct-uas .kicker svg { width: 60px; height: 40px; vertical-align: middle; margin-right: 18px; }
  `,
    build: ({ h, s, head, em }) => {
      const wait = h("p", { class: "ct-uas-wait", role: "status" }, "Loading the replay engine…");
      const host = h("div", { class: "ct-uas-host" }, wait);
      const branches = s("svg", { viewBox: "0 0 120 80", "aria-hidden": "true", "data-cr-preview": "visual" },
        s("path", { d: "M12 40H26Q34 40 34 32V18Q34 10 42 10H60M26 40H110M26 40Q34 40 34 48V62Q34 70 42 70H60",
          fill: "none", stroke: "var(--ac)", "stroke-width": 3 }),
        [[12, 40], [60, 10], [60, 40], [60, 70], [110, 40]].map(([cx, cy], i) =>
          s("circle", { cx, cy, r: 9, fill: i === 0 ? "var(--ac)" : "var(--surface)", stroke: "var(--ac)", "stroke-width": 3 })));
      const el = h(
        "section",
        { class: "slide ct features ct-uas" },
        head([branches, h("span", {}, "Features · recorded agent sessions")], ["See ", em("inside"), " a multi-agent run"]),
        h("div", { class: "ct-demo ct-uas-board" }, host)
      );
      const lazy = window.CracktroDeck.lazyEngine("uas", {
        el, wait, steps: STORY.length - 1,
        error: message => `The UAS explorer is unavailable here (${message}). Serve the deck over http to replay the recording.`,
        mount(base) {
          const X = /** @type {any} */ (window).CracktroUASExplorer;
          const inner = X.slide({
            id: "feature-uas-explorer",
            group: "features",
            base,
            model: new URL("uas.js", base).href,
            sources: ["assets/uas/synthetic-fan-out.jsonl"],
            names: ["synthetic fan-out"],
            initial: { tracks: ["sessions", "inference", "context", "cost", "mcp", "security"] },
            story: STORY,
            embed: true,
            link: LINK,
            // The story drives these; the audience still has view tabs, zoom, tracks, playback and full screen (f).
            controls: { split: false, session: false, search: false, filters: false, link: false, summary: false },
          });
          host.appendChild(inner.el);
          // The worker replaces each pane's body asynchronously. Data items carry
          // SVG titles; the cumulative cost curve is a standalone path.
          for (const pane of inner.el.querySelectorAll(".uasx-pane")) {
            const plots = new MutationObserver(() => {
              for (const plot of pane.querySelectorAll("svg[role='group'], svg[role='img']")) {
                const marks = plot.querySelectorAll("g:has(> title), rect:has(> title), path:has(> title), :scope > path");
                if (!marks.length) continue;
                plot.setAttribute("data-cr-chart", "");
                for (const mark of marks) {
                  mark.setAttribute("data-cr-chart-mark", "");
                  mark.classList.add("ct-mark-enter");
                }
              }
            });
            plots.observe(pane, { childList: true });
          }
          return inner;
        },
      });
      return {
        id: "feature-uas-explorer",
        group: "features",
        under: "simulators",
        notes:
          "What: The UAS explorer replaying a synthetic five-agent recording: a branch graph of delegation, then context pressure for a parent and its child, the largest MCP response, cumulative cost and the security interventions. Parsing, indexing and replay run in a micro-simulator worker; every view reads the same logical clock and selection. The recording is a labelled synthetic fixture, not a real run.\nWhy: Agentic execution hides its mechanics; one explorer with several perspectives over the same trace shows who delegated, what the context held, where cost accrued and where controls intervened, without an overloaded dashboard.\nWhen: Press → for each perspective and ← to step back; click, filter or switch views freely, then use Return to story. ⌘/Alt+→ skips to the next slide.",
        el,
        ...lazy,
      };
    },
  });
})();
