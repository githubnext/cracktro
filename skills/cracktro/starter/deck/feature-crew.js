// Agents join the crew: aw.crew groups arrive one per step; work rings and their legend colour in last (CSS in .ct-crw-*).
window.CracktroDeck.slide({
  id: "feature-crew",
  css: `
    .ct-crew-board { display: grid; grid-template-rows: auto 1fr auto; gap: 26px; padding: 24px 34px 26px; }
    .ct-crw [data-g], .ct-crw .cw-key { --cr-tween: filter .6s ease; }
    .ct-crw:is([data-step="0"]) [data-g="1"], .ct-crw:is([data-step="0"], [data-step="1"]) [data-g="2"], .ct-crw:not([data-step="3"]) .cw-key { filter: opacity(0) blur(6px); pointer-events: none; }
    .ct-crw[data-step="2"] [data-g="2"] .cw-host { box-shadow: 0 0 0 2px var(--ac), 0 0 26px -4px var(--ac); }
    .ct-crw[data-cr-reframe] .cw-b[data-g="2"] { filter: none; transform: none !important; }
    .ct-crw-note { margin: 0; font: 600 30px/1.2 var(--sans); color: #c9d1d9; }
    .ct-crw-note b { color: var(--ac); font-weight: 700; }
    .ct-crw-note > span { display: none; }
    ${[0, 1, 2, 3].map(k => `.ct-crw[data-step="${k}"] .ct-crw-note > [data-s="${k}"]`).join(", ")} { display: inline; }
    @media (prefers-reduced-motion: reduce) { .ct-crw [data-g], .ct-crw .cw-key { --cr-tween: none; } }
  `,
  build: ({ h, head, em, steps, preview }) => {
    const { aw } = window.CracktroDeck;
    const RING = { code: "#4493f8", docs: "#d2a8ff", reviews: "#ffa657" };
    /** @type {CracktroDeck.AwCrewGroup[]} */
    const groups = [
      { name: "Maintainers", color: "#4493f8", members: [{ mascot: "mona", role: "maintainer", weight: 3, colors: [RING.code, RING.reviews] }] },
      { name: "Community", color: "#ffa657", members: [{ mascot: "ducky", role: "contributor", weight: 2, colors: [RING.docs, RING.code] }] },
      {
        name: "Agents",
        color: "#d2a8ff",
        host: { mascot: "mona", role: "maintainer" },
        hostLabel: "Directed by",
        cols: 3,
        members: [
          { engine: "copilot", role: "coding agent", weight: 3, colors: [RING.code, RING.docs] },
          { engine: "claude", role: "engine", weight: 2, colors: [RING.code] },
          { engine: "codex", role: "engine", weight: 2, colors: [RING.reviews] },
        ],
      },
    ];
    const crew = aw.crew({ width: 1570, height: 500, legend: Object.entries(RING).map(([label, color]) => ({ label, color })), groups });
    // aw.crew appends each group's box before its bubbles: tag both with the group index so a step can reveal them.
    let g = -1;
    const bubbles = [];
    for (const kid of crew.el.children) {
      if (kid.classList.contains("cw-box")) g++;
      if (g < 0 || !(kid instanceof HTMLElement)) continue;
      kid.dataset.g = String(g);
      if (kid.classList.contains("cw-b")) bubbles.push({ el: kid, work: kid.style.getPropertyValue("--ring"), c: groups[g].color });
    }
    crew.el.setAttribute("role", "img");
    const agents = crew.el.querySelectorAll('.cw-b[data-g="2"] .cw-face');
    agents.forEach((face, i) => {
      if (face instanceof HTMLElement) preview(face, "visual", [.035 + i * .32, .34, .29, .58]);
    });
    const beats = [
      ["One maintainer: ", h("b", {}, "1 person"), "."],
      ["The community joins: ", h("b", {}, "2 people"), "."],
      ["Three agents join, directed by Mona: ", h("b", {}, "2 people + 3 agents"), "; nobody leaves."],
      ["Code, docs and reviews: ", h("b", {}, "each keeps a person"), " beside an agent."],
    ];
    const note = h("p", { class: "ct-crw-note", "aria-hidden": "true" }, beats.map((beat, i) => h("span", { "data-s": String(i) }, ...beat)));
    const aria = [
      "Illustrative crew: one maintainer, Mona.",
      "Illustrative crew: the maintainer Mona and the community contributor Ducky.",
      "Illustrative crew: Mona and Ducky stay; three agents, Copilot, Claude and Codex, join in a group directed by Mona.",
      "Illustrative crew with work rings: code is worked on by Mona, Ducky, Copilot and Claude; docs by Ducky and Copilot; reviews by Mona and Codex. Each kind of work keeps a person beside an agent.",
    ];
    const el = h(
      "section",
      { class: "slide ct features ct-crw" },
      head("Features · teams", ["Agents join the crew; ", em("nobody leaves")]),
      h("div", { class: "ct-demo ct-crew-board" }, h("div", { class: "ct-demo-label" }, "Illustrative · who builds it"), crew.el, note)
    );
    const paint = () => {
      const step = Number(el.dataset.step);
      for (const b of bubbles) b.el.style.setProperty("--ring", step >= 3 ? b.work : `conic-gradient(${b.c}, transparent 70%, ${b.c})`);
      crew.el.setAttribute("aria-label", aria[step]);
    };
    const st = steps(el, 3, { onStep: paint });
    return {
      id: "feature-crew",
      group: "features",
      notes:
        "What: An illustrative crew drawn with aw.crew fills in one group per step: a maintainer, a community contributor, then three agents the maintainer directs. Last, the rings colour by work: code, docs and reviews each keep a person beside an agent. Bubble sizes are synthetic, not measured shares.\nWhy: Agents join the team as contributors whose work people review; they do not replace the people.\nWhen: Press → as each group joins and pause on the agents; move the pointer through the bubbles to scatter them. People are the Mona and Ducky mascots unless the deck layout opts into people: github.",
      el,
      enter(dir) {
        crew.reset?.();
        st.enter(dir);
      },
      graph: { signals: { "crew-ms": "t * 1000" } },
      tick(_, frame) {
        crew.tick?.(frame.values["--crew-ms"]);
      },
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
