// Click a node to explain it
window.CracktroDeck.slide({
  id: "feature-tooltips",
  build: ({ h, head, em }) => {
    // tooltip: { title, text } turns an aw node into a button that opens the Show evidence panel explaining the concept;
    // an `evidence` config attaches a bundled source excerpt to the node it backs and opens it in the same panel.
    const { aw } = window.CracktroDeck;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "ct-flow-svg");
    svg.setAttribute("viewBox", "0 0 1400 470");
    // a group, not an image, so screen readers still reach the node buttons inside
    svg.setAttribute("role", "group");
    svg.setAttribute("aria-label", "Flow: a developer writes a workflow, its agent opens a pull request, a maintainer reviews it. The people open an explanation; the agent and the pull request open the workflow source behind them.");
    svg.innerHTML = `
        <rect class="lane" x="0" y="0" width="1400" height="470" rx="18"/>
        <text class="label" x="28" y="42">CLICK OR TAB TO A NODE</text>
        <path class="wire" d="M340 235 H460 M760 235 H880 M980 235 H1100"/>
        ${aw.developer({ x: 110, y: 235, w: 220, cls: "on", tooltip: { title: "Developer", text: "The person with the problem. They write a workflow: a Markdown file that says when the agent runs, what it should do and what it may write." } })}
        ${aw.agent({ x: 500, y: 235, w: 250, engine: "codex", cls: "on", evidence: { kind: "yaml", title: "The agent behind the workflow", file: ".github/workflows/daily-doc-updater.md", first: 41, lines: ["engine:", "  id: codex", "  model-provider: github"], mark: [42], note: "The workflow names its engine; the agent reads the repository and works in a sandbox.", href: "https://github.com/github/gh-aw/blob/a90f313cb3b88089286d10266355fb09289c3f10/.github/workflows/daily-doc-updater.md?plain=1#L41-L43" } })}
        ${aw.box({ x: 930, y: 235, icon: "pr", cls: "on", evidence: { kind: "yaml", title: "Its only write is a pull request", file: ".github/workflows/daily-doc-updater.md", first: 23, lines: ["safe-outputs:", "  create-pull-request:", "    auto-merge: true", "    expires: 1d", "    labels:", "    - documentation", "    - automation", "    protected-files: fallback-to-issue"], mark: [23, 24], note: "The agent has no write token; the workflow turns its output into a labelled pull request.", href: "https://github.com/github/gh-aw/blob/a90f313cb3b88089286d10266355fb09289c3f10/.github/workflows/daily-doc-updater.md?plain=1#L23-L30" } })}
        ${aw.maintainer({ x: 1140, y: 235, w: 220, cls: "on", tooltip: { title: "Maintainer", text: "The human decision. They review the diff, ask the agent for changes in comments, and choose whether to merge." } })}
        <text class="sub" x="76" y="330">WHO ASKS</text><text class="sub" x="466" y="330">WHO WORKS</text><text class="sub" x="874" y="330">WHAT SHIPS</text><text class="sub" x="1106" y="330">WHO DECIDES</text>
      `;
    return {
      id: "feature-tooltips",
      group: "features",
      notes:
        "What: Each node in this flow is a button. The developer and maintainer carry tooltip: { title, text } and open a short explanation; the agent and the pull request carry an evidence config and open the Show evidence panel with the gh-aw workflow lines behind them. Hover or focus lights a halo around the node.\nWhy: Evidence sits on the node it backs instead of a slide-wide button, so viewers browsing on their own can check each claim in context; the same panel slides up for both, and the slide's animation holds while it is open.\nWhen: Click the pull request, then press Esc to close the panel and return focus to the node.",
      el: h(
        "section",
        { class: "slide ct features" },
        head("Features · tooltips", ["Click a node to ", em("explain"), " it"], "People open a short explanation; the agent and its pull request open the workflow source behind them."),
        h("div", { class: "ct-demo ct-flow-board" }, h("div", { class: "ct-demo-label" }, "Click any node"), svg)
      ),
    };
  },
});
