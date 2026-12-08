// A person writes the agent's limits first: a workflow file fills with the lines that pick the agent, keep it
// read-only and route its writes, then hands a pull request to a person; every node opens its line (CSS in .ct-tt-*).
window.CracktroDeck.slide({
  id: "feature-tooltips",
  css: `
    .ct-tt .ct-flow-svg .ct-tt-file { fill: #0d1117; stroke: #3d444d; stroke-width: 2; transition: stroke .45s ease; }
    .ct-tt .ct-flow-svg .ct-tt-bar { fill: #151b23; }
    .ct-tt .ct-flow-svg .ct-tt-name { fill: #9198a1; font: 500 19px var(--mono); }
    .ct-tt[data-step="3"] .ct-flow-svg .ct-tt-file, .ct-tt[data-step="4"] .ct-flow-svg .ct-tt-file { stroke: var(--ac); }
    .ct-tt .ct-flow-svg .ct-tt-ln rect { fill: #151b23; stroke: #30363d; stroke-width: 1.5; }
    .ct-tt .ct-flow-svg .ct-tt-ln text { font: 400 20px var(--mono); fill: #e6edf3; }
    .ct-tt .ct-flow-svg .ct-tt-ln .n { fill: #6e7681; text-anchor: end; }
    .ct-tt .ct-flow-svg .ct-tt-ln.peak rect { stroke: var(--ac); }
    .ct-tt .ct-flow-svg .ct-tt-tie { fill: none; stroke: #9198a1; stroke-width: 2; stroke-dasharray: 6 6; }
    .ct-tt .ct-flow-svg .ct-tt-note { fill: var(--ac); font: 600 22px var(--sans); }
    @media (prefers-reduced-motion: reduce) { .ct-tt .ct-flow-svg .ct-tt-file { transition: none; } }
  `,
  build: ({ h, head, em, steps }) => {
    // Nodes with `tooltip: { title, text }` open a short explanation in the Show evidence panel; nodes with an `evidence`
    // config open the bundled workflow lines they stand for. Both are buttons: click, Enter or Space; Esc closes.
    const { aw } = window.CracktroDeck;
    const FILE = ".github/workflows/daily-doc-updater.md";
    const SRC = "https://github.com/github/gh-aw/blob/a90f313cb3b88089286d10266355fb09289c3f10/.github/workflows/daily-doc-updater.md?plain=1";
    // A line chip: verbatim source lines with their line numbers, drawn as a slice of the file.
    const lines = (x, y, first, rows, cls = "") =>
      `<g class="ct-tt-ln${cls ? " " + cls : ""}"><rect x="${x}" y="${y}" width="${Math.max(...rows.map(r => r.length)) * 12.2 + 78}" height="${rows.length * 30 + 18}" rx="10"/>` +
      rows.map((r, i) => `<text class="n" x="${x + 40}" y="${y + 33 + i * 30}">${first + i}</text><text x="${x + 56}" y="${y + 33 + i * 30}">${r.replace(/^ +/, s => "\u00a0".repeat(s.length))}</text>`).join("") +
      "</g>";
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "ct-flow-svg");
    svg.setAttribute("viewBox", "0 0 1640 500");
    // a group, not an image, so screen readers still reach the node buttons inside
    svg.setAttribute("role", "group");
    // Columns: developer (x 100), the workflow file (300-1330, its right edge is where work leaves), maintainer (1530).
    svg.innerHTML = `
        <defs><marker id="ctTtArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#3fb950"/></marker></defs>
        <path class="ct-tt-file" d="M300 40 H1290 L1330 80 V470 H300 Z"/>
        <path class="ct-tt-bar" d="M301 41 H1289 L1329 81 V96 H301 Z"/>
        <text class="ct-tt-name" x="328" y="76" aria-hidden="true">${FILE}</text>
        ${aw.developer({ x: 100, y: 300, w: 0, cls: "on", tooltip: { title: "Developer", text: "The person with the problem. They write the workflow: a Markdown file that says when the agent runs, what it should do and what it may write." } })}
        <text class="who" x="100" y="240" text-anchor="middle" aria-hidden="true">DEVELOPER</text>
        <text class="sub" x="100" y="372" text-anchor="middle" aria-hidden="true">writes the file</text>
        <path class="wire" d="M136 300 H296" marker-end="url(#ctTtArrow)"/>
        <g data-step="1">
          ${aw.agent({ x: 600, y: 300, engine: "codex", cls: "on", evidence: { kind: "yaml", title: "The file names the agent", file: FILE, first: 41, lines: ["engine:", "  id: codex", "  model-provider: github"], mark: [41, 42], note: "The developer picks the engine; the agent that runs is the one these lines name.", href: `${SRC}#L41-L43` } })}
          ${lines(520, 360, 41, ["engine:", "  id: codex"])}
        </g>
        <g data-step="2">
          ${aw.box({ x: 600, y: 170, icon: "lock", cls: "on", evidence: { kind: "yaml", title: "The agent can only read", file: FILE, first: 8, lines: ["permissions:", "  contents: read", "  issues: read", "  pull-requests: read"], mark: [9, 10, 11], note: "Every permission the agent's job gets is read; it cannot push, comment or merge by itself.", href: `${SRC}#L8-L11` } })}
          <path class="ct-tt-tie" d="M600 206 V264" aria-hidden="true"/>
          ${lines(668, 132, 8, ["permissions:", "  contents: read"])}
        </g>
        <g data-step="3">
          <path class="wire peak" d="M636 300 H1290" marker-end="url(#ctTtArrow)"/>
          ${aw.box({ x: 1330, y: 300, icon: "pr", cls: "on", evidence: { kind: "yaml", title: "Its writes leave as a pull request", file: FILE, first: 23, lines: ["safe-outputs:", "  create-pull-request:", "    auto-merge: true", "    expires: 1d", "    labels:", "    - documentation", "    - automation", "    protected-files: fallback-to-issue"], mark: [23, 24], note: "The agent holds no write token; a separate job turns its output into the labelled pull request these lines allow.", href: `${SRC}#L23-L30` } })}
          ${lines(930, 352, 23, ["safe-outputs:", "  create-pull-request:"], "peak")}
          <text class="ct-tt-note" x="1270" y="250" text-anchor="end" aria-hidden="true">every write goes through safe-outputs</text>
        </g>
        <g data-step="4">
          <path class="wire" d="M1370 300 H1490" marker-end="url(#ctTtArrow)"/>
          ${aw.maintainer({ x: 1530, y: 300, w: 0, cls: "on", tooltip: { title: "Maintainer", text: "The person outside the file. The repository and its merge rules are theirs: they can review the diff, ask the agent for changes or close the pull request." } })}
          <text class="who" x="1530" y="240" text-anchor="middle" aria-hidden="true">MAINTAINER</text>
          <text class="sub" x="1530" y="372" text-anchor="middle" aria-hidden="true">owns the repo</text>
        </g>
      `;
    const aria = [
      "Illustrative flow: a developer writes an empty workflow file, daily-doc-updater.md.",
      "Inside the file, lines 41 and 42, engine: id: codex, name the agent that runs.",
      "Lines 8 and 9, permissions: contents: read, lock the agent to reading the repository.",
      "Lines 23 and 24, safe-outputs: create-pull-request: every write leaves the file's bounds through safe outputs, here as a pull request.",
      "The pull request reaches a maintainer outside the file, who owns the repository. Each node opens its own explanation or workflow lines.",
    ];
    const el = h(
      "section",
      { class: "slide ct features ct-tt" },
      head("Features · tooltips", ["A person ", em("writes"), " the agent's limits first"], "Each node opens its workflow line: check the limit, don't trust the agent."),
      h("div", { class: "ct-demo ct-flow-board" }, h("div", { class: "ct-demo-label" }, "Illustrative flow · real gh-aw workflow lines"), svg)
    );
    const st = steps(el, 4);
    const paint = () => svg.setAttribute("aria-label", aria[Number(el.dataset.step)]);
    paint();
    return {
      id: "feature-tooltips",
      group: "features",
      notes:
        "What: An illustrative flow around one real gh-aw workflow file, daily-doc-updater.md at a pinned commit. Steps fill the file with the lines that bound its agent: the engine (41-42), read-only permissions (8-9) and safe-outputs (23-24), where the pull request sits on the file's edge; last, the pull request reaches a maintainer outside the file. The people carry tooltip: { title, text } and open a short explanation; the agent, the lock and the pull request carry an evidence config and open the Show evidence panel with the verbatim lines.\nWhy: Tooltips and node evidence let a reader browsing alone check each limit where it applies, instead of trusting a summary; the panel holds the slide still while it is open.\nWhen: Press → through the three lines and pause on the pull request at the file's edge; click it, then press Esc to close the panel and return focus to the node.",
      el,
      enter(dir) {
        st.enter(CracktroDeck.reducedMotion() ? -1 : dir);
        paint();
      },
      steps: st.steps,
      onNext() {
        const moved = st.onNext();
        paint();
        return moved;
      },
      onPrev() {
        const moved = st.onPrev();
        paint();
        return moved;
      },
    };
  },
});
