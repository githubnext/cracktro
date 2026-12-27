window.CracktroDeck.slide({
  id:"route", scope:true, graph:{ signals:{ clock:{ source:"ambient" } } },
  css:`
    .route-controls { display:flex; align-items:center; gap:20px; }
    .route-controls button:first-child { min-width:345px; }
    .route-chart { display:block; width:100%; height:416px; }
    .route-pipe { fill:none; stroke:var(--rule); stroke-width:5; }
    .route-flow { fill:none; stroke:var(--teal); stroke-linecap:butt; stroke-dasharray:22 10; --cr-tween:stroke-width .45s ease-out, opacity .45s ease-out; }
    .dc.active .route-flow { animation:route-packets .625s linear 8 paused; }
    @keyframes route-packets { from { stroke-dashoffset:0; } to { stroke-dashoffset:-32; } }
    html.motion-off .dc .route-flow, .dc.cr-still .route-flow { animation:none; }
    @media (prefers-reduced-motion:reduce) { .dc.active .route-flow { animation:none; } }
    .route-lane { --cr-tween:transform .45s ease-out, opacity .45s ease-out; }
    .route-buffer { fill:none; stroke:var(--muted); stroke-width:2; stroke-dasharray:5 5; }
    .route-queue { fill:var(--amber); }
    .route-outcome { display:block; font-size:29px; min-height:49px; }
    .route-evidence { border-top:2px solid var(--rule); padding-top:12px; color:var(--muted); font-size:25px; }
    .route-evidence strong { color:var(--ink); }
  `,
  build({ h, s, hbib, frame, chart, labels, button, showMath, stepper, preview }) {
    const seed = 2010, lanesN = 4, service = 10, buffer = 40, horizon = 200, coins = 24, msPerSimMs = 25;
    const meanOffered = coins / 2;
    const pooled = 100 * meanOffered / (lanesN * service);
    const names = ["A", "B", "C", "D"];
    const fmt = value => window.CracktroMeasurements.format({ value, digits:0 });
    const rng = start => {
      let a = start >>> 0;
      return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };
    // Discrete-time queues: each simulated ms, arrivals join a lane (or drop if its buffer is full), then each lane serves up to `service`.
    const simulation = mode => {
      const random = rng(seed);
      const lanes = names.map(() => ({ offered:0, carried:0, dropped:0, queue:0, peak:0 }));
      let t = 0, next = 0;
      return {
        lanes, mode,
        time: () => t,
        step() {
          if (t >= horizon) return false;
          let arrivals = 0;
          for (let i = 0; i < coins; i++) if (random() < .5) arrivals++;
          for (let p = 0; p < arrivals; p++) {
            const lane = lanes[mode === "split" ? next++ % lanesN : 0];
            lane.offered++;
            if (lane.queue < buffer) lane.queue++;
            else lane.dropped++;
          }
          for (const lane of lanes) {
            const served = Math.min(lane.queue, service);
            lane.queue -= served;
            lane.carried += served;
          }
          lanes.forEach(lane => { lane.peak = Math.max(lane.peak, lane.queue); });
          t++;
          return true;
        },
        total: key => lanes.reduce((sum, lane) => sum + lane[key], 0),
      };
    };
    const finished = mode => { const run = simulation(mode); while (run.step()); return run; };
    const splitFinal = finished("split");
    const beats = [
      "Start the seeded simulation with packets split across four outputs. Queues stay empty and nothing drops.",
      "Rerun the same arrivals with every packet assigned to output A. A's buffer fills and drops packets while B, C, and D idle.",
    ];
    const text = labels(740, 32);
    const header = (x, value, y = 35) => text(x, y, value, 24, "var(--muted)");
    const lanes = names.map((name, index) => {
      const center = 107 + index * 80;
      const d = `M340 227 C535 227 495 ${center} 680 ${center} H748`;
      const pipe = s("path", { d, class:"route-pipe" });
      const flow = s("path", { d, class:"route-flow", "data-cr-chart-mark":"" });
      const bufferBox = s("rect", { x:756, y:-13, width:100, height:26, rx:4, class:"route-buffer" });
      const queue = s("rect", { x:856, y:-11, width:0, height:22, rx:3, class:"route-queue" });
      const load = text(922, 11, "");
      const result = text(1250, 11, "");
      const gate = s("g", { class:"route-lane cr-motion", "data-cr-chart-mark":"" },
        bufferBox, queue,
        s("rect", { x:860, y:-25, width:17, height:50, rx:3, fill:"var(--ink)" }),
        text(806, -24, name, 24, "var(--ink)", "middle"),
        load, result);
      return { center, pipe, flow, bufferBox, queue, gate, load, result };
    });
    const clock = text(22, 396, "", 25);
    const art = chart(1664, 416, { class:"route-chart" },
      ...lanes.map(lane => lane.pipe),
      ...lanes.map(lane => lane.flow),
      ...lanes.map(lane => lane.gate),
      header(22, "POOLED OFFERED / CAPACITY"),
      s("rect", { x:18, y:148, width:325, height:156, rx:22, fill:"var(--paper)", stroke:"var(--teal)", "stroke-width":4 }),
      text(44, 222, `${pooled}%`, 76, "var(--teal)"),
      text(46, 262, `mean ${meanOffered} of ${lanesN * service}`, 29),
      text(46, 292, "packets per ms", 26, "var(--muted)"),
      clock,
      header(922, "OFFERED → CARRIED"),
      header(1250, "QUEUE · DROPPED"),
      header(922, "packets", 63),
      header(1250, `packets · buffer ${buffer}`, 63));
    preview(art, "visual");
    const outcome = h("strong", { class:"route-outcome", "aria-live":"polite" });
    let run = null, start = 0, step = 0;
    const toggle = button("Split across outputs", () => nav.current() === 2 ? nav.onPrev() : nav.onNext());
    const paint = () => {
      const done = run && run.time() >= horizon;
      lanes.forEach(({ center, pipe, flow, bufferBox, queue, gate, load, result }, index) => {
        const lane = run?.lanes[index];
        const share = !step ? 0 : step === 1 ? meanOffered / lanesN : index === 0 ? meanOffered : 0;
        pipe.style.opacity = flow.style.opacity = step ? "1" : "0";
        flow.style.strokeWidth = String(share * 3);
        bufferBox.style.opacity = step ? "1" : "0";
        gate.style.opacity = step || index === 0 ? "1" : "0";
        gate.style.transform = `translateY(${step ? center : 227}px)`;
        const width = lane ? lane.queue * 100 / buffer : 0;
        queue.setAttribute("x", String(856 - width));
        queue.setAttribute("width", String(width));
        load.textContent = lane ? `${fmt(lane.offered)} → ${fmt(lane.carried)}` : "Not assigned";
        result.textContent = !lane ? "—" : lane.offered ? `${lane.queue} queued · ${fmt(lane.dropped)} dropped` : "idle";
        result.setAttribute("fill", lane?.dropped ? "var(--amber)" : "var(--ink)");
        gate.setAttribute("aria-hidden", String(!step && index !== 0));
      });
      clock.textContent = run ? `SYNTHETIC run · t = ${run.time()} of ${horizon} ms · seed ${seed}` : "";
      const offered = run?.total("offered") ?? 0, carried = run?.total("carried") ?? 0, dropped = run?.total("dropped") ?? 0;
      outcome.textContent = !run ? "The pooled number doesn't say which gate the traffic can reach."
        : step === 1 ? `Split: ${fmt(offered)} offered → ${fmt(carried)} carried, ${fmt(dropped)} dropped${done ? "; every queue empties each ms." : "…"}`
        : done ? `Same ${fmt(offered)} packets. Split: ${fmt(splitFinal.total("carried"))} carried, ${fmt(splitFinal.total("dropped"))} dropped. All to A: ${fmt(carried)} carried, ${fmt(dropped)} dropped, ${run.lanes[0].queue} queued.`
        : `All to A: ${fmt(offered)} offered → ${fmt(carried)} carried, ${fmt(dropped)} dropped…`;
      art.setAttribute("aria-label", `Synthetic seeded simulation. Mean ${meanOffered} packets per ms offered, ${pooled}% of pooled capacity. ${outcome.textContent}`);
    };
    const advance = target => { while (run && run.time() < Math.min(target, horizon) && run.step()); paint(); };
    const math = showMath({
      title:"Same pool, different queue",
      steps:() => {
        const now = run ?? splitFinal;
        const [o, c, d, q] = ["offered", "carried", "dropped", "queue"].map(key => now.total(key));
        return [
          { text:`Result at t = ${now.time()} ms (${now.mode === "split" ? "split" : "all to A"}): ${fmt(o)} offered, ${fmt(c)} carried, ${fmt(d)} dropped, ${q} still queued. SYNTHETIC seeded simulation on this slide, after Dossier experiment S2; not the paper's data.` },
          { text:"Parameters: `N` outputs, each serving `mu` packets per simulated ms, with a buffer of `B` packets. Each ms, arrivals `a_t` count heads in 24 fair coin flips from seed 2010, so both assignments see the identical arrival sequence.", math:`N = ${lanesN}; mu = ${service}; B = ${buffer}; E[a_t] = 24 * 0.5 = ${meanOffered}; T = ${horizon}` },
          { text:"The pooled badge divides mean offered load by total service. It does not depend on the assignment.", math:`100 * ${meanOffered} / (${lanesN} * ${service}) = ${pooled}%` },
          { text:"Per lane and ms: admit arrivals while the buffer has room, drop the rest, then serve.", math:"admit_t = min(a_t, B - q_(t-1)); q_t = q_(t-1) + admit_t - min(q_(t-1) + admit_t, mu)" },
          { text:"Split sends packets round-robin, so a lane gets at most ceil(24/4) = 6 per ms, below `mu` = 10: queues empty every ms and nothing drops.", math:`6 < ${service} => q_t = 0; drops = ${splitFinal.total("dropped")}` },
          { text:"All to A: mean arrivals exceed A's service by 2 packets per ms, so A fills its 40-packet buffer in about 20 ms, then drops. B–D stay idle.", math:`${meanOffered} - ${service} = 2; ${buffer} / 2 = 20 ms` },
          { text:"Conservation check for the displayed run.", math:`offered = carried + dropped + queued: ${o} = ${c} + ${d} + ${q}` },
          { text:"Different metric: Benson, Akella & Maltz (IMC 2010), PDF p. 12, section 7.1, Figure 16. `T_agg` is aggregate server traffic treated as leaving its rack; `C_inst` is installed core capacity treated as one pool; `C_full` is ideal non-oversubscribed capacity (aggregate server interface capacity).", math:"installed ratio = 100 * T_agg / C_inst; ideal-full ratio = 100 * T_agg / C_full" },
          { text:"PRV2 is the largest pair in Figure 16 (approximate graph readings; time statistic unspecified). They are modeled pooled ratios, not measured per-link load or this simulation.", math:"100 * T_agg / C_inst ~~ 25%; 100 * T_agg / C_full ~~ 7%" },
        ];
      },
    });
    const el = frame("Dashboard / Follow the route", "Check the output, not just the pool",
      "SYNTHETIC · Seeded packet simulation. Same arrivals, same output capacities. Change only the assignment.",
      h("div", {}, h("div", { class:"route-controls" }, toggle, math), art, outcome,
        h("div", { class:"route-evidence" },
          h("p", {}, h("strong", {}, "Paper comparison · "), "PRV2 modeled aggregate demand: approx. 25% of installed vs 7% of ideal-full bisection capacity."),
          h("p", {}, "Assumes shared core capacity; not measured per-link utilization. Time statistic unspecified."))),
      h("span", {}, hbib("benson2010", "Benson, Akella & Maltz (2010)"), " · §7.1, Fig. 16"));
    const nav = stepper(2, { el, describe:beats, onStep(i, total, meta) {
      step = i;
      run = i ? simulation(i === 1 ? "split" : "concentrated") : null;
      start = null;
      toggle.textContent = i === 1 ? "Send all traffic to A" : "Split across outputs";
      advance(meta?.instant || window.CracktroDeck.reducedMotion() ? horizon : 0);
    } });
    return { el, group:"dashboard", stepNav:true, ...nav,
      tick(_, frame) {
        if (!run || run.time() >= horizon) return;
        if (window.CracktroDeck.reducedMotion()) return advance(horizon);
        const clock = frame?.values?.["--clock"];
        if (!Number.isFinite(clock)) return;
        start ??= clock;
        advance(Math.floor((clock - start) * 1000 / msPerSimMs));
      },
      notes:"What: A SYNTHETIC seeded packet simulation sends the same arrivals either round-robin across four outputs or all to output A.\nWhy: The pooled badge never moves, yet A fills its buffer and drops packets while B, C and D idle. Figure 16 is a different pooled-capacity model, not a link measurement.\nWhen: Let the split run finish with zero drops, then switch and watch A's queue saturate. Check the affected output before blaming the busiest group of links.",
    };
  },
});
