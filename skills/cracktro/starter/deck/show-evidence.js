// Each node carries the lines that prove it: a corner button can't say which claim it backs, so the excerpt moves
// onto its node; a click opens it over the held slide and Esc returns to the same node and step
window.CracktroDeck.slide({
  id: "show-evidence",
  css: `
    /* Each node carries the lines that prove it (#show-evidence): a live flow beside one layer per step */
    .ct-ev { display: grid; grid-template-columns: 600px minmax(0, 1fr); gap: 40px; align-items: start; min-height: 0; }
    .ct-ev-flow { position: relative; display: grid; gap: 6px; padding: 22px 30px 16px; transition: opacity .45s ease, filter .45s ease; }
    .ct-flow-svg.ct-ev-svg { height: auto; aspect-ratio: 600 / 500; overflow: visible; }
    .ct-ev-svg .ct-ev-pk { fill: #bfffd1; animation: ct-ev-pk 1.6s ease-in-out infinite; }
    .ct-ev-svg .ct-ev-pk + .ct-ev-pk { animation-delay: -.8s; }
    @keyframes ct-ev-pk { 0% { transform: translateY(0); opacity: 0; } 20%, 80% { opacity: 1; } 100% { transform: translateY(58px); opacity: 0; } }
    .ct-ev-s[data-step="2"] .ct-ev-pk { animation-play-state: paused; }
    .ct-ev-svg :is(.ct-ev-ask, .ct-ev-tie, .ct-ev-ring) { opacity: 0; transition: opacity .45s ease; pointer-events: none; }
    .ct-ev-svg .ct-ev-ask path { fill: none; stroke: #8b949e; stroke-width: 2; stroke-dasharray: 6 8; }
    .ct-ev-svg .ct-ev-ask text { fill: #8b949e; font: 700 30px var(--mono); }
    .ct-ev-svg .ct-ev-tie path { fill: none; stroke: var(--ac); stroke-width: 3; stroke-dasharray: 10 7; }
    .ct-ev-svg .ct-ev-tie .tip { stroke-dasharray: none; stroke-linejoin: round; }
    .ct-ev-svg .ct-ev-ring { fill: none; stroke: var(--ac); stroke-width: 4; }
    .ct-ev-s[data-step="0"] .ct-ev-ask, .ct-ev-s:is([data-step="1"], [data-step="2"]) .ct-ev-tie, .ct-ev-s[data-step="3"] .ct-ev-ring { opacity: 1; }
    .ct-ev-old, .ct-ev-held { position: absolute; top: 16px; right: 20px; padding: 6px 16px; border-radius: 12px; font: 600 20px/1.3 var(--mono); opacity: 0; transition: opacity .45s ease; }
    .ct-ev-old { border: 1px solid #3d444d; background: #151b23; color: #c9d1d9; }
    .ct-ev-held { border: 1px solid var(--ac); color: var(--ac); }
    .ct-ev-s[data-step="0"] .ct-ev-old, .ct-ev-s[data-step="2"] .ct-ev-held { opacity: 1; }
    .ct-ev-s[data-step="2"] .ct-ev-flow { opacity: .5; filter: saturate(.4); }
    .ct-ev-stage { position: relative; min-height: 0; height: 100%; }
    .ct-ev-l { position: absolute; inset: 0 0 auto; display: grid; gap: 24px; align-content: start; opacity: 0; visibility: hidden; transform: translateY(16px);
      transition: opacity .45s ease, transform .45s cubic-bezier(.2,.9,.2,1), visibility 0s .45s; }
    .ct-ev-l[data-s="2"] { transform: translateY(80px); }
    ${[0, 1, 2, 3].map(k => `.ct-ev-s[data-step="${k}"] .ct-ev-l[data-s="${k}"]`).join(", ")} { opacity: 1; visibility: visible; transform: none; transition-delay: 0s; }
    .ct-ev-l .ct-lbl { font: 500 20px/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: #9198a1; }
    .ct-ev-big { margin: 0; font: 600 40px/1.3 var(--sans); color: #c9d1d9; }
    .ct-ev-big b { color: var(--ac); }
    .ct-ev-pills { display: flex; flex-wrap: wrap; gap: 14px; }
    .ct-ev-pills span { padding: 8px 18px; border-radius: 999px; border: 1px solid #3d444d; font-size: 24px; color: #c9d1d9; }
    .ct-ev-pills b { color: var(--ac); font-weight: 600; }
    .ct-ev-panel { display: grid; gap: 12px; padding: 22px 32px 26px; border-radius: 22px; background: #0d1117; border: 1px solid var(--ac); box-shadow: 0 30px 80px -24px #000, 0 0 40px -12px var(--ac); }
    .ct-ev-bar { display: flex; justify-content: space-between; align-items: center; font: 500 19px/1 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: #9198a1; }
    .ct-ev-x { padding: 6px 14px; border: 1px solid #3d444d; border-radius: 10px; color: #f0f6fc; letter-spacing: 0; text-transform: none; }
    .ct-ev-panel h3 { margin: 0; font: 700 36px/1.2 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; }
    .ct-ev-f { margin: 0; font: 400 20px/1.3 var(--mono); color: #9198a1; }
    .ct-ev-code { margin: 0; display: grid; padding: 10px 0; border-radius: 14px; background: #151b23; font: 400 26px/1.6 var(--mono); }
    .ct-ev-code > * { display: grid; grid-template-columns: 52px 34px 1fr; padding: 0 20px; white-space: pre; color: #c9d1d9; background: none; }
    .ct-ev-code i { font-style: normal; color: #6e7681; text-align: right; padding-right: 12px; }
    .ct-ev-code u { text-decoration: none; color: var(--ac); }
    .ct-ev-code mark { background: color-mix(in srgb, var(--ac) 16%, transparent); color: #f0f6fc; box-shadow: inset 4px 0 0 var(--ac); }
    .ct-ev-link { margin: 0; font: 500 22px/1.3 var(--mono); color: var(--ac); }
    .ct-ev-esc { display: flex; align-items: center; gap: 22px; font-size: 36px; color: #c9d1d9; }
    .ct-ev-esc kbd { font-size: 34px; padding: 6px 20px 4px; border-color: var(--ac); }
    .ct-ev-esc b { color: var(--ac); }
    .ct-ev-try { margin: 0; font: 500 28px/1.3 var(--mono); color: var(--ac); }
    @media (prefers-reduced-motion: reduce) { .ct-ev-svg .ct-ev-pk { animation: none; opacity: 0; } .ct-ev-l, .ct-ev-l[data-s="2"], .ct-ev-flow { transition: none; transform: none; } }
  `,
  build: ({ h, kbd, head, em, steps }) => {
    const { aw } = window.CracktroDeck;
    // the agent's excerpt is reused by the panel replica below (inline literal so refresh/evidence.mjs still checks it)
    const ev = { evidence: { kind: "yaml", title: "The agent can only read", file: ".github/workflows/daily-doc-updater.md", first: 8, lines: ["permissions:", "  contents: read", "  issues: read", "  pull-requests: read"], mark: [9, 10, 11], note: "Every permission is read: the agent cannot push, comment or merge on its own.", href: "https://github.com/github/gh-aw/blob/a90f313cb3b88089286d10266355fb09289c3f10/.github/workflows/daily-doc-updater.md?plain=1#L8-L11" } }.evidence;
    const last = ev.first + ev.lines.length - 1,
      sha = /\/blob\/([0-9a-f]{40})\//.exec(ev.href)[1].slice(0, 7);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "ct-flow-svg ct-ev-svg");
    svg.setAttribute("viewBox", "0 0 600 500");
    svg.setAttribute("role", "group");
    svg.setAttribute("aria-label", "Live flow: a schedule starts a read-only agent, which opens a pull request. Each node is a button that opens the workflow lines behind its claim.");
    const claim = (y, sub, text) => `<text class="sub" x="160" y="${y - 14}">${sub}</text><text x="160" y="${y + 24}">${text}</text>`;
    svg.innerHTML = `
        <path class="wire" d="M80 132 V198 M80 302 V368"/>
        <circle class="ct-ev-pk" cx="80" cy="136" r="7"/><circle class="ct-ev-pk" cx="80" cy="306" r="7"/>
        <g class="ct-ev-ask" aria-hidden="true"><path d="M598 4 L420 64 M598 4 L470 236 M598 4 L470 406"/><text x="404" y="78">?</text><text x="454" y="250">?</text><text x="454" y="420">?</text></g>
        <g class="ct-ev-tie" aria-hidden="true"><path d="M380 250 H582"/><path class="tip" d="M570 240 L586 250 L570 260"/></g>
        <circle class="ct-ev-ring" cx="80" cy="250" r="58" aria-hidden="true"/>
        ${aw.box({ x: 80, y: 80, icon: "calendar", cls: "on", evidence: { kind: "yaml", title: "It runs on a schedule", file: ".github/workflows/daily-doc-updater.md", first: 3, lines: ["on:", "  schedule:", "  - cron: daily around 10:00", "  workflow_dispatch: null"], mark: [4, 5], note: "A daily schedule starts each run; workflow_dispatch also allows a manual one.", href: "https://github.com/github/gh-aw/blob/a90f313cb3b88089286d10266355fb09289c3f10/.github/workflows/daily-doc-updater.md?plain=1#L3-L6" } })}
        ${aw.agent({ x: 80, y: 250, engine: "codex", cls: "on", evidence: ev })}
        ${aw.box({ x: 80, y: 420, icon: "pr", cls: "on", evidence: { kind: "yaml", title: "Its pull request asks for review", file: ".github/workflows/daily-doc-updater.md", first: 31, lines: ["    excluded-files:", "    - README.md", "    - docs/src/content/docs/index.mdx", "    reviewers:", "    - copilot", '    title-prefix: "[docs] "'], mark: [34, 35, 36], note: "Each pull request is titled [docs], requests a Copilot review and leaves excluded files alone.", href: "https://github.com/github/gh-aw/blob/a90f313cb3b88089286d10266355fb09289c3f10/.github/workflows/daily-doc-updater.md?plain=1#L31-L36" } })}
        ${claim(80, "WHEN", "Runs daily")}${claim(250, "WHO", "Can only read")}${claim(420, "WHAT SHIPS", "Asks for review")}
      `;
    const layer = (s, ...kids) => h("div", { class: "ct-ev-l", "data-s": String(s) }, ...kids);
    const lbl = text => h("div", { class: "ct-lbl" }, text);
    const stage = h(
      "div",
      { class: "ct-ev-stage" },
      layer(
        0,
        lbl("Slide-level evidence · deprecated"),
        h("pre", { class: "ct-code" }, "return { id, el,\n  ", h("b", {}, "evidence"), ": { … },  ", h("i", {}, "// one button, top right"), "\n}"),
        h("p", { class: "ct-ev-big" }, "Three claims, one corner button.", h("br"), h("b", {}, "Which claim does it prove?"))
      ),
      layer(
        1,
        lbl("On the node it backs"),
        h(
          "pre",
          { class: "ct-code" },
          "aw.agent({ x, y, engine: \"codex\",\n  ",
          h("b", {}, "evidence"),
          ": { kind: \"yaml\",\n    file: \".github/workflows/daily-doc-updater.md\",\n    first: 8, lines: [ ",
          h("i", {}, `…${ev.lines.length} verbatim lines`),
          " ],\n    mark: [9, 10, 11],\n    href: \"…/blob/",
          h("b", {}, `${sha}…`),
          "?plain=1",
          h("b", {}, `#L${ev.first}-L${last}`),
          "\" },\n})"
        ),
        h("div", { class: "ct-ev-pills" }, h("span", {}, h("b", {}, "Bundled"), " opens with no network"), h("span", {}, h("b", {}, "Pinned"), " full commit SHA + line range"))
      ),
      layer(
        2,
        h(
          "div",
          { class: "ct-ev-panel" },
          h("div", { class: "ct-ev-bar" }, h("span", {}, "Evidence · YAML excerpt"), h("span", { class: "ct-ev-x" }, "Close · Esc")),
          h("h3", {}, ev.title),
          h("p", { class: "ct-ev-f" }, `${ev.file} · lines ${ev.first}–${last}`),
          h(
            "pre",
            { class: "ct-ev-code" },
            ev.lines.map((text, i) => {
              const n = ev.first + i,
                on = ev.mark.includes(n);
              return h(on ? "mark" : "span", {}, h("i", {}, String(n)), h("u", {}, on ? "▶" : ""), text);
            })
          ),
          h("p", { class: "ct-ev-link" }, `View lines ${ev.first}–${last} at commit ${sha} ↗`)
        )
      ),
      layer(
        3,
        h("div", { class: "ct-ev-esc" }, kbd("Esc"), h("span", {}, "Focus lands back on ", h("b", {}, "the agent"), ".")),
        h("p", { class: "ct-ev-big" }, "Same node, same step: the flow resumes from the frame it held."),
        h("p", { class: "ct-ev-try" }, "Every node here is live. Click one.")
      )
    );
    const board = h(
      "div",
      { class: "ct-ev", role: "group" },
      h("div", { class: "ct-demo ct-ev-flow" }, h("div", { class: "ct-demo-label" }, "Live · click a node"), h("span", { class: "ct-ev-old", "aria-hidden": "true" }, "Show evidence"), h("span", { class: "ct-ev-held", "aria-hidden": "true" }, "❚❚ held"), svg),
      stage
    );
    const el = h(
      "section",
      { class: "slide ct build ct-ev-s" },
      head("Build · evidence", ["Each node carries ", em("the lines that prove it")], "Press → to move the proof from the corner onto its claim, then open it."),
      board
    );
    const aria = [
      "Three claims on a flow: runs daily, can only read, asks for review. A single deprecated Show evidence button sits in the slide's corner and cannot say which claim it proves.",
      `The proof moves onto the agent node: aw.agent takes an evidence config that bundles ${ev.lines.length} verbatim lines of daily-doc-updater.md and links lines ${ev.first} to ${last} at commit ${sha}.`,
      `Peak: clicking the agent opens the Show evidence panel over the slide. Lines ${ev.mark.join(", ")} are highlighted, the link lands on lines ${ev.first} to ${last} at commit ${sha}, and the slide behind it holds still.`,
      "Esc closes the panel; focus returns to the agent node and the flow resumes on the same step. Every node is live: click one to open its own excerpt.",
    ];
    const st = steps(el, 3);
    const paint = () => board.setAttribute("aria-label", aria[Number(el.dataset.step)]);
    paint();
    return {
      id: "show-evidence",
      group: "build",
      notes:
        "What: A live flow whose nodes each carry an evidence config: a few verbatim lines of gh-aw's daily-doc-updater.md bundled in the deck and pinned to a commit. The steps move the proof from a slide-level corner button onto the agent node, open its panel, then close it with Esc. Click any node, or tab to it and press Enter, to open the real panel.\nWhy: A corner button cannot say which claim it backs; on the node, each claim carries its own proof. Readers inspect the exact lines without a network request, and the slide's clock and animations hold while the panel is open, so Esc returns to the same node and step.\nWhen: Pass evidence to the aw.agent, person or aw.box that represents the source whenever a slide makes a verifiable claim; use CracktroDeck.evidence(cfg) beside the claim only when no node represents it. The slide-level evidence field is deprecated.",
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
