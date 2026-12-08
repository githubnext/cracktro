// An agent loops until the evidence answers: a lap marker circles think → act → observe beside the transcript (CSS in .ct-il-*).
window.CracktroDeck.slide({
  id: "feature-interaction",
  css: `
    /* An agent loops until the evidence answers (#feature-interaction): a lap marker circles the ring once per lap. */
    .ct-il-board { display: grid; grid-template-columns: 600px minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; gap: 14px 40px; padding: 24px 34px 22px; }
    .ct-il-svg { width: 100%; height: 100%; min-height: 0; }
    .ct-il-svg .ring { fill: none; stroke: #3d444d; stroke-width: 6; }
    .ct-il-svg .ring.hot { stroke: var(--ac); opacity: 0; transition: opacity .45s; }
    .ct-il-svg .chev { fill: none; stroke: #9198a1; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
    .ct-il-svg .stn { fill: #151b23; stroke: #6e7681; stroke-width: 3; }
    .ct-il-svg .stn-t { font: 700 20px var(--mono); letter-spacing: .06em; fill: #f0f6fc; }
    .ct-il-svg .sub { font: 400 21px var(--sans); fill: #9198a1; }
    .ct-il-svg .k { font: 500 18px var(--mono); letter-spacing: .14em; fill: #9198a1; }
    .ct-il-svg .lapn { font: 700 92px var(--display); fill: #f0f6fc; opacity: 0; }
    .ct-il-svg .lapn.hot { fill: var(--ac); }
    .ct-il-svg .dot { fill: #f0f6fc; stroke: var(--ac); stroke-width: 4; }
    .ct-il-svg .exit { fill: none; stroke: #3d444d; stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; transition: stroke .45s; }
    .ct-il-svg .exit-t { font: 700 20px var(--mono); letter-spacing: .1em; fill: #6e7681; transition: fill .45s; }
    .ct-il-svg .tag { font: 700 20px var(--mono); fill: var(--ac); opacity: 0; transition: opacity .45s; }
    .ct-il-spin { transform-box: view-box; transform-origin: 320px 250px; transition: transform 2.2s cubic-bezier(.45, 0, .25, 1); }
    .ct-il:is([data-step="1"], [data-step="2"]) .ct-il-spin { transform: rotate(360deg); }
    .ct-il:is([data-step="3"], [data-step="4"], [data-step="5"]) .ct-il-spin { transform: rotate(720deg); }
    .ct-il-svg.snap .ct-il-spin { transition: none; }
    .ct-il[data-step="0"] .lapn[data-n="0"], .ct-il:is([data-step="1"], [data-step="2"]) .lapn[data-n="1"], .ct-il:is([data-step="3"], [data-step="4"], [data-step="5"]) .lapn[data-n="2"] { opacity: 1; }
    .ct-il:is([data-step="2"], [data-step="3"]) .ct-il-svg :is(.ring.hot, .tag) { opacity: 1; }
    .ct-il:is([data-step="4"], [data-step="5"]) .ct-il-svg .exit { stroke: var(--ac); }
    .ct-il:is([data-step="4"], [data-step="5"]) .ct-il-svg .exit-t { fill: var(--ac); }
    .ct-il-term { display: grid; align-content: start; gap: 22px; min-height: 0; padding: 26px 30px; border: 1px solid #30363d; border-radius: 16px; background: #090e0c; }
    .ct-il-lines { display: grid; gap: 12px; color: #e6edf3; font: 400 25px/1.45 var(--mono); }
    .ct-il-ln { display: grid; grid-template-columns: 104px minmax(0, 1fr); }
    .ct-il-ln b { color: #9198a1; font-weight: 500; }
    .ct-il-ln i { color: #9198a1; font-style: normal; }
    .ct-il-ln.hot span { color: var(--ac); font-weight: 600; }
    .ct-il-lap { display: grid; gap: 6px; margin-left: -21px; padding-left: 18px; border-left: 3px solid #3d444d; }
    .ct .ct-il-term .cr-reveal-item.cr-reveal-future { opacity: 0; }
    .ct-il-note { grid-column: 1 / -1; display: flex; gap: 12px; align-items: center; font-size: 24px; }
    .ct-il-note kbd { font-size: 20px; padding: 1px 9px; }
    @media (prefers-reduced-motion: reduce) { .ct-il-spin { transition: none; } }
  `,
  build: ({ h, kbd, head, em, at, steps }) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "ct-il-svg");
    svg.setAttribute("viewBox", "0 0 640 500");
    svg.setAttribute("role", "img");
    // Ring centre (320, 250), r 170: THINK at -90°, ACT at 30°, OBSERVE at 150°; chevrons sit midway, pointing clockwise.
    svg.innerHTML = `
        <circle class="ring" cx="320" cy="250" r="170"/>
        <circle class="ring hot" cx="320" cy="250" r="170"/>
        ${[[467.2, 165, 60], [320, 420, 180], [172.8, 165, 300]].map(([x, y, a]) => `<path class="chev" d="M-9 -12 L5 0 L-9 12" transform="translate(${x} ${y}) rotate(${a})"/>`).join("")}
        <g class="ct-il-spin" aria-hidden="true"><circle class="dot" cx="320" cy="80" r="14"/></g>
        <path class="exit" d="M374 80 H596 M582 66 L598 80 L582 94"/>
        <text class="exit-t" x="486" y="62" text-anchor="middle">ANSWER</text>
        <circle class="stn" cx="320" cy="80" r="54"/><text class="stn-t" x="320" y="87" text-anchor="middle">THINK</text>
        <text class="sub" x="252" y="62" text-anchor="end">picks a move</text>
        <text class="tag" x="252" y="114" text-anchor="end">↻ NOT YET</text>
        <circle class="stn" cx="467.2" cy="335" r="54"/><text class="stn-t" x="467.2" y="342" text-anchor="middle">ACT</text>
        <text class="sub" x="467.2" y="420" text-anchor="middle">a tool runs</text>
        <circle class="stn" cx="172.8" cy="335" r="54"/><text class="stn-t" x="172.8" y="342" text-anchor="middle">OBSERVE</text>
        <text class="sub" x="172.8" y="420" text-anchor="middle">output returns</text>
        <text class="k" x="320" y="222" text-anchor="middle">LAPS</text>
        ${[0, 1, 2].map(n => `<text class="lapn${n === 2 ? " hot" : ""}" data-n="${n}" x="320" y="300" text-anchor="middle">${n}</text>`).join("")}
      `;
    const aria = [
      "Illustrative loop: think, act and observe sit on a ring with an exit marked answer. A user asks why a test failed. Laps: 0.",
      "Lap 1: the agent runs the tests; the tool reports 3 items expected, 2 returned.",
      "The agent judges that this says what failed, not why, so it goes round the loop again instead of answering.",
      "Lap 2: the agent reads list.js; line 12 returns items.slice(0, -1).",
      "The evidence answers: after two laps the agent leaves the loop and replies that slice(0, -1) drops the last item.",
      "Two laps in all. The left arrow retraces a beat; Command or Alt with the right arrow jumps to the next slide.",
    ];
    const ln = (who, ...text) => h("div", { class: "ct-il-ln" }, h("b", {}, who), h("span", {}, ...text));
    const lap = (n, ...lines) => at(n, h("div", { class: "ct-il-lap" }, ...lines));
    const call = tool => [h("i", {}, "call "), tool];
    const el = h(
      "section",
      { class: "slide ct features ct-il" },
      head("Features · interactive simulation", ["An agent ", em("loops"), " until the evidence answers"], "A simulated run; press → to play one beat at a time."),
      h(
        "div",
        { class: "ct-demo ct-il-board" },
        svg,
        h(
          "div",
          { class: "ct-il-term" },
          h("div", { class: "ct-demo-label" }, "Illustrative · simulated agent run"),
          h(
            "div",
            { class: "ct-il-lines" },
            ln("USER", "Why did the test fail?"),
            lap(1, ln("AGENT", ...call("run_tests")), ln("TOOL", "FAIL expected 3 items, got 2")),
            at(2, ln("AGENT", "That says what failed, not why.")),
            lap(3, ln("AGENT", ...call("read_file list.js")), ln("TOOL", "12 │ return items.slice(0, -1)")),
            at(4, h("div", { class: "ct-il-ln hot" }, h("b", {}, "AGENT"), h("span", {}, "slice(0, -1) drops the last item.")))
          )
        ),
        at(5, h("p", { class: "ct-note ct-il-note" }, kbd("←"), h("span", {}, "retraces a beat;"), kbd("⌘/Alt"), kbd("→"), h("span", {}, "jumps to the next slide.")))
      )
    );
    const st = steps(el, 5);
    const paint = () => svg.setAttribute("aria-label", aria[Number(el.dataset.step)]);
    // .snap stops the lap marker from spinning back when the slide is entered; stepping removes it so laps animate.
    const move = moved => (svg.classList.toggle("snap", false), paint(), moved);
    paint();
    return {
      id: "feature-interaction",
      group: "features",
      notes:
        "What: A simulated agent loop: a ring of think, act and observe beside a transcript. The first lap's tool output says what failed but not why, so the agent goes round again; the second lap's evidence answers, and the agent leaves the loop. The terminal echoes the stepped agent-loop demonstration in the gh-aw deck; this is not a real run.\nWhy: Showing one state at a time keeps a process legible while the presenter controls its pace; the lap counter makes the repetition visible.\nWhen: Press → for each beat and ← to retrace it; ⌘/Alt+→ and the slide navigation buttons skip the beats.",
      el,
      enter(dir) {
        svg.classList.toggle("snap", true);
        st.enter(dir);
        paint();
      },
      steps: st.steps,
      onNext: () => move(st.onNext()),
      onPrev: () => move(st.onPrev()),
    };
  },
});
