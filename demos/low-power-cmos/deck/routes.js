window.CracktroDeck.slide({
  id: "routes",
  scope: true,
  build({ hbib, h, frame, art, text, label, rect, line, dot, reveal, plot, plotMark }) {
    const leads = [
      "One adder and one comparator must finish a whole sample before the next beat.",
      "Give each lane two beats. Stagger the lanes so one still finishes on every beat.",
      "Put a latch between the operations so each beat only has to fit the slower stage.",
    ];
    const descriptions = [
      "A single path adds A and B and compares the sum with C. Samples 1 through 4 finish on consecutive beats.",
      "Independent samples 1 and 3 use lane one, and samples 2 and 4 use lane two. Each lane runs at half the original clock rate. Their outputs alternate, giving one result per beat in steady state.",
      "The adder and comparator work on different samples in the same beat. A latch holds the sum and a matching delay holds that sample's C. The first result takes two beats; once full, the pipeline finishes one per beat.",
    ];
    const lead = h("span", {}, leads[0]);
    const wire = d => line(d, "rail");
    const route = d => line(d, "pulse draw", { pathLength: 1 });
    const block = (x, y, width, name, cls = "") => [
      rect(x, y - 25, width, 50, "rule", 7),
      label(x + width / 2, y + 7, name, cls, "middle"),
    ];
    const bit = (x, y, value, cls) => label(x, y, value, cls);
    const side = (step, name, paths, note) => reveal(step, [
      label(32, 63, name, "mint"),
      ...paths,
      line("M32 355H800"),
      text(32, 405, note, "small muted"),
    ], step);

    const start = 1016, beat = 96;
    const tile = (col, span, y, value, color, edge) => [
      rect(start + col * beat + (edge === "start" ? 0 : 5), y, span * beat - (edge ? 5 : 10), 42,
        `${color} grow`, edge ? 0 : 5, plotMark),
      label(start + (col + span / 2) * beat, y + 28, value, "ink", "middle"),
    ];
    const row = (y, name, values, color) => [
      label(892, y + 28, name, "muted"),
      ...values.flatMap((id, i) => tile(i, 1, y, id, color)),
    ];
    const samples = ["1", "2", "3", "4"];
    const visual = art(descriptions[0], [
      rect(0, 12, 834, 439, "panel", 15),
      rect(860, 12, 580, 439, "panel", 15),
      side(0, "01 / SINGLE PATH", [
        bit(45, 202, "A, B", "sky"), bit(64, 283, "C", "sky"),
        route("M112 195H160M302 195H500M654 195H786m-12-9 12 9-12 9"),
        wire("M112 276H424V212H500"),
        ...block(160, 195, 142, "ADD", "sky"),
        ...block(500, 195, 154, "COMPARE", "sky"),
        label(786, 159, "RESULT", "mint", "end"),
      ], "The longest path goes through both operations."),
      side(1, "02 / TWO ALTERNATING LANES", [
        label(39, 114, "SAMPLE NO.", "muted"),
        label(789, 115, "RESULT", "mint", "end"),
        bit(39, 173, "1 · 3 · 5 …", "sky"), bit(39, 269, "2 · 4 · 6 …", "amber"),
        ...[166, 262].flatMap(y => [
          route(`M174 ${y}H216M348 ${y}H464`),
          wire(`M421 ${y + 35}H442V${y + 16}H464`),
          bit(399, y + 42, "C", "muted"),
          ...block(216, y, 132, "ADD"),
          ...block(464, y, 154, "COMPARE"),
        ]),
        route("M618 166H646L696 214M618 262H646L696 214H786m-12-9 12 9-12 9"),
        dot(696, 214, 6, "mint"),
      ], "Two copies; each lane runs at half the original clock."),
      side(2, "03 / TWO PIPELINE STAGES", [
        label(260, 119, "STAGE 1", "sky", "middle"),
        label(573, 119, "STAGE 2", "amber", "middle"),
        line("M410 139V166m0 58V248m0 56v17", "rule", { "stroke-dasharray": "6 7" }),
        bit(45, 202, "A, B", "sky"), bit(64, 283, "C", "sky"),
        route("M112 195H160M302 195H350M470 195H500M654 195H786m-12-9 12 9-12 9"),
        wire("M112 276H350M470 276H482V212H500"),
        ...block(160, 195, 142, "ADD", "sky"),
        ...block(350, 195, 120, "LATCH", "mint"),
        ...block(350, 276, 120, "DELAY C", "mint"),
        ...block(500, 195, 154, "COMPARE", "amber"),
        label(786, 159, "RESULT", "mint", "end"),
      ], "Latch the sum and delay its C to keep the pair together."),
      label(892, 63, "ONE RESULT PER BEAT", "mint"),
      ...[0, 1, 2, 3, 4].map(i => line(`M${start + i * beat} 130V365`)),
      ...samples.map((id, i) => label(start + (i + .5) * beat, 116, `BEAT ${id}`, "muted", "middle")),
      plot("route-timing", [
        reveal(0, row(204, "ADD+TEST", samples, "sky"), 0),
        reveal(1, [
          label(892, 190, "LANE 1", "sky"),
          label(892, 258, "LANE 2", "amber"),
          ...tile(0, 1, 162, "… 1", "sky", "start"),
          ...tile(1, 2, 162, "3", "sky"),
          ...tile(3, 1, 162, "5 …", "sky", "end"),
          ...tile(0, 2, 230, "2", "amber"),
          ...tile(2, 2, 230, "4", "amber"),
        ], 1),
        reveal(2, [
          ...row(162, "ADD", ["2", "3", "4", "5"], "sky"),
          ...row(230, "TEST", samples, "amber"),
        ], 2),
        line("M892 297H1400"),
        reveal(0, row(318, "OUT", samples, "mint")),
      ]),
      label(892, 405, "AFTER STARTUP · FIRST RESULT CAN TAKE LONGER", "muted"),
    ], "0 0 1440 470");

    const { el, enter, onNext, onPrev, still, steps, stepNav } = frame({
      kicker: "ARCHITECTURE / 01",
      title: "Keep one result per beat",
      lead, visual, focus: [0, 0, .58, 1],
      source: [hbib("chandrakasan-1992", "CHANDRAKASAN, SHENG & BRODERSEN (1992)"), " · FIGS. 7–9, PP. 480–481 · SCHEMATIC TIMING"],
      steps: descriptions.slice(1),
      onStep(n) {
        lead.textContent = leads[n];
        visual.setAttribute("aria-label", descriptions[n]);
      },
    });
    return {
      el, enter, onNext, onPrev, still, steps, stepNav,
      notes: "What: Follow the sample numbers; each sample adds A and B, then compares the sum with its own C.\nWhy: Alternating independent samples lets each lane run at half rate. Splitting one path lets the adder and comparator overlap different samples; the latch also needs a matching delay on C. Equal output rate does not mean equal time from input to output.\nWhen: Once the output row is understood, ask what the added hardware buys on the next slide.",
      group: "Architecture",
    };
  },
});
