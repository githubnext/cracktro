// Agents propose, a person decides: work fans out to three agents, rejoins at a maintainer and ends with a decision (CSS in .ct-flow-*).
window.CracktroDeck.slide({
  id: "feature-sound-and-skins",
  css: `
    [data-cr-reframe] .ct-flow-svg .cr-reveal-future { opacity: 1; }
  `,
  build: ({ h, s, head, em, steps, preview }) => {
    // CracktroDeck.aw draws agentic workflow nodes: engine discs (aw.agent) and mascot people (aw.maintainer).
    const { aw } = window.CracktroDeck;
    /** @type {{ y: number, engine: CracktroDeck.Engine, task: string, result: string, decision: string, back?: boolean }[]} */
    const rows = [
      { y: 122, engine: "copilot", task: "Investigate the issue", result: "FINDINGS", decision: "✓ Accept findings" },
      { y: 272, engine: "claude", task: "Draft a fix", result: "PULL REQUEST", decision: "✓ Merge the fix" },
      { y: 422, engine: "codex", task: "Update the docs", result: "DOCS DRAFT", decision: "↩ Ask for changes", back: true },
    ];
    // Columns: trigger (x 0-300), agents (340-1100), review (1140-1640); rows share y with the packets' --dy offsets.
    const svg = s("svg", { class: "ct-flow-svg", viewBox: "0 0 1640 520", role: "img" },
      s("defs", {},
        s("marker", { id: "ctFlowArrow", viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto" },
          s("path", { d: "M0 0L10 5L0 10z", fill: "#e3b341" })
        )
      ),
      s("rect", { class: "lane", x: 0, y: 0, width: 300, height: 520, rx: 18 }),
      s("rect", { class: "lane", x: 340, y: 0, width: 760, height: 520, rx: 18 }),
      s("rect", { class: "lane", x: 1140, y: 0, width: 500, height: 520, rx: 18 }),
      s("text", { class: "label", x: 28, y: 38 }, "01 / TRIGGER"),
      s("text", { class: "label", x: 368, y: 38 }, "02 / AGENTS"),
      s("text", { class: "label", x: 1168, y: 38 }, "03 / REVIEW"),
      s("rect", { class: "node", x: 30, y: 224, width: 240, height: 96, rx: 16 }),
      s("text", { x: 56, y: 264 }, "Schedule"),
      s("text", { class: "sub", x: 56, y: 296 }, "starts one run"),
      s("g", { "data-step": 1 },
        s("path", { class: "wire", d: "M270 272 H320 M320 122 V422 M320 122 H380 M320 272 H380 M320 422 H380" }),
        rows.map(r => [
          s("rect", { class: "node", x: 380, y: r.y - 40, width: 620, height: 80, rx: 16 }),
          aw.agent({ x: 428, y: r.y, engine: r.engine, cls: "on" }),
          s("text", { x: 480, y: r.y + 9 }, r.task)
        ])
      ),
      s("g", { "data-step": 2 },
        s("path", { class: "wire", d: "M1000 122 H1060 V422 H1000 M1000 272 H1196" }),
        rows.map(r => [
          s("rect", { class: "chip", x: 790, y: r.y - 24, width: 190, height: 48, rx: 12 }),
          s("text", { class: "chip-t", x: 885, y: r.y + 6, "text-anchor": "middle" }, r.result)
        ])
      ),
      s("g", { "data-step": 3 },
        s("circle", { class: "halo", cx: 1230, cy: 272, r: 46 }),
        aw.maintainer({ x: 1230, y: 272, w: 0, cls: "on" }),
        s("text", { class: "who", x: 1226, y: 212, "text-anchor": "middle" }, "MAINTAINER"),
        s("path", { class: "wire peak", d: "M1264 272 H1340 M1312 122 V422 M1312 122 H1340 M1312 422 H1340" }),
        rows.map(r => [
          s("rect", { class: `decide${r.back ? " back" : ""}`, x: 1340, y: r.y - 30, width: 270, height: 60, rx: 14 }),
          s("text", { x: 1362, y: r.y + 9 }, r.decision)
        ])
      ),
      s("g", { "data-step": 4 },
        s("path", { class: "return", d: "M1475 452 V500 H690 V468", "marker-end": "url(#ctFlowArrow)" }),
        s("text", { class: "return-t", x: 960, y: 490, "text-anchor": "middle" }, "back for another pass")
      ),
      s("g", { "aria-hidden": "true" },
        rows.map(r => s("circle", { class: "packet out", cx: 270, cy: 272, r: 11, style: `--dy: ${r.y - 272}px` })),
        rows.map(r => s("circle", { class: "packet in", cx: 1000, cy: r.y, r: 11, style: `--dy: ${272 - r.y}px` }))
      )
    );
    const aria = [
      "Illustrative swimlane: a schedule starts one run; three agent lanes and a maintainer wait to the right.",
      "The run fans out to three agents: one investigates the issue, one drafts a fix, one updates the docs.",
      "Each agent returns a result (findings, a pull request, a docs draft) and all three paths rejoin at one maintainer.",
      "The maintainer decides each result: accept the findings, merge the fix, ask for changes on the docs.",
      "The docs draft goes back to its agent for another pass; nothing ships without the maintainer's decision.",
    ];
    const el = h(
      "section",
      { class: "slide ct features" },
      head("Features · animated flow", ["Agents propose, ", em("a person decides")], "An illustrative run; press → to follow the work."),
      h("div", { class: "ct-demo ct-flow-board" }, h("div", { class: "ct-demo-label" }, "Illustrative · one scheduled run"),
        preview(svg, "visual", undefined, [.20, 0, .48, 1]))
    );
    const paint = () => svg.setAttribute("aria-label", aria[Number(el.dataset.step)]);
    const st = steps(el, 4, { onStep: paint });
    return {
      id: "feature-sound-and-skins",
      group: "features",
      techno: .2,
      notes:
        "What: An illustrative scheduled run fans out to three agents (research, a fix, the docs), their results rejoin at one maintainer, and the maintainer decides each one: accept, merge or ask for changes. Packets move only on the step that introduces their path. The lanes borrow the swimlane style of the gh-aw deck's event-driven hand-offs.\nWhy: A moving signal draws the eye across a branching flow one hand-off at a time, so the build lands on the human decision instead of showing every path at once.\nWhen: Press → for the fan-out, the return and the decision; with reduced motion the packets stay hidden and the labelled paths carry the flow. Then continue to the interactive scene.",
      el,
      enter(dir) {
        st.enter(dir);
      },
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
