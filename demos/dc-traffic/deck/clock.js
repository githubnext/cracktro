window.CracktroDeck.slide({
  id:"clock", scope:true,
  css:`
    .clock-chart { display:block; width:100%; height:552px; }
    .clock-controls { display:flex; align-items:center; gap:20px; padding-top:8px; }
    .clock-controls p { font-size:29px; font-weight:680; }
    .active .clock-drop { animation:clock-drop .5s cubic-bezier(.3,.7,.3,1) both paused; }
    .active .clock-band {
      transform-box:fill-box; transform-origin:left;
      animation:clock-grow .45s ease-out var(--clock-delay) both paused;
    }
    .active .clock-verdict { animation:clock-fade .3s ease-out var(--clock-delay) both paused; }
    @keyframes clock-drop { from { transform:translateY(-120px); opacity:.3; } to { transform:none; opacity:1; } }
    @keyframes clock-grow { from { transform:scaleX(.02); } to { transform:none; } }
    @keyframes clock-fade { from { opacity:0; } to { opacity:1; } }
    html.motion-off :is(.clock-drop,.clock-band,.clock-verdict),
    .cr-still :is(.clock-drop,.clock-band,.clock-verdict) { animation:none; }
    @media (prefers-reduced-motion:reduce) {
      .active :is(.clock-drop,.clock-band,.clock-verdict) { animation:none; }
    }
  `,
  build({ frame, chart, labels, h, s, hbib, preview, stepper, button, showMath, teal, amber, muted, ink, rule }) {
    const text = labels(650, 27);
    const center = labels(600, 25, "middle");
    const x0 = 580, x1 = 1520;
    const x = v => x0 + (Math.log10(v) + 2) / 4 * (x1 - x0);
    const line = (a, b, c, d, stroke, attrs={}) => s("line", { x1:a, y1:b, x2:c, y2:d, stroke, "stroke-width":3, ...attrs });
    const swing = 6;
    // Approximate 25th–75th percentile readings of the per-link gap from Fig. 15; "floor" means below the 0.01 axis.
    const rows = [
      { tier:"Edge", site:"all sites", lo:.01, hi:10, span:"≤ ~10 each site", fig:"15a" },
      { tier:"Aggregation", site:"cloud sites", lo:.01, hi:3, span:"≤ ~3", fig:"15b" },
      { tier:"Aggregation", site:"PRV2", lo:.05, hi:20, span:"~0.05–~20", fig:"15b" },
      { tier:"Core", site:"CLD4", lo:3, hi:15, span:"~3–~15", fig:"15c" },
      { tier:"Core", site:"CLD5", lo:.01, hi:4, span:"≤ ~4", fig:"15c" },
    ];
    const rowY = i => 206 + i * 56;
    const inside = r => swing >= r.lo && swing <= r.hi;
    const bands = s("g",{});
    const marker = s("g",{});
    const verdicts = s("g",{});
    // Sparse visual readings of the Fig. 14 outbound trace, Fri–Tue.
    const spark = [5.6,6,10,8,6,5.3,4.6,6.8,6.1,5,4,6,6.2,7.4,5.5,10,9,9.2,5.6,9.1,8.7];
    const sx = i => 20 + i * 15, sy = v => 112 - v * 7;
    const visual = chart(1664,552,{ class:"clock-chart" },
      text(0,30,"ONE CLOUD PORT · FIG. 14 · OUTBOUND, FRI–TUE",24),
      s("polyline",{ points:spark.map((v,i)=>`${sx(i)},${sy(v)}`).join(" "), fill:"none", stroke:amber, "stroke-width":4, "stroke-linejoin":"round" }),
      line(sx(2),sy(10),sx(10)+4,sy(10),amber,{ "stroke-dasharray":"4 6", "stroke-width":2 }),
      line(sx(10)-6,sy(4),sx(10)+4,sy(4),amber,{ "stroke-dasharray":"4 6", "stroke-width":2 }),
      text(340,74,"≈10% peak − ≈4% trough",24,ink),
      text(340,106,"≈ 6 percentage points (approx.)",24,amber),
      text(0,158,"MIDDLE HALF OF LINKS · ILLUSTRATIVE READINGS, APPROX. FROM FIG. 15",22,muted),
      ...rows.flatMap((r,i)=>[
        text(0,rowY(i)+9,r.tier,27),
        text(190,rowY(i)+9,r.site,25,muted),
        text(380,rowY(i)+9,r.span,23,ink),
        line(x0,rowY(i),x1,rowY(i),rule,{ "stroke-width":2, "stroke-dasharray":"3 9" }),
      ]),
      bands,
      ...[.01,.1,1,10,100].flatMap(v=>[line(x(v),448,x(v),462,muted), center(x(v),492,v)]),
      center((x0+x1)/2,532,"Peak − trough per link (percentage points, log scale)",22,muted),
      marker, verdicts);
    const result = h("p",{ "aria-live":"polite" });
    let guess = "";
    const picks = ["Edge","Aggregation","Core"].map(t => button(t,()=>{ guess = t; window.CracktroDeck.deck().step(1); }));
    const math = showMath({ title:"Where does one port's swing land?", steps:[
      { text:"Benson, Akella & Maltz (2010), §6.4, PDF pp. 10–12, Figs. 14–15. Fig. 14 is five plotted days at one router port in an unnamed cloud data center; its tier is not stated. Fig. 15 covers links across the week-long study." },
      { text:"For one link over the window, Δ is the largest minus the smallest utilization u(t), in percentage points (not a relative change).", math:"Δ = max u(t) − min u(t)" },
      { text:"Our approximate reading of the Fig. 14 outbound trace:", math:"Δ ≈ 10% − 4% = 6 percentage points" },
      { text:"Each band is our approximate reading of where a Fig. 15 CDF crosses 25% and 75%, so it covers the middle half of that site's links in that tier. 'Below' means the 25% point is under the 0.01 axis floor.", math:"band = [F⁻¹(0.25), F⁻¹(0.75)]" },
      { text:"Approx. readings: edge 75% points ≤ ~10 at every plotted site (text: <10% gap for ≥80% of edge links); cloud aggregation ≤ ~3; PRV2 aggregation ~0.05–~20; CLD4 core ~3–~15; CLD5 core <0.01–~4.", math:"6 ∈ edge, PRV2 agg, CLD4 core;  6 ∉ cloud agg, CLD5 core" },
      { text:"The paper singles out CLD4 and CLD5 for significant core variation; we do not assert a uniform bound for other core sites. A gap removes timing, duration and cause, so it cannot identify a link's tier or stand for its tier." },
    ] });
    preview(visual,"visual");
    const el = frame("Dashboard / Time window","One port's daily swing doesn't speak for its tier",
      "Fig. 14 shows one cloud port with no tier stated. Which tier would its ≈6-point swing fit?",
      [visual,h("div",{ class:"clock-controls" },...picks,result,math)],
      [hbib("benson2010","Benson, Akella & Maltz (2010)")," · §6.4 · Figs. 14–15 · approx. readings"]);
    const guide = stepper(1,{ el, describe:[
      "Drop the port's ≈6-point swing onto the gap ruler and grow each tier's middle-half band.",
    ], onStep(step) {
      const done = step > 0;
      picks.forEach(b => { b.hidden = done; });
      bands.replaceChildren(); marker.replaceChildren(); verdicts.replaceChildren();
      if (done) {
        bands.append(...rows.map((r,i)=>s("rect",{
          class:"clock-band", style:`--clock-delay:${500+i*90}ms`, "data-cr-chart-mark":"",
          x:x(r.lo), y:rowY(i)-17, width:x(r.hi)-x(r.lo), height:34, rx:6,
          fill:inside(r) ? teal : rule, opacity:inside(r) ? .8 : .9,
        })));
        marker.append(s("g",{ class:"clock-drop", "data-cr-chart-mark":"" },
          line(x(swing),176,x(swing),446,amber,{ "stroke-width":5 }),
          s("circle",{ cx:x(swing), cy:176, r:11, fill:amber }),
          text(x(swing)+20,184,"port ≈ 6 pts (approx.)",22,amber)));
        verdicts.append(...rows.map((r,i)=>s("g",{ class:"clock-verdict", style:`--clock-delay:${700+i*90}ms` },
          text(x1+14,rowY(i)+9,inside(r) ? "inside" : "outside",23,inside(r) ? teal : muted))));
        result.textContent = `${guess ? `You picked ${guess}. ` : ""}≈6 points sits inside 3 of 5 bands, in all three tiers.`;
      } else {
        result.textContent = "Predict a tier:";
        guess = "";
      }
      visual.setAttribute("aria-label", done
        ? "Gap ruler, log scale. The port's approx. 6-point swing falls inside the middle-half bands for edge at all sites (below about 10), PRV2 aggregation (about 0.05 to 20) and CLD4 core (about 3 to 15), and outside cloud aggregation (below about 3) and CLD5 core (below about 4). Approximate readings of Figs. 14 and 15."
        : "Fig. 14 port outbound sparkline with an approx. 10% peak and 4% trough, a 6-point swing, above an empty gap ruler with rows for edge, cloud aggregation, PRV2 aggregation, CLD4 core and CLD5 core.");
    } });
    return { el, group:"dashboard", stepNav:true, ...guide, notes:
      "What: Predict a tier for the ≈6-point swing in the illustrative Fig. 14 redraw, then drop it onto approximate middle-half bands read from Fig. 15.\n"+
      "Why: The same swing fits edge, PRV2 aggregation and CLD4 core bands but not cloud aggregation or CLD5 core; one port cannot represent a tier.\n"+
      "When: Take a show of hands for Edge, Aggregation or Core before advancing; then match the symptom's own link and window." };
  },
});
