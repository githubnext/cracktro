window.CracktroDeck.slide({
  id:"route", scope:true,
  css:`
    .route-controls { display:flex; align-items:center; gap:20px; }
    .route-controls button:first-child { min-width:345px; }
    .route-chart { display:block; width:100%; height:416px; }
    .route-pipe { fill:none; stroke:var(--rule); stroke-width:5; }
    .route-flow { fill:none; stroke:var(--teal); stroke-linecap:round; --cr-tween:stroke-width .45s ease-out, opacity .45s ease-out; }
    .route-lane { --cr-tween:transform .45s ease-out, opacity .45s ease-out; }
    .route-spill { fill:var(--amber); --cr-tween:width .45s ease-out, opacity .45s ease-out; }
    .route-outcome { display:block; font-size:29px; min-height:49px; }
    .route-evidence { border-top:2px solid var(--rule); padding-top:12px; color:var(--muted); font-size:25px; }
    .route-evidence strong { color:var(--ink); }
  `,
  build({ h, s, hbib, frame, chart, labels, button, showMath, stepper, preview }) {
    const offered = 12;
    const capacity = 10;
    const outputs = ["A", "B", "C", "D"];
    const units = rate => `${rate / 10}`;
    const split = offered / outputs.length;
    const pooled = 100 * offered / (outputs.length * capacity);
    const backlog = rate => Math.max(0, rate - capacity);
    const evidence = "PRV2 modeled aggregate demand: approx. 25% of installed vs 7% of ideal-full bisection capacity.";
    const beats = [
      "Split the load across four outputs. Each stays below its service rate, so no queue grows.",
      "Assign the same load to output A. Backlog grows there while B, C, and D are idle.",
    ];
    const text = labels(740, 32);
    const header = (x, value, y = 35) => text(x, y, value, 24, "var(--muted)");
    const lanes = outputs.map((name, index) => {
      const center = 107 + index * 80;
      const d = `M340 227 C535 227 495 ${center} 680 ${center} H873`;
      const pipe = s("path", { d, class:"route-pipe" });
      const flow = s("path", { d, class:"route-flow cr-motion" });
      const spill = s("rect", { x:769, y:-8, width:0, height:16, rx:6, class:"route-spill cr-motion" });
      const load = text(922, 11, "");
      const result = text(1226, 11, "");
      const gate = s("g", { class:"route-lane cr-motion", "data-cr-chart-mark":"" },
        spill,
        s("rect", { x:860, y:-25, width:17, height:50, rx:3, fill:"var(--ink)" }),
        text(835, -24, name, 24, "var(--ink)", "middle"),
        load, result);
      return { center, pipe, flow, spill, gate, load, result };
    });
    const art = chart(1664, 416, { class:"route-chart" },
      ...lanes.map(lane => lane.pipe),
      ...lanes.map(lane => lane.flow),
      ...lanes.map(lane => lane.gate),
      header(22, "POOLED OFFERED / CAPACITY"),
      s("rect", { x:18, y:148, width:325, height:156, rx:22, fill:"var(--paper)", stroke:"var(--teal)", "stroke-width":4 }),
      text(44, 227, `${pooled}%`, 76, "var(--teal)"),
      text(46, 273, `${units(offered)} of ${units(capacity * outputs.length)} units/ms`, 29),
      header(922, "OFFERED VS SERVICE"),
      header(1226, "BACKLOG GROWTH"),
      header(922, "units/ms", 63),
      header(1226, "units/ms", 63));
    preview(art, "visual");
    const outcome = h("strong", { class:"route-outcome", "aria-live":"polite" });
    const toggle = button("Split across outputs", () => nav.current() === 2 ? nav.onPrev() : nav.onNext());
    const math = showMath({
      title:"Same numerator, different questions",
      steps:() => [
        { text:"Synthetic routing example (this slide, Dossier S2). O is total offered rate, C is service rate per output, and N is the number of outputs. Rates are in abstract units/ms. Fixed service, no feedback.", math:"pooled offered share (%) = 100 * O / (N * C)" },
        { text:"Both assignments have the same pooled offered share. This is offered demand, not measured carried traffic.", math:`100 * ${units(offered)} / (${outputs.length} * ${units(capacity)}) = ${pooled}%` },
        { text:`${nav.current() === 1 ? "Current assignment: split." : nav.current() === 2 ? "Current assignment: all to A." : "Compare the two assignments."} The backlog growth rate is the positive part of offered rate a minus a gate's service rate C. It does not specify queue size or latency.`, math:"growth = max(0, a - C)" },
        { text:"Split: each output gets an equal share and no queue grows.", math:`a = ${units(offered)} / ${outputs.length} = ${units(split)}; growth = max(0, ${units(split)} - ${units(capacity)}) = 0 units/ms` },
        { text:"Assigned: A receives all demand. The other outputs receive none and do not grow queues.", math:`A: max(0, ${units(offered)} - ${units(capacity)}) = ${units(backlog(offered))} units/ms; B–D: max(0, 0 - ${units(capacity)}) = 0` },
        { text:"Different metric: Benson, Akella & Maltz (IMC 2010), PDF p. 12, section 7.1, Figure 16. T is aggregate server-generated traffic treated as if it all leaves its rack. C_inst is installed core capacity treated as a pool; C_full is the ideal non-oversubscribed capacity, based on aggregate server interface capacity.", math:"installed ratio (%) = 100 * T / C_inst; ideal-full ratio (%) = 100 * T / C_full" },
        { text:"PRV2 is the largest pair in Figure 16. The chart gives approximate percentages, not raw numerator or denominator values or a specified time statistic. These are modeled pooled demand ratios, not measured path load or the synthetic example.", math:"100 * (T / C_inst) ≈ 25%; 100 * (T / C_full) ≈ 7%" },
      ],
    });
    const el = frame("Dashboard / Follow the route", "Check the output, not just the pool",
      "SYNTHETIC · Same offered traffic, same output capacities. Change only the assignment.",
      h("div", {}, h("div", { class:"route-controls" }, toggle, math), art, outcome,
        h("div", { class:"route-evidence" },
          h("p", {}, h("strong", {}, "Paper comparison · "), evidence),
          h("p", {}, "Assumes shared core capacity; not measured per-link utilization. Time statistic unspecified."))),
      h("span", {}, hbib("benson2010", "Benson, Akella & Maltz (2010)"), " · §7.1, Fig. 16"));
    const nav = stepper(2, { el, describe:beats, onStep(step) {
      lanes.forEach(({ center, pipe, flow, spill, gate, load, result }, index) => {
        const rate = step === 1 ? split : index === 0 ? offered : 0;
        const growth = backlog(rate);
        pipe.style.opacity = flow.style.opacity = step ? "1" : "0";
        flow.style.strokeWidth = String(rate * 3);
        gate.style.opacity = step || index === 0 ? "1" : "0";
        gate.style.transform = `translateY(${step ? center : 227}px)`;
        spill.style.width = `${step === 2 ? growth * 42 : 0}px`;
        spill.style.opacity = step === 2 && growth ? "1" : "0";
        load.textContent = step ? `${units(rate)} vs ${units(capacity)}` : "Not assigned";
        result.textContent = !step ? "—" : growth ? `+${units(growth)} · queues` : rate ? "0 · no queue" : "0 · idle";
        result.setAttribute("fill", growth && step === 2 ? "var(--amber)" : "var(--ink)");
        gate.setAttribute("aria-hidden", String(!step && index !== 0));
      });
      toggle.textContent = step === 1 ? "Send all traffic to A" : "Split across outputs";
      outcome.textContent = [
        "The pooled number doesn't say which gate the traffic can reach.",
        `Split: ${units(split)} to each gate serving ${units(capacity)} units/ms → no queue growth.`,
        `Split: ${units(split)} vs ${units(capacity)} at each, no growth. Assigned: ${units(offered)} vs ${units(capacity)} at A, backlog grows ${units(backlog(offered))} units/ms.`,
      ][step];
      art.setAttribute("aria-label", `Synthetic. ${units(offered)} of ${units(capacity * outputs.length)} units per millisecond offered, ${pooled}% of pooled capacity. ${step ? beats[step - 1] : outcome.textContent}`);
    } });
    return { el, group:"dashboard", stepNav:true, ...nav,
      notes:"What: Split the same synthetic offered rate across four outputs, then assign it entirely to A.\nWhy: A grows a queue even though pooled offered demand is unchanged. Figure 16 is a different pooled-capacity model, not a link measurement.\nWhen: Pause on the equal split, then switch the routing and point out the idle outputs. Check the affected output before blaming the busiest group of links.",
    };
  },
});
