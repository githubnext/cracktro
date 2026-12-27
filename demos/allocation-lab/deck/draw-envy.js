window.CracktroDeck.slide({
  id: "draw-envy",
  scope: true,
  css: `
    .lab-board [data-viz-group="mono"] { font-size: 20px; letter-spacing: .08em; }
    .lab-board [data-viz-group="panel"] { stroke: none; }
    .lab-board [data-viz-id="target"] { font-size: 44px; font-weight: 800; }
    .lab-frame .lab-readout { min-height: 4.9em; }
  `,
  build: ({ h, board, frame, mathButton }) => {
    const readings = [
      "Jo owns x; Sam owns y. Compare the two marks on each person's ruler.",
      "Jo → Sam only. Jo values Sam’s y at 5 and their own x at 2. Sam does not envy Jo.",
    ];
    const descriptions = [
      "Jo owns x and values x at 2 and y at 5. Sam owns y and values x at 0 and y at 4.",
      "Jo's ruler extends from their own x at 2 through Sam's y at 5 into an arrow pointing to Sam, a difference of 3. Sam's ruler has no arrow: Jo's x at 0 is below Sam's own y at 4.",
    ];
    const { host, scene, rect, text, line } = board(1024, 570);
    const position = value => 265 + 89 * value;
    const ruler = (name, bundle, y) => [
      rect(name, 36, y - 122, 952, 217, "panel"),
      text(`${name}-ruler`, 64, y - 81, `${name}'S RULER`, "mono", "ink", "start"),
      text(`${name}-owns`, 64, y - 36, `Owns ${bundle}`, "value", "cool", "start"),
      line(`${name}-axis`, [[position(0) - 17, y], [position(5) + 17, y]], "rule", 3),
      Array.from({ length: 6 }, (_, n) => line(`${name}-${n}`, [[position(n), y - 10], [position(n), y + 10]], "rule", 3)),
    ];
    const mark = (id, bundle, value, y, own, crossing = false) => {
      const x = position(value), tone = own ? "cool" : "ink";
      return [{ kind: "circle", id, x, y, r: 9, fill: crossing ? "none" : "var(--lab-paper)",
        stroke: `var(--lab-${crossing ? "hot" : tone})`, strokeWidth: own ? 4 : 3 },
        text(`${id}-value`, x, y + 47, `${bundle} = ${value}`, "value", tone)];
    };
    const scenes = descriptions.map((summary, i) => {
      const end = i ? 848 : position(2);
      return scene(`Two value rulers, one envy arrow. ${summary}`,
        rect("frame", 2, 2, 1020, 566), text("mode", 35, 42, i ? "ENVY GRAPH" : "VALUES", "mono", "cool", "start"),
        ruler("JO", "x", 205), ruler("SAM", "y", 442),
        line("shaft", [[position(2), 205], [end, 205]], "hot", 8),
        { ...line("tip", [[end - 23, 188], [end, 205], [end - 23, 222]], "hot", 8), opacity: i },
        text("target", 869, 205, "Sam", "name", "ink", "start"),
        mark("jo-x", "x", 2, 205, true), mark("jo-y", "y", 5, 205, false, i === 1),
        mark("sam-x", "x", 0, 442, false), mark("sam-y", "y", 4, 442, true),
        i ? [text("positive", position(3.5), 155, "5 − 2 = 3", "value", "hot"),
          text("negative", position(2), 398, "0 − 4 = −4", "value"), text("none", 854, 442, "NO ARROW")] : []);
    });
    const readout = h("p", { class: "lab-readout", role: "status" });
    const toggle = h("button", { type: "button" });
    const math = mathButton("Which way does the arrow point?", [
      { text: "Compare both bundles using only the potential envier’s values." },
      { text: "Jo values Sam’s y at 5 and their own x at 2. The difference is positive: draw Jo → Sam.", math: "5 - 2 = 3" },
      { text: "Sam values Jo’s x at 0 and their own y at 4. The difference is negative: do not draw Sam → Jo.", math: "0 - 4 = -4" },
      { text: "Source for the envy-graph definition: §2, printed p.126. The values are synthetic." },
    ]);
    const el = frame({
      id: "draw-envy", kicker: "DIAGNOSIS / 01", title: "Draw envy from the envier",
      lead: "The arrow starts with the person who wants someone else’s bundle.",
      visual: host, previewScene: scenes[0], previewFocus: [.03, .14, .94, .76],
      detail: [readout, h("div", { class: "lab-actions" }, toggle, math)],
      source: "§2 · printed p.126", synthetic: true,
    });
    const steps = CracktroViz.story({
      el, host, scenes, describe: [readings[1]],
      onStep(i) {
        readout.textContent = readings[i];
        toggle.textContent = i ? "Show values" : "Show envy graph";
      },
    });
    toggle.addEventListener("click", () => window.CracktroDeck.deck().step(steps.current() ? -1 : 1));
    return {
      el, group: "diagnosis",
      notes: "What: In this synthetic example, extend Jo's ruler from x = 2 through y = 5 to Sam; Sam's ruler has no arrow.\nWhy: Each person's own values determine whether an arrow leaves them.\nWhen: Ask which ruler will produce an arrow before showing the graph.",
      ...steps,
    };
  },
});
