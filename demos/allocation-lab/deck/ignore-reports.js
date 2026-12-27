window.CracktroDeck.slide({
  id: "ignore-reports",
  scope: true,
  css: `
    .lab-frame .lab-head h2 { font-size: 69px; }
    .lab-board [data-viz-group="title"] { font-size: 34px; }
    .lab-board [data-viz-group="tile-label"] { font: 680 22px var(--mono); }
    .lab-board [data-viz-group="tile"] { fill: var(--lab-panel); stroke: var(--lab-cool); stroke-width: 3; }
    .lab-board [data-viz-group="bar"], .lab-board [data-viz-id="result"] { fill: var(--lab-hot); stroke: none; rx: 5px; }
    .lab-board [data-viz-group="track"], .lab-board [data-viz-group="odds"] { stroke: none; rx: 4px; }
  `,
  build: ({ h, board, prediction, frame, mathButton }) => {
    const names = ["A", "B", "C"];
    const seed = 126;
    const goodCount = 9;
    let randomState = seed;
    const draw = Array.from({ length: goodCount }, () => {
      randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
      return Math.floor(names.length * randomState / 2 ** 32);
    });
    const values = [
      [22, 7, 15, 9, 12, 6, 14, 8, 7],
      [10, 23, 5, 11, 19, 7, 8, 12, 5],
      [10, 9, 8, 17, 6, 20, 8, 10, 12],
    ];
    const bundleValues = values.map(row => {
      const totals = names.map(() => 0);
      row.forEach((value, i) => { totals[draw[i]] += value; });
      return totals;
    });
    let largest = { envy: 0, from: 0, to: 0 };
    bundleValues.forEach((row, from) => row.forEach((value, to) => {
      const envy = value - row[from];
      if (envy > largest.envy) largest = { envy, from, to };
    }));
    const fraction = points => (points / 100).toFixed(2);
    const { envy, from, to } = largest;
    const readouts = [
      "Only the goods go in. The sorter uses a fresh draw every time.",
      "A received three of the first four goods. The next good still has the same odds.",
      "All goods are dealt. Does C prefer their own tray or A’s?",
      `Toy draw only: max envy ${fraction(envy)} (${names[from]} envies ${names[to]}).`,
    ];
    const quiz = prediction("Draw next batch", 2, {
      [`${names[from]}’s own tray`]: "Not for this deal.", [`${names[to]}’s tray`]: "Yes.",
    }, true);
    const { host, scene, rect, text, arrow, tile } = board(1030, 610);
    const cx = player => 178 + 337 * player;
    const sorter = [
      rect("frame", 10, 10, 1010, 585, "panel"), text("title", 515, 49, "Only goods enter the sorter", "title"),
      { kind: "polygon", id: "funnel", fill: "var(--lab-cool)", points: [[350, 80], [680, 80], [565, 150], [465, 150]] },
      text("blind", 515, 110, "NO VALUE REPORTS", "mono", "paper"),
      names.map((name, j) => [
        arrow(`route-${name}`, [[515, 150], [515, 179], [cx(j), 196], [cx(j), 261]], "cool", 16),
        rect(`odds-${name}`, cx(j) - 51, 207, 102, 38, "odds"), text(`chance-${name}`, cx(j), 226, "1 / 3"),
        rect(name, cx(j) - 147, 265, 294, 140), text(`tray-${name}`, cx(j), 297, `Tray ${name}`, "title"),
      ]),
    ];
    const counts = [0, 4, draw.length, draw.length];
    const scenes = counts.map((count, i) => {
      const dealt = draw.slice(0, count), prior = counts[i - 1], reveal = i === 3;
      const log = dealt.map((p, j) => `Good ${j + 1}: ${names[p]}`).join("; ");
      return scene(`A, B and C each have a one-in-three chance per good. ${readouts[i]} ${log}.`, sorter,
        dealt.map((p, j) => {
          const x = cx(p) - 111 + 55 * draw.slice(0, j).filter(other => other === p).length;
          // Hold successive goods at the inlet, then at their destination, to stagger the batch.
          const via = j < prior ? undefined : [...Array(j - prior + 1).fill([515, 117]), [515, 174], [cx(p), 195],
            ...Array(count - j - 1).fill([x, 347])];
          return tile(String(j + 1), x, 347, 46, 46, via);
        }),
        [to, from].map(p => {
          const x = cx(p) - 105, value = bundleValues[from][p];
          return [reveal ? [rect(`track-${p}`, x, 477, 210, 14, "track"),
            text(`value-${p}`, x, 458, `${names[from]} values ${names[p]}: ${fraction(value)}`, "mono", "ink", "start")] : [],
            rect(`bar-${p}`, x, 477, reveal ? 2.1 * value : 0, 14, "bar")];
        }),
        reveal ? [arrow("envy", [[cx(from), 527], [cx(to), 527]], "hot", 30), rect("result", 346, 499, 338, 60),
          text("gap", 515, 527, `${names[from]} envies ${names[to]} by ${fraction(envy)}`, "title", "paper")] : [],
        text("log", 515, 575, `TOY REPLAY · SEED ${seed} · ${count} / ${draw.length} ASSIGNED`, "mono", "cool"));
    });
    const el = frame({
      id: "ignore-reports",
      kicker: "THE TRADE-OFF",
      title: "Ignore reports, accept a probabilistic bound",
      lead: "Same odds for each good. Does a fair draw eliminate envy?",
      detail: [
        ...quiz.controls,
        h("p", { class: "lab-reading" }, "The paper bounds maximum envy with high probability for large groups, not on every draw."),
        mathButton("Why can a random allocation bound envy?", [
          { text: "Each good independently goes to a uniformly chosen player. Prior results do not change the odds, and no reports are used to choose recipients. The seeded nine-good replay illustrates one outcome, not a probability estimate or guarantee." },
          { text: `After this toy deal, ${names[from]} values ${names[to]}’s bundle at ${fraction(bundleValues[from][to])} and their own at ${fraction(bundleValues[from][from])}. That is the largest positive difference among all pairs for this draw.`, math: `${fraction(bundleValues[from][to])} - ${fraction(bundleValues[from][from])} = ${fraction(envy)}` },
          { text: "For a fixed ordered pair, each good goes to either player with probability 1/n, making its signed contribution mean zero. Independence, additive values summing to one, and the single-good cap α bound the variance of the sum.", math: '"Var"(v_p(A_q) - v_p(A_p)) <= (2 alpha)/n' },
          { text: "Use Chebyshev’s inequality on each pair, then the union bound across pairs. For every ε > 0 and sufficiently large n, the number of players, maximum envy is bounded at this order with high probability, assuming nonnegative additive values normalized to sum to 1 and a single-good cap α.", math: "O(sqrt(alpha) * n^(1/2 + epsilon))" },
        ]),
      ],
      visual: host, previewScene: scenes[0], previewFocus: [.02, .10, .96, .58],
      source: "§4, Thm. 4.2, pp. 130–131",
      synthetic: true,
    });
    const steps = CracktroViz.story({
      el, host, scenes, duration: 860, describe: i => readouts[i],
      onStep: (i, total) => quiz.show(i, total, readouts[i]),
    });
    return {
      el, group: "incentives", stepNav: true,
      notes: "What: In this synthetic replay, send goods down equal-odds routes. After the last arrival, predict which tray C prefers, then compare both using C’s values.\nWhy: The mechanism ignores reports, not the fact that people can want each other’s goods. The theorem uses independent uniform draws, not this toy seed.\nWhen: Show the preference reveal before contrasting a single replay with a high-probability bound.",
      ...steps,
    };
  },
});
