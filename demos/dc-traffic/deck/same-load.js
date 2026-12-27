window.CracktroDeck.slide({
  id:"same-load", scope:true,
  css:`
    .load-stage { display:grid; grid-template-rows:64px 462px 64px; gap:19px; }
    .load-bar { display:flex; align-items:center; justify-content:space-between; gap:28px; }
    .load-badge { color:var(--teal); border:2px solid currentColor; border-radius:10px; padding:8px 18px; font-weight:720; }
    .load-spec { color:var(--muted); font-size:27px; }
    .load-chart { display:block; width:100%; height:462px; }
    .load-control { display:flex; align-items:center; gap:20px; }
    .load-result { font-size:30px; font-weight:640; }
    .load-split { fill:var(--teal); opacity:.06; }
    .load-motion { transition:transform .52s ease, opacity .42s ease; }
    html.motion-off .load-motion, .cr-still .load-motion { transition:none; }
    @media (prefers-reduced-motion:reduce) { .load-motion { transition:none; } }
  `,
  build({ frame, h, s, hbib, preview, stepper, button, showMath, chart, labels, linear, arrowHead, uid, url, ink, muted, teal, amber, rule }) {
    const windowMs = 100, capacity = 1, limit = 2;
    const lanes = [
      { name:"A / Steady", rate:.2, duration:windowMs },
      { name:"B / Short rush", rate:4, duration:5 },
    ];
    const replayEnd = lanes[1].duration;
    function totals({ rate, duration }, ms) {
      const active = Math.min(ms, duration);
      const offered = rate * active;
      const excess = Math.max(0, (rate - capacity) * active);
      const dropped = Math.max(0, excess - limit);
      const queued = Math.max(0, Math.min(limit, excess) - capacity * (ms - active));
      return { dropped, queued, carried:offered - queued - dropped };
    }
    const percent = units => `${Math.round(units / (windowMs * capacity) * 100)}%`;
    const text = labels(720, 36), small = labels(550, 26);
    const { position:timeX } = linear([0, windowMs], [0, 348]);
    const { position:rateY } = linear([0, lanes[1].rate], [186, 119]);
    const tip = uid("load-arrow");
    const mark = { class:"load-motion", "data-cr-chart-mark":"" };
    const line = (d, stroke, attrs = {}) => s("path", { d, stroke, "stroke-width":3, fill:"none", ...attrs });
    const arrow = (from, to) => line(`M${from} 253H${to}`, teal, { "marker-end":url("load-arrow") });
    const panels = lanes.map((lane, i) => {
      const { name, rate, duration } = lane;
      const cursor = s("path", { ...mark, d:"M38 113V192", stroke:ink, "stroke-width":3 });
      const queue = s("rect", { ...mark, x:401, y:232, width:128, height:42, rx:6, fill:teal });
      const dropLabel = text(600, 348, "", 30, amber);
      const spill = s("g", { ...mark },
        line("M546 270v66h40", amber, { "stroke-dasharray":"7 5" }), dropLabel);
      const outcome = text(38, 420, "");
      const queueLabel = small(401, 313, "");
      const width = timeX(duration);
      const group = s("g", { transform:`translate(${i * 844} 0)` },
        s("rect", { class:"load-split", width:820, height:459, rx:20 }),
        text(38, 56, name),
        small(38, 100, `Arrivals: ${rate} units/ms${i ? ` for ${duration} ms` : " throughout"}`, 26, muted),
        line("M38 186H386", rule),
        s("rect", { x:38, y:rateY(rate), width, height:186-rateY(rate), fill:teal }),
        cursor,
        small(38, 217, "0", 22, muted),
        small(386, 217, `${windowMs} ms`, 22, muted, "end"),
        arrow(38, 384),
        queue,
        s("rect", { x:401, y:232, width:128, height:42, rx:6, fill:"none", stroke:teal, "stroke-width":3 }),
        line("M465 232v42", teal, { "stroke-dasharray":"4 4" }),
        queueLabel,
        arrow(548, 615),
        s("rect", { x:631, y:223, width:82, height:60, rx:10, fill:teal }),
        small(672, 262, "Gate", 24, "var(--paper)", "middle"),
        arrow(727, 781),
        spill,
        line("M38 365H782", rule),
        outcome);
      return { group, cursor, queue, spill, dropLabel, outcome, queueLabel };
    });
    const visual = chart(1664, 462, { class:"load-chart" },
      s("defs", {}, arrowHead(tip, teal, 3)), ...panels.map(p => p.group));
    const result = h("p", { class:"load-result", "aria-live":"polite" });
    const play = button("Replay both", () => {
      if (!guide.onNext()) guide.reset();
    });
    const math = showMath({ title:"Same offered load, different carried load", steps:[
      { text:"This is Dossier experiment S1: a synthetic, fixed-rate finite fluid queue, not a reproduction. Benson, Akella & Maltz (2010), section 6.3.2 and Figure 12, compare utilization on links with discards; they do not measure this replay." },
      { text:"W is the observation window (ms), C is a gate's service rate (units/ms), B is queue capacity (units), r is the arrival rate during d active milliseconds. Both start empty. There is no feedback or retry.",
        math:"W = 100 ms; C = 1 unit/ms; B = 2 units" },
      { text:"Offered units O are rate times active duration. The denominator is the full window's service capacity for each gate.",
        math:"O_A = 0.2 × 100 = 20; O_B = 4 × 5 = 20; O/(C × W) = 20/100 = 20%" },
      { text:"Excess E arrives faster than a gate can serve it. The queue holds up to B; the rest is dropped (D).",
        math:"E = max(0, (r − C) × d); Q = min(B, E); D = E − Q" },
      { text:"The steady gate never exceeds capacity. When the short rush ends, its queue is full.",
        math:"E_A = 0, Q_A = 0, D_A = 0; E_B = (4 − 1) × 5 = 15, Q_B = 2, D_B = 13" },
      { text:"The burst queue drains in 2 ms after arrivals stop; both queues are empty at the end. Divide units actually served by the same full-window capacity.",
        math:"Q_B/C = 2/1 = 2 ms; U_A = (20 − 0)/100 = 20%; U_B = (20 − 13)/100 = 7%" },
      { text:"These exact values are for the constructed inputs only. They do not estimate production burst size, loss, latency, or the cause of the paper's discards." },
    ] });
    const el = frame("SYNTHETIC / TWO IDENTICAL GATES", "Look past the average: one queue spills",
      "A slow service, a quiet dashboard. Both gates get the same offered load. Which one spills?",
      h("div", { class:"load-stage" },
        h("div", { class:"load-bar" },
          h("p", { class:"load-badge" }, `${percent(lanes[0].rate * lanes[0].duration)} offered at each gate`),
          h("p", { class:"load-spec" }, `${windowMs} ms window · Each gate serves ${capacity} unit/ms and holds ${limit} in its queue`)),
        preview(visual, "visual"),
        h("div", { class:"load-control" }, play, result, math)),
      [hbib("benson2010", "Network Traffic Characteristics of Data Centers in the Wild"), " · IMC 2010 · Model, not measurement"]);
    const guide = stepper(2, {
      el,
      describe:[
        "At 5 ms the steady queue is empty, but the short rush fills its queue and drops 13 units.",
        "After 100 ms both queues are empty: steady drops 0 and carries 20%; the rush drops 13 and carries 7%.",
      ],
      onStep(step) {
        const ms = [0, replayEnd, windowMs][step];
        const details = panels.map(({ cursor, queue, spill, dropLabel, outcome, queueLabel }, i) => {
          const { dropped, queued, carried } = totals(lanes[i], ms);
          cursor.style.transform = `translateX(${timeX(ms)}px)`;
          queue.style.transformOrigin = "401px 0";
          queue.style.transform = `scaleX(${queued / limit})`;
          const spilling = step === 1 && dropped > 0;
          spill.style.opacity = spilling ? "1" : "0";
          dropLabel.textContent = spilling ? `${dropped} dropped` : "";
          const occupancy = `Queue: ${queued} / ${limit}`;
          const footer = step === 2 ? `${dropped} dropped units · ${percent(carried)} carried`
            : step === 1 ? (dropped ? "Queue full at end of rush" : "Arrivals pass without waiting") : "";
          queueLabel.textContent = occupancy;
          outcome.textContent = footer;
          return `${lanes[i].name}. ${occupancy}. ${footer}${step === 1 && dropped ? `. ${dropped} dropped units` : ""}`;
        });
        visual.setAttribute("aria-label", `Synthetic comparison at ${ms} ms. ${details.join(" ")}`);
        play.textContent = ["Replay both", "Finish replay", "Reset replay"][step];
        result.textContent = ["Make your prediction before you replay.", "5 ms in: one gate has already spilled.", "100 ms: both queues are empty. Same offered load, different carried load."][step];
      },
    });
    return { el, group:"intro", ...guide,
      notes:"What: Two synthetic arrivals feed identical finite queues at the same offered average.\nWhy: A short rush can overflow a queue even when the whole-window average looks quiet. This does not establish what caused any measured discards.\nWhen: Ask for a prediction first, show the queues at 5 ms, then freeze both drop totals and carried averages." };
  },
});
