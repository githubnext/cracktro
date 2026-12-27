window.CracktroDeck.slide({
  id: "pick-unenvied",
  scope: true,
  css: `
    .pick-board { color: var(--lab-ink); }
    .pick-panel { fill: var(--lab-panel); stroke: var(--lab-rule); stroke-width: 2; }
    .pick-ink { fill: currentColor; }
    .pick-mono { font: 650 21px var(--mono); letter-spacing: .045em; }
    .pick-value { font: 800 34px var(--sans); }
    .pick-unit { fill: var(--lab-paper); stroke: currentColor; stroke-width: 3; }
    .pick-safe { color: var(--lab-cool); }
    .pick-hot { color: var(--lab-hot); }
    .pick-rail { fill: none; stroke: currentColor; stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
    .pick-a-route .pick-rail { stroke-dasharray: 9 11; }
    .pick-route.is-chosen .pick-rail { stroke-width: 10; stroke-dasharray: none; }
    .pick-slot { fill: none; stroke: currentColor; stroke-width: 2; stroke-dasharray: 5 5; }
    .pick-good { fill: var(--lab-ink); }
    .pick-good-label { fill: var(--lab-paper); font: 800 22px var(--sans); }
  `,
  build: ({ h, s, stepper, frame, mathButton, uid, url }) => {
    const text = (x, y, value, style = "pick-mono", anchor = "middle") =>
      s("text", { x, y, class: `pick-ink ${style}`, "text-anchor": anchor }, value);
    const rect = (x, y, width, height, style, rx = 14) =>
      s("rect", { x, y, width, height, rx, class: style });
    const unit = (x, y) => rect(x - 17, y - 17, 34, 34, "pick-unit", 5);
    const aCount = text(260, 460, "Load 2", "pick-value");
    const bCount = text(780, 460, "Load 1", "pick-value");
    const envy = text(520, 453, "", "pick-value");
    const arrowLabel = text(520, 336, "B envies A by 1");
    const edge = s("g", { class: "pick-hot" },
      s("path", {
        d: "M689 358 H354", fill: "none", stroke: "currentColor", "stroke-width": 5,
        "stroke-linecap": "round", "marker-end": url("envy-arrow"),
      }),
      arrowLabel);
    const noEdge = s("g", { class: "pick-safe" }, text(520, 353, "NO ENVY ARROWS"));
    const gate = s("path", { d: "M220 283 H300 M235 275 V291 M260 275 V291 M285 275 V291", class: "pick-rail" });
    const gateLabel = text(177, 177, "1 INCOMING · BLOCKED");
    const override = s("path", { d: "M232 267 V305 M288 267 V305", class: "pick-rail" });
    const aRoute = s("g", { class: "pick-route pick-a-route pick-hot" },
      s("path", { d: "M500 132 L232 233 V267 M520 169 L288 265 V267", class: "pick-rail" }),
      s("path", { d: "M232 305 V368 M288 305 V368", class: "pick-rail" }), override);
    const bRoute = s("g", { class: "pick-route pick-safe" },
      s("path", { d: "M540 132 L808 233 V368 M520 169 L752 265 V368", class: "pick-rail" }));
    const good = s("g", {},
      s("circle", { r: 22, class: "pick-good" }),
      s("text", { y: 7, class: "pick-good-label", "text-anchor": "middle" }, "+1"));
    const outcomes = s("g", {},
      s("g", { class: "pick-hot" },
        text(260, 526, "IF GIVEN TO A"),
        text(260, 569, "2 > 1 · Over cap", "pick-value")),
      s("g", { class: "pick-safe" },
        text(780, 526, "IF GIVEN TO B"),
        text(780, 569, "0 ≤ 1 · Within cap", "pick-value")));
    const visual = s("svg", { viewBox: "0 0 1040 612", class: "pick-board", role: "img" },
      s("defs", {}, s("marker", {
        id: uid("envy-arrow"), viewBox: "0 0 12 12", refX: 10, refY: 6,
        markerWidth: 4, markerHeight: 4, orient: "auto-start-reverse",
      }, s("path", { d: "M0 0 L12 6 L0 12 Z", fill: "var(--lab-hot)" }))),
      rect(12, 12, 1016, 588, "pick-panel", 26),
      text(520, 61, "NEW GOOD"),
      s("path", { d: "M486 83 V126 L500 132 M554 83 V126 L540 132", class: "pick-rail" }),
      aRoute, bRoute,
      s("g", { class: "pick-hot" }, gate, gateLabel),
      s("g", { class: "pick-safe" }, text(863, 177, "0 INCOMING · OPEN")),
      edge, noEdge,
      text(115, 407, "A", "pick-value"), text(665, 407, "B", "pick-value"),
      unit(174, 397), unit(216, 397), unit(736, 397),
      s("circle", { cx: 260, cy: 397, r: 22, class: "pick-slot pick-hot" }),
      s("circle", { cx: 780, cy: 397, r: 22, class: "pick-slot pick-safe" }),
      aCount, bCount, envy,
      s("path", { d: "M52 485 H988", stroke: "var(--lab-rule)", "stroke-width": 2 }),
      text(520, 521, "CAP α = 1"), outcomes, good);
    const aButton = h("button", { type: "button" }, "Give to A");
    const bButton = h("button", { type: "button" }, "Give to B");
    const readout = h("p", { class: "lab-readout", role: "status" });
    const states = {
      start: { a: 2, b: 1, max: 1, summary: "B envies A by 1. Look for the player with zero incoming arrows." },
      A: { a: 3, b: 1, max: 2, summary: "Override: A gets the good. Maximum envy is 2; giving it to B would make it 0." },
      B: { a: 2, b: 2, max: 0, summary: "B gets the good. Maximum envy is 0; giving it to A would make it 2." },
    };
    const el = frame({
      id: "pick-unenvied",
      kicker: "03 / PLACE A GOOD",
      title: "Give to the player nobody envies",
      lead: "Before placing the good, look where the arrow lands. Pick the chute with no incoming arrow.",
      visual,
      detail: [
        h("p", {}, "Both players value every good at 1. Predict who should get the next good."),
        h("div", { class: "lab-actions" }, aButton, bButton),
        readout,
        mathButton("Why place the good at a source?", [
          { text: "Lipton et al., §2, Theorem 2.1 (printed pp. 126–127). An arrow i → j means i values j’s bundle more than their own.", math: "v_i(X_j) > v_i(X_i)" },
          { text: "A source has no incoming arrows. Before adding the new good g to that source j, every other player i values j’s bundle no more than their own.", math: "v_i(X_j) <= v_i(X_i)" },
          { text: "Only envy directed at j can increase. Its new value is bounded by the one-good marginal. We use g for the new good; the printed marginal formula has a notation typo.", math: "v_i(X_j ∪ {g}) - v_i(X_i) <= v_i(X_j ∪ {g}) - v_i(X_j) <= alpha" },
          { text: "Here A is not a source: giving A the good raises B’s envy to 2. Giving it to B, the source, makes both loads 2.", math: ["3-1=2 > alpha=1", "2-2=0 <= alpha=1"] },
        ]),
      ],
      source: "§2, pp. 126–127",
      synthetic: true,
    });
    let current = "start";
    const fork = [520, 150];
    const inlet = [520, 104];
    const route = x => [[x, 249], [x, 397]];
    const routes = { start: [], A: route(260), B: route(780) };
    const transform = ([x, y]) => `translate(${x}px, ${y}px)`;
    function move(from, to, animate) {
      for (const animation of good.getAnimations?.() ?? []) animation.cancel();
      const before = routes[from], after = routes[to];
      good.style.transform = transform(after.at(-1) ?? inlet);
      if (animate) {
        const points = [...(before.length ? [...before].reverse() : [inlet]), fork, ...(after.length ? after : [inlet])];
        good.animate?.(points.map(point => ({ transform: transform(point) })),
          { duration: before.length && after.length ? 740 : 490, easing: "ease-in-out" });
      }
    }
    function paint(choice, instant = false) {
      const next = states[choice];
      const animate = !instant && current !== choice && !window.CracktroDeck.reducedMotion();
      move(current, choice, animate);
      current = choice;
      aRoute.classList.toggle("is-chosen", choice === "A");
      bRoute.classList.toggle("is-chosen", choice === "B");
      gate.style.display = choice === "A" ? "none" : "";
      gateLabel.textContent = choice === "A" ? "GATE OVERRIDE" : "1 INCOMING · BLOCKED";
      override.style.display = choice === "A" ? "" : "none";
      outcomes.style.display = choice === "start" ? "none" : "";
      edge.style.display = next.max ? "" : "none";
      arrowLabel.textContent = `B envies A by ${next.max}`;
      noEdge.style.display = next.max ? "none" : "";
      aCount.textContent = `Load ${next.a}`;
      bCount.textContent = `Load ${next.b}`;
      envy.textContent = `Maximum envy: ${next.max}`;
      aButton.setAttribute("aria-pressed", String(choice === "A"));
      bButton.setAttribute("aria-pressed", String(choice === "B"));
      readout.textContent = next.summary;
      visual.setAttribute("aria-label", `A has ${next.a}; B has ${next.b}. ${next.summary}`);
    }
    let entering = true, experimentA = false;
    const steps = stepper(1, {
      el,
      describe: i => i ? "Give the good to B, the unenvied player. Both loads are 2; maximum envy is 0." : states[current].summary,
      onStep(i, total, { instant }) { paint(i ? "B" : experimentA ? "A" : "start", instant || entering); },
    });
    entering = false;
    aButton.addEventListener("click", event => {
      event.stopPropagation();
      if (!steps.current()) return paint("A");
      experimentA = true;
      const controller = window.CracktroDeck.deck();
      if (controller) controller.step(-1);
      else steps.onPrev();
      experimentA = false;
    });
    bButton.addEventListener("click", event => {
      event.stopPropagation();
      if (steps.current()) return;
      const controller = window.CracktroDeck.deck();
      if (controller) controller.step(1);
      else steps.onNext();
    });
    function reset(direction) {
      entering = true;
      steps.reset(direction);
      entering = false;
    }
    return {
      el, group: "allocation",
      notes: "What: In this synthetic experiment, route the next good through the open chute, where no envy arrow lands.\nWhy: A new good can make others envy its recipient; starting with no incoming arrows caps that new envy at one marginal.\nWhen: Before each insertion, after any cycles have been removed. Let the room override the gate by trying A, then use Next or Give to B to compare both results.",
      ...steps, enter: reset, reset,
      onPrev() {
        if (steps.onPrev()) return true;
        if (current !== "A") return false;
        paint("start");
        return true;
      },
    };
  },
});
