// Features: illustrative scenes inspired by the gh-aw deck's diagrams and simulations.
// Three checks wrap every workflow run: layers appear one per step, then a packet crosses all three (CSS in .ct-ly-*).
window.CracktroDeck.slide({
  id: "feature-stage",
  css: `
    /* Three checks wrap every run (#feature-stage): each layer lights as one illustrative packet crosses it. */
    .ct-ly-board { position: relative; display: grid; grid-template-rows: minmax(0, 1fr) auto; gap: 4px; padding: 22px 34px 20px; }
    .ct-ly-board > .ct-demo-label { position: absolute; top: 22px; left: 34px; }
    .ct-ly-svg { width: 100%; height: 100%; min-height: 0; }
    .ct-ly-svg text { font: 400 23px var(--sans); fill: #c9d1d9; }
    .ct-ly-svg .nm { font: 700 25px var(--mono); letter-spacing: .06em; fill: var(--ac); }
    .ct-ly-svg .chip { fill: #151b23; stroke: #3d444d; stroke-width: 2; }
    .ct-ly-svg .chip-t { font: 600 22px var(--mono); letter-spacing: .06em; fill: #e6edf3; }
    .ct-ly-svg .wire { fill: none; stroke: #3d444d; stroke-width: 3; }
    .ct-ly-svg .lead { fill: none; stroke: #6e7681; stroke-width: 2; stroke-dasharray: 3 6; }
    .ct-ly-svg .ring { fill: none; stroke: color-mix(in srgb, var(--ac) 50%, #30363d); stroke-width: 6; }
    .ct-ly-svg .ring.tok { stroke-dasharray: 16 10; }
    [data-cr-reframe] .ct-ly-svg .cr-reveal-future { opacity: 1; }
    [data-cr-reframe] .ct-ly-svg .ring { stroke: var(--ac); stroke-width: 10; }
    [data-cr-reframe] .ct-ly-svg g text { opacity: var(--cr-detail); }
    .ct-ly-svg .core { fill: #0d2118; stroke: var(--ac); stroke-width: 3; }
    .ct-ly-svg .core-t { font: 700 26px var(--mono); fill: #bfffd1; }
    .ct-ly-svg .flash { fill: none; stroke: var(--ac); stroke-width: 14; opacity: 0; }
    .ct-ly-svg .packet { fill: #f0f6fc; stroke: var(--ac); stroke-width: 5; opacity: 0; }
    :is([data-step="4"], [data-step="5"]) .ct-ly-svg .packet { animation: ct-ly-packet 4.5s linear infinite paused; }
    :is([data-step="4"], [data-step="5"]) .ct-ly-svg .flash.in { animation: ct-ly-in 4.5s linear infinite paused; }
    :is([data-step="4"], [data-step="5"]) .ct-ly-svg .flash.tok { animation: ct-ly-tok 4.5s linear infinite paused; }
    :is([data-step="4"], [data-step="5"]) .ct-ly-svg .flash.run { animation: ct-ly-run 4.5s linear infinite paused; }
    :is([data-step="4"], [data-step="5"]) .ct-ly-svg .flash.out { animation: ct-ly-out 4.5s linear infinite paused; }
    /* the packet crosses x = 588, 664, 820, 976 and 1052 at 23.7%, 29.1%, 40%, 51% and 56.3% of the cycle */
    @keyframes ct-ly-packet { 0% { transform: translateX(0); opacity: 0; } 3% { opacity: 1; } 80% { transform: translateX(1140px); opacity: 1; } 86%, 100% { transform: translateX(1140px); opacity: 0; } }
    @keyframes ct-ly-in { 0%, 19% { opacity: 0; } 24% { opacity: .9; } 38%, 100% { opacity: 0; } }
    @keyframes ct-ly-tok { 0%, 25% { opacity: 0; } 30%, 51% { opacity: .9; } 60%, 100% { opacity: 0; } }
    @keyframes ct-ly-run { 0%, 34% { opacity: 0; } 40% { opacity: .9; } 50%, 100% { opacity: 0; } }
    @keyframes ct-ly-out { 0%, 52% { opacity: 0; } 57% { opacity: .9; } 71%, 100% { opacity: 0; } }
    .ct-ly-note { display: flex; gap: 14px; align-items: center; }
    @media (prefers-reduced-motion: reduce) {
      :is([data-step="4"], [data-step="5"]) .ct-ly-svg .packet { animation: none; opacity: 0; }
      :is([data-step="4"], [data-step="5"]) .ct-ly-svg .flash:is(.in, .tok, .run, .out) { animation: none; opacity: .5; }
    }
  `,
  build: ({ h, s, keys, head, em, at, steps, preview }) => {
    // Centre (820, 272); input and output are the two halves of the outer ring (r 232), the token limit is the inner ring (r 156).
    const inArc = "M795.8 41.3 A232 232 0 0 0 795.8 502.7";
    const outArc = "M844.2 41.3 A232 232 0 0 1 844.2 502.7";
    const svg = s("svg", { class: "ct-ly-svg", viewBox: "0 0 1640 540", role: "img" },
      s("path", { class: "wire", d: "M250 272 H1390" }),
      s("rect", { class: "chip", x: 40, y: 240, width: 210, height: 64, rx: 14 }),
      s("text", { class: "chip-t", x: 145, y: 280, "text-anchor": "middle" }, "ISSUE"),
      s("rect", { class: "chip", x: 1390, y: 240, width: 210, height: 64, rx: 14 }),
      s("text", { class: "chip-t", x: 1495, y: 280, "text-anchor": "middle" }, "PULL REQUEST"),
      s("g", { "data-step": 1 },
        s("path", { class: "ring", d: inArc }),
        s("path", { class: "flash in", d: inArc }),
        s("text", { class: "nm", x: 600, y: 100, "text-anchor": "end" }, "INPUT CHECKS"),
        s("text", { x: 600, y: 132, "text-anchor": "end" }, "filter what comes in")
      ),
      s("g", { "data-step": 2 },
        s("circle", { class: "ring tok", cx: 820, cy: 272, r: 156 }),
        s("circle", { class: "flash tok", cx: 820, cy: 272, r: 156 }),
        s("path", { class: "lead", d: "M710 382 L614 448" }),
        s("text", { class: "nm", x: 600, y: 462, "text-anchor": "end" }, "TOKEN LIMITS"),
        s("text", { x: 600, y: 494, "text-anchor": "end" }, "only what the run needs")
      ),
      s("g", { "data-step": 3 },
        s("path", { class: "ring", d: outArc }),
        s("path", { class: "flash out", d: outArc }),
        s("text", { class: "nm", x: 1040, y: 100 }, "OUTPUT REVIEW"),
        s("text", { x: 1040, y: 132 }, "check what goes out")
      ),
      s("circle", { class: "core", cx: 820, cy: 272, r: 86 }),
      s("circle", { class: "flash run", cx: 820, cy: 272, r: 86 }),
      s("text", { class: "core-t", x: 820, y: 270, "text-anchor": "middle" }, "WORKFLOW"),
      s("text", { x: 820, y: 302, "text-anchor": "middle" }, "agent run"),
      s("g", { "data-step": 4, "aria-hidden": "true" }, s("circle", { class: "packet", cx: 250, cy: 272, r: 13 }))
    );
    const aria = [
      "Illustrative: an issue goes into a workflow run and a pull request comes out, with nothing around the run yet.",
      "Input checks, the left half of an outer ring, filter what comes in.",
      "A token limit, an inner ring around the run, allows only what the run needs.",
      "Output review, the right half of the outer ring, checks what goes out.",
      "A packet travels from the issue to the pull request, and each of the three layers lights as it crosses.",
      "With motion off, the packet stops and the three labelled layers stay lit.",
    ];
    const el = h(
      "section",
      { class: "slide ct features" },
      head("Features · animated illustration", ["Three checks wrap ", em("every workflow run")], "Illustrative layers; press → to add one at a time."),
      h(
        "div",
        { class: "ct-demo ct-ly-board" },
        h("div", { class: "ct-demo-label" }, "Illustrative · one run, three layers"),
        preview(svg, "visual", undefined, [.335, 0, .33, 1]),
        at(5, h("p", { class: "ct-note ct-ly-note" }, keys("Q"), h("span", {}, "stops the motion; the labelled layers still tell the story.")))
      )
    );
    const paint = () => {
      const step = Number(el.dataset.step);
      svg.setAttribute("aria-label", step < 4 ? aria.slice(0, step + 1).join(" ") : `${aria.slice(0, 4).join(" ")} ${aria[step]}`);
    };
    const st = steps(el, 5, { onStep: paint });
    return {
      id: "feature-stage",
      group: "features",
      notes:
        "What: An illustrative workflow run gains three layers, one per step: input checks, a token limit and output review. Then a packet carries an issue to a pull request, and each layer lights as the packet crosses it. The layers borrow the visual language of the gh-aw deck's security slides; this is not a security assessment.\nWhy: Motion can make layers of protection visible before a speaker explains them. The static labels carry the same story when motion is reduced.\nWhen: Press → for each layer and let the packet cross once, then press Q to show the still version before moving on to the hand-off.",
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
