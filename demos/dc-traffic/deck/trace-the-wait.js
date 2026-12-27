window.CracktroDeck.slide({
  id: "trace-the-wait",
  scope: true,
  css: `
    .wait-board { display:grid; grid-template-rows:387px auto 1fr; gap:16px; height:100%; }
    .wait-trace { width:100%; height:100%; display:block; }
    .wait-pick { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px; }
    .wait-pick button { text-align:left; display:grid; gap:4px; align-content:start; border-color:var(--rule); }
    .wait-pick button[aria-pressed=true] { border-color:var(--teal); }
    .wait-pick small { font-size:24px; font-weight:500; color:inherit; }
    .wait-answer { border-left:6px solid var(--teal); padding:4px 20px; font-size:29px; }
    .wait-answer strong { font-size:34px; }
    .wait-probe { --cr-tween:opacity .36s ease-out, stroke-dashoffset .5s ease-out; }
  `,
  build({ frame, h, s, hbib, chart, labels, button, preview, stepper }) {
    const text = labels(690, 33);
    const centered = (x, y, value, size, fill) => text(x, y, value, size, fill, "middle");
    const line = (d, stroke, width, attrs = {}) =>
      s("path", { d, fill:"none", stroke, "stroke-width":width, ...attrs });
    const probe = (d, color) => line(d, color, 9, {
      pathLength:1, "stroke-dasharray":1, "stroke-dashoffset":1,
      class:"wait-probe cr-motion", "data-cr-chart-mark":"",
    });
    const queue = probe("M520 283H762L800 264H1320L1358 283H1494", "var(--teal)");
    const dependency = probe("M1144 324H1494", "var(--amber)");
    const probes = s("g", { class:"wait-probe cr-motion", "data-cr-chart-mark":"" },
      s("rect", { x:1144, y:249, width:176, height:97, fill:"var(--rule)", opacity:.4 }),
      line("M1144 249V346M1320 249V346", "var(--muted)", 2, { "stroke-dasharray":"5 7" }),
      queue, dependency,
      text(96, 284, "Outgoing-port queue depth", 30, "var(--teal)"),
      text(96, 334, "Dependency span", 30, "var(--amber)"),
      centered(1232, 381, "Possible overlap", 30));

    const art = chart(1664, 387, { class:"wait-trace" },
      s("rect", { x:0, y:3, width:286, height:51, rx:8, fill:"none", stroke:"var(--rule)", "stroke-width":2 }),
      centered(143, 37, "QUIET DASHBOARD", 23, "var(--muted)"),
      text(1664, 37, "SYNTHETIC REQUEST / NOT TO SCALE", 23, "var(--muted)", "end"),
      centered(520, 112, "Possible output-queue wait", 32, "var(--teal)"),
      centered(1144, 112, "Possible dependency wait", 32, "var(--amber)"),
      line("M96 169H344M696 169H968M1320 169H1568", "var(--ink)", 5),
      line("M344 169H696", "var(--teal)", 9, { "stroke-dasharray":"18 13" }),
      line("M968 169H1320", "var(--amber)", 9, { "stroke-dasharray":"18 13" }),
      line("M472 194V143H568V194", "var(--teal)", 8),
      s("rect", { x:502, y:158, width:36, height:22, rx:3, fill:"var(--teal)" }),
      s("path", { d:"M1144 146L1167 169L1144 192L1121 169Z", fill:"var(--paper)", stroke:"var(--amber)", "stroke-width":6 }),
      s("circle", { cx:96, cy:169, r:8, fill:"var(--ink)" }),
      line("M1547 155L1568 169L1547 183", "var(--ink)", 5),
      text(96, 228, "Request starts", 28),
      text(1568, 228, "Response", 28, "var(--ink)", "end"),
      probes);

    const choices = [
      ["Dashboard rollup", "Average link use + tail latency"],
      ["Request + output + dependency", "Align the trace, queue and span"],
      ["Switch counters only", "Discards + link utilization"],
    ];
    const verdicts = [
      ["The averages hide this request.", "The rollup cannot place either wait on the request timeline."],
      ["Put both suspects on the same clock.", "Queue buildup and a long dependency call can overlap. Timing is a clue, not proof."],
      ["The switch sees only one side.", "Discard counters cannot tell you whether the dependency was slow."],
    ];
    const heading = h("strong");
    const detail = h("p");
    const answer = h("div", { class:"wait-answer", "aria-live":"polite" }, heading, detail);
    const buttons = choices.map(([label, hint], index) => {
      const control = button(label, () => show(index));
      control.append(h("small", {}, hint));
      return control;
    });
    function show(index) {
      const aligned = index === 1;
      buttons.forEach((control, i) => control.setAttribute("aria-pressed", String(i === index)));
      probes.style.opacity = aligned ? "1" : "0";
      [queue, dependency].forEach(mark => { mark.style.strokeDashoffset = aligned ? "0" : "1"; });
      [heading.textContent, detail.textContent] = verdicts[index] ??
        ["Which telemetry would separate the waits?", "Pick the bundle you would ask for on call."];
      art.setAttribute("aria-label", `A synthetic request timeline marks a possible wait at an output gate and a possible dependency wait.${aligned ? " The queue and dependency checks share a clock; the shaded interval shows where the two could overlap." : ""}`);
    }

    preview(art, "visual");
    const el = frame("Finale / Diagnose the slow request", "Trace the wait, not the average",
      "In the study, links with low average use still recorded discards.",
      h("div", { class:"wait-board" }, art, h("div", { class:"wait-pick" }, ...buttons), answer),
      h("span", {}, hbib("benson2010", "Benson, Akella & Maltz"), " · Discards and link use · Fig. 12"));
    return {
      el, group:"finale", stepNav:true,
      notes:"What: Revisit the opening output gate on a synthetic slow request and choose a telemetry bundle.\nWhy: The paper found discards on links with low average use but cannot locate either wait on this request.\nWhen: Pause for a choice, then align the actual egress queue and dependency span; both can contribute.",
      ...stepper(1, { el, onStep: step => show(step ? 1 : -1),
        describe:["Align the actual output queue and dependency span to the slow request; timing supports a hypothesis, not proof."] }),
    };
  },
});
