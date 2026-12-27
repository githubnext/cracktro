window.CracktroDeck.slide({
  id: "choose-the-score",
  scope: true,
  css: `
    .score-board { fill: var(--lab-panel); stroke: var(--lab-rule); stroke-width: 2; }
    .score-ink { fill: var(--lab-ink); }
    .score-title { font: 740 38px var(--sans); }
    .score-label { font: 650 21px var(--mono); letter-spacing: .045em; }
    .score-formula { font: 570 25px var(--sans); }
    .score-num { font: 750 35px var(--mono); }
    .score-card { fill: var(--lab-paper); stroke: var(--lab-rule); stroke-width: 2; }
    .score-a { color: var(--lab-cool); }
    .score-b { color: var(--lab-hot); }
    .score-split { fill: currentColor; font: 800 31px var(--mono); }
    .score-lane { fill: none; stroke: currentColor; stroke-width: 7; stroke-linecap: round; }
    .score-lane.score-b { stroke-dasharray: 11 13; }
    .score-trace {
      fill: none;
      stroke: currentColor;
      stroke-width: 15;
      stroke-opacity: .25;
      stroke-dasharray: 1 1;
      stroke-dashoffset: 1;
      --cr-tween: stroke-dashoffset 520ms cubic-bezier(.2,.63,.23,1);
    }
    .score-trace.is-selected { stroke-dashoffset: 0; }
    .score-focus {
      fill: none;
      stroke: var(--lab-ink);
      stroke-width: 4;
      --cr-tween: transform 520ms cubic-bezier(.2,.63,.23,1);
    }
    .score-context { font-size: 25px; }
    .cr-still :is(.score-focus, .score-trace) { --cr-tween: none; }
    @media (prefers-reduced-motion: reduce) { :is(.score-focus, .score-trace) { --cr-tween: none; } }
  `,
  build: ({ h, s, frame, stepper, mathButton }) => {
    const splits = [[1, 5, 5], [2, 2, 7]].map(values => ({
      values, largest: Math.max(...values), smallest: Math.min(...values),
    }));
    const metrics = [
      { name: "Gap", formula: "Largest minus smallest", sign: "−", score: ({ largest, smallest }) => largest - smallest },
      { name: "Ratio", formula: "Largest divided by smallest", sign: "÷", score: ({ largest, smallest }) => largest / smallest },
    ].map(metric => {
      const scores = splits.map(metric.score);
      const winner = scores[0] < scores[1] ? 0 : 1;
      return { ...metric, scores, winner, readout: `${metric.name}: Split ${"AB"[winner]} wins (${scores.join(" vs ")}).` };
    });
    const buttons = metrics.map(({ name }) => h("button", { type: "button" }, name));
    const readout = h("p", { class: "lab-readout", role: "status", "aria-atomic": "true" });
    const ink = (x, y, cls, text, attrs) => s("text", { x, y, class: `score-ink ${cls}`, ...attrs }, text);
    const columns = [32, 646];
    const rows = [300, 435];
    const cardWidth = 352;
    const cardHeight = 105;
    const splitClass = i => ["score-a", "score-b"][i];
    const lanePath = i => {
      const [left, right] = metrics.map(metric => rows[Number(metric.winner !== i)] + cardHeight / 2);
      // Trace from the losing result to the winner, regardless of its column.
      return metrics[0].winner === i
        ? `M633 ${right} C538 ${right} 492 ${left} 397 ${left}`
        : `M397 ${left} C492 ${left} 538 ${right} 633 ${right}`;
    };
    const traces = splits.map((_, i) => s("path", {
      d: lanePath(i), pathLength: 1, class: `score-trace ${splitClass(i)}`, "data-cr-chart-mark": "",
    }));
    const focus = s("rect", { x: columns[0] - 7, y: rows[0] - 7, width: cardWidth + 14, height: cardHeight + 14, rx: 19, class: "score-focus" });
    const svg = s("svg", {
      viewBox: "0 0 1030 610",
      role: "img",
      "aria-label": "Split A has bundle values 1, 5, 5. Split B has 2, 2, 7. Lower scores win. Largest minus smallest: Split A wins, 5 minus 1 gives 4 versus 7 minus 2 gives 5. Largest divided by smallest: Split B wins, 7 divided by 2 gives 3.5 versus 5 divided by 1 gives 5.",
    },
      s("rect", { x: 10, y: 12, width: 1010, height: 586, rx: 20, class: "score-board" }),
      ...splits.map((split, i) => {
        const x = 32 + 494 * i;
        return s("g", {},
          s("rect", { x, y: 36, width: 472, height: 113, rx: 13, class: "score-card" }),
          ink(x + 18, 74, `score-split ${splitClass(i)}`, `SPLIT ${"AB"[i]}`),
          ink(x + 18, 121, "score-label", "BUNDLE VALUES"),
          ink(x + 228, 121, "score-num", split.values.join(" · ")));
      }),
      ink(515, 191, "score-label", "LOWER SCORE WINS", { "text-anchor": "middle" }),
      s("g", { "data-cr-chart": "" },
        ...traces,
        ...splits.map((_, i) => s("path", { d: lanePath(i), class: `score-lane ${splitClass(i)}` })),
        ...metrics.map((metric, i) => {
          const x = columns[i];
          return s("g", {},
            ink(x, 234, "score-title", metric.name),
            ink(x, 268, "score-formula", metric.formula),
            ...[metric.winner, 1 - metric.winner].map((splitIndex, rank) => {
              const y = rows[rank];
              const { largest, smallest } = splits[splitIndex];
              return s("g", {},
                s("rect", { x, y, width: cardWidth, height: cardHeight, rx: 13, class: "score-card" }),
                ink(x + 17, y + 37, `score-split ${splitClass(splitIndex)}`, `SPLIT ${"AB"[splitIndex]}`),
                rank === 0 ? ink(x + cardWidth - 17, y + 35, "score-label", "WINNER", { "text-anchor": "end" }) : null,
                ink(x + 17, y + 82, "score-num", `${largest} ${metric.sign} ${smallest} = ${metric.scores[splitIndex]}`));
            }));
        })),
      focus);
    const el = frame({
      id: "choose-the-score",
      kicker: "THE OBJECTIVE",
      title: "Change the score, change the winner",
      lead: "The same 11 points. Two ways to pick the fairer split.",
      detail: [
        h("div", { class: "lab-actions", role: "group", "aria-label": "Choose the fairness score" }, buttons),
        readout,
        h("p", { class: "score-context" }, "Gap minimization is NP-hard even for two identical additive players (Partition). The ratio PTAS here assumes identical additive values."),
        mathButton("Compare the two envy objectives", [
          { text: "These are two candidate splits of goods worth 1, 2, 2, 3 and 3. Everyone values each good the same, and bundle values add." },
          { text: "With shared values, the largest envy gap is the largest bundle minus the smallest. Lower wins.", math: "5 - 1 = 4 < 7 - 2 = 5" },
          { text: "For these positive bundle values, the largest envy-ratio divides the largest by the smallest. Lower still wins, but the winner switches.", math: "7/2 = 3.5 < 5/1 = 5" },
          { text: "For two identical additive players, getting gap zero is equivalent to an equal-sum Partition. The paper’s polynomial-time approximation scheme for the ratio is proved only for identical additive utilities (§3.1, printed p. 128)." },
        ]),
      ],
      visual: svg,
      source: "§3–3.1, pp. 127–130",
      synthetic: true,
    });
    const steps = stepper(1, {
      el,
      describe: i => metrics[i].readout,
      onStep(i) {
        focus.style.transform = `translateX(${columns[i] - columns[0]}px)`;
        traces.forEach((trace, j) => trace.classList.toggle("is-selected", j === metrics[i].winner));
        readout.textContent = metrics[i].readout;
        buttons.forEach((button, j) => button.setAttribute("aria-pressed", String(i === j)));
      },
    });
    buttons.forEach((button, i) => button.addEventListener("click", () => {
      if (i !== steps.current()) window.CracktroDeck.deck().step(i - steps.current());
    }));
    return {
      el, group: "objectives", stepNav: true,
      notes: "What: Compare two synthetic splits under maximum envy gap and ratio.\nWhy: A different objective can change the winner as well as what is computationally tractable.\nWhen: Ask which split wins by gap before switching to Ratio.",
      ...steps,
    };
  },
});
