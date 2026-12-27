window.CracktroDeck.slide({
  id: "repeat-and-bound",
  scope: true,
  css: `
    .lab-board [data-viz-id="beam"] { fill: var(--lab-cool); stroke: none; rx: 6px; }
    .lab-board [data-viz-group="tile"] { fill: var(--lab-panel); stroke: var(--lab-hot); stroke-width: 3; }
    .lab-frame .lab-readout { min-height: 4.5em; }
  `,
  build: ({ board: makeBoard, prediction, frame, mathButton }) => {
    const names = ["A", "B"];
    const weights = [[1, 3, 2, 3, 3], [3, 1, 3, 1, 3]];
    const goods = weights[0].map((_, g) => g);
    const alpha = Math.max(...weights.flat());
    const label = g => `g${g + 1}`;
    const assess = bundles => {
      const values = weights.map(row => bundles.map(bundle => bundle.reduce((sum, g) => sum + row[g], 0)));
      const envy = values.map((row, i) => Math.max(0, row[1 - i] - row[i]));
      return { bundles, values, envy, max: Math.max(...envy) };
    };
    let board = assess([[], []]);
    const states = [{ round: 0, board, settled: 0, summary: "Start with empty bundles. Break source ties in favor of A." }];
    const settledValues = [];
    for (const g of goods) {
      const round = g + 1;
      const source = board.envy[1] > 0 ? 1 : 0;
      const inserted = assess(board.bundles.map((bundle, i) => i === source ? [...bundle, g] : bundle));
      const cycle = inserted.envy.every(n => n > 0);
      const action = `Give ${label(g)} to ${names[source]}.`;
      if (cycle) states.push({
        round, board: inserted, settled: round - 1, cycle,
        summary: `${action} A envies B by ${inserted.envy[0]}; B envies A by ${inserted.envy[1]}.`,
      });
      board = cycle ? assess([...inserted.bundles].reverse()) : inserted;
      settledValues.push(board.max);
      states.push({
        round, board, settled: round,
        summary: cycle ? `Swap the bundles. Both envy arrows disappear; maximum envy drops to ${board.max}.`
          : `${action} Maximum envy is ${board.max}, ${board.max === alpha ? "at" : "below"} the cap.`,
      });
    }
    const { host, scene, rect, text, line, arrow, tile } = makeBoard(1040, 612);
    const y = envy => 420 - 94 * envy;
    const fixed = [
      rect("frame", 12, 12, 1016, 588, "panel"), rect("beam", 34, 35, 972, 57),
      text("cap", 520, 64, `THE CEILING · LARGEST GAIN FROM ONE GOOD = ${alpha}`, "title", "paper"),
      line("limit", [[700, y(alpha)], [989, y(alpha)]], "cool", 4),
      line("axis", [[735, y(alpha)], [735, y(0)]], "cool", 4),
      Array.from({ length: alpha + 1 }, (_, n) => [
        line(`tick-${n}`, [[716, y(n)], [735, y(n)]]), text(`n-${n}`, 686, y(n), n)]),
      text("measure", 842, 452, "MAXIMUM ENVY"),
      names.map((name, i) => [rect(name, 34 + 403 * i, 158, 239, 270),
        text(`player-${name}`, 153 + 403 * i, 128, `PLAYER ${name}`)]),
      line("rule", [[34, 500], [1006, 500]]), text("settled", 100, 536, "SETTLED"), text("rounds", 94, 564, "ROUNDS"),
      goods.map(g => text(`round-${g}`, 250 + 144 * g, 584, `R${g + 1}`)),
    ];
    const scenes = states.map(({ round, board: { bundles, max, envy }, settled, cycle, summary }, i) => {
      const history = settledValues.slice(0, settled), level = y(max);
      const log = history.length ? `Settled maximum envy by round: ${history.join(", ")}.` : "No completed rounds.";
      const holdings = bundles.map((bundle, j) => `${names[j]} holds ${bundle.map(label).join(", ") || "nothing"}.`).join(" ");
      const caption = !round ? "BEFORE ROUND 1" : `ROUND ${round} · ${cycle ? "PREDICT THE SWAP" : "SETTLED"}`;
      return scene(`Fixed cap α = ${alpha}. ${log} ${summary} ${holdings}`, fixed,
        { kind: "polygon", id: "gauge", fill: "var(--lab-cool)",
          points: [[777, level], [805, level - 23], [901, level - 23], [901, level + 23], [805, level + 23]] },
        text("maximum", 852, level, max, "value", "paper"), text("caption", 351, 460, caption),
        envy.map((amount, j) => amount ? [
          arrow(`edge-${j}`, j ? [[470, 326], [228, 326]] : [[228, 226], [470, 226]]),
          text(`envy-${j}`, 350, 196 + 100 * j, `${names[j]} ENVIES ${names[1 - j]} BY ${amount}`, "mono", "hot"),
        ] : []),
        bundles.map((bundle, side) => bundle.map((g, slot) => {
          const x = 70 + 403 * side + 79 * slot;
          const via = states[i - 1].cycle ? [[x + (side ? -201.5 : 201.5), side ? 245 : 319]]
            : g === round - 1 ? [[351, 128], [x, 262]] : undefined;
          return tile(label(g), x, 382, 70, 54, via);
        })),
        history.map((value, g) => [rect(`point-${g}`, 223 + 144 * g, 527, 54, 46),
          text(`settled-${g}`, 250 + 144 * g, 550, value)]));
    });
    const quiz = prediction("Next", states.findIndex(state => state.cycle), {
      "Stays at 2": "You predicted 2.", "Drops to 0": "You predicted 0.",
    });
    const el = frame({
      id: "repeat-and-bound",
      kicker: "04 / REPEAT",
      title: "Keep the same cap every round",
      lead: "One fixed ceiling. Predict what the round-two swap does to envy.",
      visual: host, previewScene: scenes[0], previewFocus: [.02, .03, .96, .76],
      detail: [
        ...quiz.controls,
        mathButton("The fixed cap and the rotation budget", [
          { text: "Lipton et al., §2, Theorem 2.1 (printed pp. 126–127). For monotone valuations, α is the largest one-good marginal over every player i, bundle S, and good g not yet in S. We write g for the new good to correct the printed formula’s notation typo.", math: "alpha = max_(i,S,g∉S) (v_i(S ∪ {g}) - v_i(S))" },
          { text: "Start at zero envy. Insert at a source j: only envy directed at j can increase, and every other player i valued j’s old bundle no more than their own. So the new envy at j is at most α, not the old bound plus α.", math: "v_i(X_j ∪ {g}) - v_i(X_i) <= v_i(X_j ∪ {g}) - v_i(X_j) <= alpha" },
          { text: "Relabeling the same bundles cannot change how many bundles each player prefers to their own. A rotation also improves each cycle member’s own bundle: their maximum envy cannot rise, and at least the edge to the bundle they receive is lost. Outsiders’ counts stay the same.", math: "max_(i,j)(v_i(X_j)-v_i(X_i)) <= alpha" },
          { text: "An insertion adds at most n−1 edges. A rotation deletes at least one net edge. With no initial edges, at most m(n−1) rotations occur over the full run. One cycle search and rotation, or a round’s final search, takes O(n²) with constant-time value queries.", math: "O((m + m(n-1)) n^2) = O(m n^3)" },
        ]),
      ],
      source: "§2, pp. 126–127",
      synthetic: true,
    });
    const steps = CracktroViz.story({
      el, host, scenes, duration: 450, describe: i => states[i].summary,
      onStep(i, total) {
        const { cycle, summary } = states[i];
        quiz.show(i, total, cycle ? `${summary} What happens if they swap?` : summary);
      },
    });
    return {
      el, group: "allocation", stepNav: true,
      notes: "What: In this synthetic replay, keep the ceiling at three while the envy gauge rises and falls. In round two, ask what happens before letting the goods cross.\nWhy: A source insertion is bounded by the largest one-good gain; swapping along a cycle can only lower or hold maximum envy.\nWhen: After sources and cycles. End with the five settled readings under the same ceiling.",
      ...steps,
    };
  },
});
