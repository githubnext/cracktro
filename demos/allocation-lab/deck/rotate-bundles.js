window.CracktroDeck.slide({
  id: "rotate-bundles",
  scope: true,
  css: `
    .lab-board [data-viz-group="mono"] { font-size: 20px; }
    .lab-board [data-viz-group="letter"] { font-size: 40px; font-weight: 800; }
    .lab-board [data-viz-id="maximum"] { font: 800 90px var(--display); }
    .lab-board [data-viz-id="AC"] { stroke-dasharray: 8 9; }
    .lab-board [data-viz-group="gain"] { stroke: var(--lab-paper); stroke-width: 8; paint-order: stroke; stroke-linejoin: round; }
    .lab-frame .lab-readout.rb-readout { min-height: 4.9em; }
    .rb-matrix { border-collapse: collapse; width: 83%; font: 600 22px/1.2 var(--mono); }
    .rb-matrix caption { text-align: left; padding-bottom: 8px; }
    .rb-matrix :is(th, td) { border-bottom: 1px solid var(--lab-rule); padding: 5px 9px; text-align: center; }
    .rb-matrix th[scope="row"] { color: var(--lab-cool); }
  `,
  build: ({ h, board, frame, mathButton }) => {
    const agents = ["A", "B", "C"];
    const goods = ["x", "y", "z"];
    const values = [[2, 6, 8], [1, 2, 5], [7, 1, 3]];
    const owners = [[0, 1, 2], [1, 2, 0]];
    const envy = (from, to, assignment) => values[from][assignment[to]] - values[from][assignment[from]];
    const maxEnvy = assignment => Math.max(...agents.flatMap((_, from) =>
      agents.map((_, to) => envy(from, to, assignment))));
    const readings = [
      "Selected cycle: A → B → C → A. The dashed A → C edge is not on that cycle.",
      "Max envy drops from 6 to 2. A → B remains: A values B’s z at 8 and their own y at 6 (8 − 6 = 2).",
    ];
    const descriptions = [
      "A owns x, B owns y, and C owns z. The selected cycle has edges A to B, B to C, and C to A with envy 4, 3, and 4. The extra A to C edge has envy 6.",
      "The people stay in their seats. A now owns y, B owns z, and C owns x. Their own values rise from 2 to 6, 2 to 5, and 3 to 7. Only A to B remains, with envy 2.",
    ];
    const seats = [[360, 143], [620, 486], [100, 486]];
    const { host, scene, rect, text, line, arrow, tile } = board(1024, 576);
    /** @type {[number, number, CracktroViz.Point[], number, number][]} */
    const edges = [
      [0, 1, [[416, 184], [574, 394]], 522, 280],
      [1, 2, [[543, 478], [177, 478]], 360, 450],
      [2, 0, [[147, 394], [308, 186]], 219, 284],
      [0, 2, [[284, 107], [212, 156], [152, 220], [103, 299], [66, 392]], 121, 228],
    ];
    const scenes = owners.map((assignment, step) => scene(`Envy cycle and rotating bundles. ${descriptions[step]}`,
      rect("frame", 2, 2, 1020, 572),
      text("mode", 33, 34, step ? "AFTER ROTATION" : "BEFORE ROTATION", "mono", "cool", "start"),
      edges.map(([from, to, path, x, y]) => {
        const id = agents[from] + agents[to], gain = envy(from, to, assignment);
        const tone = step || id === "AC" ? "hot" : "cool";
        return gain > 0 ? [arrow(id, path, tone), text(`${id}-gain`, x, y, `+${gain}`, "gain", tone)] : [];
      }),
      seats.map(([x, y], i) => [rect(`seat-${i}`, x - 68, y - 85, 136, 120, "panel"),
        text(agents[i], x, y - 50, agents[i], "letter")]),
      assignment.map((good, i) => tile(goods[good], ...seats[i], 74, 44)),
      text("legend", 38, 547, step ? "REMAINING ENVY: A → B" : "SOLID: CHOSEN CYCLE   ·   DASHED: OTHER ENVY",
        "mono", step ? "hot" : "ink", "start"),
      rect("score", 721, 58, 275, 463, "panel"), text("max-label", 862, 91, "MAX ENVY"),
      text("maximum", 862, 161, maxEnvy(assignment), "number", "hot"),
      step ? text("drop", 862, 223, "DOWN FROM 6", "mono", "hot") : [],
      line("rule", [[750, 252], [967, 252]]), text("own", 862, 278, "OWN BUNDLE VALUE"),
      agents.map((agent, i) => [
        text(`name-${agent}`, 766, 318 + 55 * i, agent, "value", "cool"),
        text(`value-${agent}`, 794, 318 + 55 * i, step ? `${values[i][i]} → ${values[i][assignment[i]]}` : values[i][i],
          "value", "ink", "start"),
      ])));
    const matrix = h("table", { class: "rb-matrix" },
      h("caption", {}, "Values by bundle"),
      h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Person"),
        ...goods.map(good => h("th", { scope: "col" }, good)))),
      h("tbody", {}, ...agents.map((agent, i) => h("tr", {},
        h("th", { scope: "row" }, agent), ...values[i].map(value => h("td", {}, value))))));
    const readout = h("p", { class: "lab-readout rb-readout", role: "status" });
    const toggle = h("button", { type: "button" });
    const math = mathButton("Why rotate a cycle?", [
      { text: "On the selected cycle A → B → C → A, each person takes the bundle of the person they envy. The people do not move: A gets y, B gets z, and C gets x." },
      { text: "All three gain in their own valuations: A goes from 2 to 6, B from 2 to 5, and C from 3 to 7." },
      { text: "Before rotating, the largest envy is the extra edge A → C (8 − 2 = 6). After rotating, A → B is the only edge: A values B’s z at 8 and their own y at 6.", math: "8 - 6 = 2" },
      { text: "Source for the cycle-rotation argument: §2, printed p.126, Lemma 2.2. The values are synthetic." },
    ]);
    const el = frame({
      id: "rotate-bundles", kicker: "DIAGNOSIS / 02", title: "Rotate the bundles, not the people",
      lead: "Give each person the bundle at the tip of their chosen envy arrow.",
      visual: host, previewScene: scenes[0], previewFocus: [.02, .07, .67, .85],
      detail: [matrix, readout, h("div", { class: "lab-actions" }, toggle, math)],
      source: "§2 · printed p.126 · Lemma 2.2", synthetic: true,
    });
    const steps = CracktroViz.story({
      el, host, scenes, duration: 680,
      describe: [`A gets y, B gets z, and C gets x. ${readings[1]}`],
      onStep(i) {
        readout.textContent = readings[i];
        toggle.textContent = i ? "Reset bundles" : "Rotate bundles";
      },
    });
    toggle.addEventListener("click", () => window.CracktroDeck.deck().step(steps.current() ? -1 : 1));
    return {
      el, group: "diagnosis",
      notes: "What: Rotate x, y, and z along one chosen synthetic envy cycle without moving any person.\nWhy: Each cycle member gets a strictly preferred bundle, but envy can remain.\nWhen: Ask which bundle A gets before advancing; then point to the remaining A → B edge.",
      ...steps,
    };
  },
});
