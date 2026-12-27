window.CracktroDeck.slide({
  id:"clock", scope:true,
  css:`
    .clock-chart { display:block; width:100%; height:540px; }
    .clock-controls { display:flex; align-items:center; gap:24px; padding-top:15px; }
    .clock-controls p { font-size:30px; font-weight:680; }
    .active .clock-span {
      transform-box:fill-box; transform-origin:bottom;
      animation:clock-measure .4s ease-out both paused;
    }
    .active .clock-tier { animation:clock-reveal .3s ease-out var(--clock-delay) both paused; }
    @keyframes clock-measure { from { transform:scaleY(.05); } to { transform:scaleY(1); } }
    @keyframes clock-reveal { from { opacity:0; } to { opacity:1; } }
    html.motion-off .clock-span, html.motion-off .clock-tier,
    .cr-still .clock-span, .cr-still .clock-tier { animation:none; }
    @media (prefers-reduced-motion:reduce) {
      .active .clock-span, .active .clock-tier { animation:none; }
    }
  `,
  build({ frame, chart, labels, linear, h, s, hbib, preview, stepper, button, showMath, teal, amber, muted, ink, rule }) {
    const text = labels(650, 28);
    const center = labels(600, 27, "middle");
    const left = 105, width = 790;
    const x = linear([0, 4.7], [left, left + width]).position;
    const y = linear([0, 12], [394, 104]).position;
    const line = (x1, y1, x2, y2, stroke, attrs={}) =>
      s("line", { x1, y1, x2, y2, stroke, "stroke-width":3, ...attrs });
    // Sparse visual readings, not samples from the authors' trace.
    const times = [0,.18,.37,.55,.8,1,1.25,1.47,1.72,1.92,2.05,2.32,2.58,2.87,3.08,3.42,3.66,3.9,4.12,4.45,4.7];
    const inbound = [5.5,5,6,5.2,4.2,3.2,4.3,4.6,3.7,3.6,3.2,5,4.2,4.8,4.1,6.4,5.2,5.8,4.3,5.9,5.4];
    const outbound = [5.6,6,10,8,6,5.3,4.6,6.8,6.1,5,4,6,6.2,7.4,5.5,10,9,9.2,5.6,9.1,8.7];
    const peak = Math.max(...outbound), trough = Math.min(...outbound);
    const high = x(times[outbound.indexOf(peak)]), low = x(times[outbound.indexOf(trough)]);
    const trace = (values, stroke, dash) => s("polyline", {
      points:values.map((v,i)=>`${x(times[i])},${y(v)}`).join(" "), fill:"none",
      stroke, "stroke-width":5, "stroke-linecap":"round", "stroke-linejoin":"round",
      ...(dash ? { "stroke-dasharray":dash } : {}),
    });
    const bracket = s("g",{});
    const comparison = s("g",{});
    const ruler = 336;
    const share = linear([0, 100], [0, ruler]).position;
    const bar = (top, value, label, color, minimum = false) => s("g", {},
      text(1320,top,label,25),
      line(1320,top+20,1320+share(value),top+20,color,{ "stroke-width":8 }),
      minimum
        ? s("path",{ d:`M${1316+share(value)} ${top+12} l8 8 -8 8`, stroke:color, fill:"none", "stroke-width":3 })
        : s("circle",{ cx:1320+share(value), cy:top+20, r:6, fill:color }));
    const tier = (delay,...children) => s("g",{
      class:"clock-tier", style:`--clock-delay:${delay}ms`, "data-cr-chart-mark":"",
    },...children);
    const gap = peak - trough;
    const visual = chart(1664,540,{ class:"clock-chart" },
      text(0,38,"ONE CLOUD PORT · FRI–TUE · FIG. 14"),
      text(0,76,"Utilization (%) · illustrative redraw, approx. from Fig. 14",26,muted),
      s("rect",{ x:x(1), y:105, width:x(3)-x(1), height:289, fill:rule, opacity:.23 }),
      ...[0,5,10].flatMap(v=>[
        text(82,y(v)+9,v,26,muted,"end"), line(left,y(v),left+width,y(v),rule),
      ]),
      ...["Fri","Sat","Sun","Mon","Tue"].map((day,i)=>center(x(i+.42),434,day)),
      line(167,482,215,482,teal,{ "stroke-width":5 }),
      text(229,491,"Inbound",27),
      line(411,482,459,482,amber,{ "stroke-width":5, "stroke-dasharray":"11 8" }),
      text(473,491,"Outbound",27),
      trace(inbound,teal), trace(outbound,amber,"11 8"), bracket,
      line(965,14,965,507,rule),
      text(1014,38,"REPORTED STUDY WINDOW: ONE WEEK"),
      text(1014,76,"Shares below are approximate readings from Fig. 15",24,muted),
      text(1014,126,"Share at or below about 10 percentage points",27),
      text(1014,184,"Edge sites",26),
      text(1014,246,"PRV2 aggregation",26),
      text(1014,308,"Cloud aggregation",26),
      ...[184,246,308].map(top=>line(1320,top+20,1320+ruler,top+20,rule,{ "stroke-width":8 })),
      line(1014,357,1656,357,rule),
      text(1014,406,"Core sites",26),
      text(1014,446,"At a 1-point gap",24,muted),
      comparison);
    const result = h("p",{ "aria-live":"polite" });
    const place = button("Place the bracket",()=>window.CracktroDeck.deck().step(1));
    const math = showMath({ title:"What does peak minus trough measure?", steps:[
      { text:"Benson, Akella & Maltz (2010), §6.4, PDF pp. 10–12. Fig. 14 shows five days from one unnamed cloud port; the authors examined a week of link utilization for the broader analysis." },
      { text:"For one link and window, take the largest and smallest observed utilizations u(t), in percent. Their difference Δ is in percentage points, not relative percent change.", math:"Δ = max u(t) − min u(t)" },
      { text:"On the sparse outbound redraw, the top guide marks a Friday peak and the bottom guide marks a weekend trough. These are approximate visual readings, not the raw sample extrema.", math:`Δ ≈ ${peak}% − ${trough}% = ${gap} percentage points` },
      { text:"In Fig. 15 the horizontal axis is a gap threshold g (percentage points); the vertical axis is the share of links in a site's tier at or below that threshold.", math:"F(g) = 100 × count(Δ ≤ g) / count(links in site and tier)" },
      { text:"At g ≈ 10 points, the plotted edge curves reach at least about 80% (15a); at that same cutoff, PRV2's aggregation curve is near 50% versus at least about 80% for the cloud sites shown (15b). Bars summarize those plot readings, not raw counts.", math:"F_edge(10) ≳ 80%; F_PRV2 agg(10) ≈ 50%" },
      { text:"At g = 1 point, several core curves are below the halfway line (15c); CLD4 and CLD5 are examples of broad variation. The gap does not retain time, duration or cause.", math:"F_core(1) < 50% for several plotted sites" },
    ] });
    preview(visual,"visual");
    const el = frame("Dashboard / Time window","Compare daily swings link by link",
      "A cloud port dips over the weekend. What changes when you compare many links?",
      [visual,h("div",{ class:"clock-controls" },place,result,math)],
      [hbib("benson2010","Benson, Akella & Maltz (2010)")," · §6.4 · Figs. 14–15"]);
    const guide = stepper(1,{ el, describe:[
      "Place the peak-to-trough bracket on the outbound trace and compare the weekly link gaps by tier.",
    ], onStep(step) {
      const done = step > 0;
      place.hidden = done;
      bracket.replaceChildren();
      comparison.replaceChildren();
      if (done) {
        const bx = 922;
        bracket.append(s("g",{},
          line(high,y(peak),bx,y(peak),amber,{ "stroke-dasharray":"5 7" }),
          line(low,y(trough),bx,y(trough),amber,{ "stroke-dasharray":"5 7" }),
          s("path",{ class:"clock-span","data-cr-chart-mark":"",
            d:`M${bx-13} ${y(peak)}H${bx}V${y(trough)}H${bx-13}`, stroke:amber, "stroke-width":5, fill:"none" }),
          s("circle",{ cx:high,cy:y(peak),r:8,fill:amber }),
          s("circle",{ cx:low,cy:y(trough),r:8,fill:amber }),
          text(0,534,`Outbound, approx. from Fig. 14: ${peak}% − ${trough}% = ${gap} percentage points`,26,ink)));
        comparison.append(
          tier(420,bar(184,80,"Approx. 80% or more",teal,true)),
          tier(600,bar(246,50,"Approx. 50%",amber),bar(308,80,"Approx. 80% or more",teal,true)),
          tier(780,text(1240,406,"Below half at several sites",27),
            text(1240,446,"CLD4 and CLD5 vary widely.",24,muted)));
      }
      result.textContent = done ? "A gap tells you how far utilization moved, not when or why." : "Find a high and a low on the dashed line.";
      visual.setAttribute("aria-label",done
        ? `Approximate Fig. 14 outbound redraw: ${peak}% peak minus ${trough}% trough equals ${gap} percentage points. Fig. 15: at about ten points, roughly 80% or more of plotted edge and cloud aggregation links versus roughly 50% of PRV2 aggregation links. Core varies; at one point several site curves fall below half.`
        : "Approximate Fig. 14 redraw of one cloud port from Friday to Tuesday. Inbound is solid and outbound is dashed. Both dip over the weekend.");
    } });
    return { el, group:"dashboard", ...guide, notes:
      "What: Bracket the outbound range in the illustrative Fig. 14 redraw, then read the per-link gaps in Fig. 15.\n"+
      "Why: A gap describes the size of a swing, not its timing, duration or cause; one port is not the population.\n"+
      "When: Ask for a high and a low on the dashed trace before advancing. Match the symptom window before looking for local congestion." };
  },
});
