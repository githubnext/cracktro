window.CracktroDeck.slide({
  id:"discards", scope:true,
  css:`
    .discard-layout { display:grid; grid-template-columns:minmax(0,1fr) 490px; column-gap:45px; align-items:center; }
    .discard-dial { display:block; width:100%; height:485px; }
    .discard-aside { display:grid; gap:25px; padding-left:30px; border-left:2px solid var(--rule); }
    .discard-aside .dc-mono { font-size:24px; font-weight:750; color:var(--amber); text-transform:uppercase; }
    .discard-aside p { font-size:29px; }
    .discard-aside h3 { margin:2px 0 8px; color:inherit; font:750 37px/1.15 system-ui,sans-serif; text-transform:none; }
    .discard-actions { display:flex; align-items:center; gap:18px; margin-top:14px; }
    .discard-choices { display:flex; align-items:center; gap:14px; flex-shrink:0; }
    .discard-feedback { font-size:27px; font-weight:650; color:var(--teal); }
    .discard-reveal { visibility:hidden; }
    [data-step="1"] .discard-reveal { visibility:visible; }
    [data-step="1"] .discard-prompt { visibility:hidden; }
    .active[data-step="1"] .discard-sweep { animation:discard-trace .55s ease-out both paused; }
    .active[data-step="1"] .discard-needle { animation:discard-swing .65s ease-out both paused; }
    html.motion-off .discard-dial .cr-motion, .cr-still .discard-dial .cr-motion { animation:none !important; }
    @media (prefers-reduced-motion:reduce) {
      .active[data-step="1"] .discard-dial .cr-motion { animation:none; }
    }
    @keyframes discard-trace { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    @keyframes discard-swing { from { transform:rotate(16deg); opacity:0; } to { transform:rotate(0); opacity:1; } }
  `,
  build({ h, s, frame, chart, labels, linear, button, showMath, stepper, hbib, preview, ink, muted, teal, amber, rule }) {
    const label = labels(670, 28, "middle");
    const scale = linear([0, 100], [Math.PI, 0]);
    const cx = 560, cy = 417, radius = 310;
    const bound = 30, edge = 60, hot = 70;
    const point = (value, r) => {
      const a = scale.position(value);
      return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
    };
    const arc = (from, to, r, attrs) => s("path", {
      d:`M${point(from,r).join(" ")} A${r} ${r} 0 0 1 ${point(to,r).join(" ")}`, fill:"none", ...attrs,
    });
    const line = ([x1,y1], [x2,y2], stroke, width) => s("line", { x1,y1,x2,y2,stroke,"stroke-width":width });
    const dot = ([cx,cy], r, attrs) => s("circle", { cx,cy,r,...attrs });
    const ring = point(bound, radius);
    const ticks = [0, 50, hot, 100];
    const dial = chart(1129, 485, { class:"discard-dial" },
      label(cx, 32, "Average utilization on links with discards", 35, ink),
      arc(0, 100, radius, { stroke:rule, "stroke-width":13 }),
      arc(hot, 100, radius, { stroke:amber, "stroke-opacity":.23, "stroke-width":42 }),
      ...ticks.map(value => {
        const [x,y] = point(value, radius + 54);
        return s("g", {},
          line(point(value, radius-12), point(value, radius+15), value === hot ? amber : muted, 3),
          label(x, y+9, `${value}%`, 27, value === hot ? amber : muted));
      }),
      label(937, 175, "HOT INTERVAL", 24, amber),
      label(937, 206, "threshold only", 24, muted),
      s("g", { class:"discard-prompt" },
        label(cx, 282, "Where will the edge land?", 41, ink),
        label(cx, 327, "Predict against the hot-interval threshold.", 26, muted)),
      s("g", { class:"discard-reveal" },
        arc(0, bound, radius, { class:"discard-sweep cr-motion", pathLength:1,
          "stroke-dasharray":"1 1", stroke:teal, "stroke-width":24, "data-cr-chart-mark":"" }),
        dot(ring, 13, { fill:"var(--paper)", stroke:teal, "stroke-width":6 }),
        label(445, 289, "Core + aggregation", 31, teal),
        label(445, 325, "Below 30% average", 30, ink),
        s("g", { class:"discard-needle cr-motion", style:`transform-origin:${cx}px ${cy}px`, "data-cr-chart-mark":"" },
          line([cx,cy], point(edge, radius-7), muted, 7),
          dot(point(edge,radius), 13, { fill:ink, stroke:"var(--paper)", "stroke-width":4 })),
        dot([cx,cy], 10, { fill:muted }),
        label(731, 289, "Edge", 31, ink),
        label(731, 325, "About 60%", 30, ink),
        label(731, 358, "at the high end", 26, muted)),
      label(cx, 472, "Cloud and private sites only for discards. Counters collected ≥10 days per site (§3.1).", 25, muted));
    preview(dial, "visual");

    const feedback = h("p", { class:"discard-feedback", "aria-live":"polite" });
    let picked;
    const options = ["Below 70%", "At or above 70%"].map((text, i) =>
      button(text, () => {
        picked = i;
        if (nav.current()) render(1);
        else window.CracktroDeck.deck().step();
      }));
    const math = showMath({
      title:"Compare link averages, not event timing",
      steps:[
        { text:"Benson, Akella & Maltz (2010), §6.3.2, PDF pp. 10–11, Figure 12(a–c), describes average utilization of links with discards. U is the reported average as a percentage of capacity. The teal arc ends before the open 30% boundary; it does not show observations across that range. The needle marks the approximate upper edge comparison, not an edge-tier mean.", math:['U_"core, agg" < 30%', 'U_"edge, upper" ~~ 60%'] },
        { text:"The amber guide is the hot-spot threshold for sampled intervals (§6.3, p. 9), not a requirement for discards. A mark left of the guide does not tell you whether its link ever crossed the threshold or when the discard happened.", math:'U_"interval" >= 70%' },
        { text:"Figure 11(a–c), PDF p. 10: the aggregation magnitude tail (especially CLD4) extends farther than the edge and core tails. The plot labels magnitude in bits; §3.1, PDF p. 3, documents packet discard counts for cloud and private sites. No unit conversion or per-packet denominator is documented." },
        { text:"The paper does not match a discard to a burst, output queue, or request. Counter collection lasted at least 10 days per site (§3.1); the chart is a comparison of averages, not an event trace." },
      ],
    });
    const aside = h("aside", { class:"discard-aside" },
      h("div", {},
        h("p", { class:"dc-mono" }, "Missing evidence"),
        h("h3", {}, "No match to a burst, queue, or request"),
        h("p", {}, "An average doesn’t tell you what the link was doing when a packet was discarded.")),
      h("p", {}, h("strong", {}, "Magnitude isn’t risk. "), "Aggregation has the longest plotted tail (CLD4); Fig. 11 labels it “bits,” not a loss rate."));
    const el = frame("Dashboard audit / Illustrative redraw", "Core + aggregation links with discards averaged <30%",
      "Before you clear the network, check where the study found discards.",
      [h("div", { class:"discard-layout" }, dial, aside),
        h("div", { class:"discard-actions" },
          h("div", { class:"discard-choices", role:"group", "aria-label":"Predict the edge comparison" }, options), feedback, math)],
      [hbib("benson2010", "Benson, Akella & Maltz (2010)"), " · Figs. 11–12 · Tier comparison, not a diagnosis"]);

    function render(step) {
      if (!step) picked = undefined;
      options.forEach((option, i) => option.setAttribute("aria-pressed", String(Boolean(step) && picked === i)));
      feedback.textContent = !step ? "Predict where the edge lands." : picked === 1 ?
        "The needle stops short of the guide." : "Below the guide doesn't mean all clear.";
      dial.setAttribute("aria-label", step ?
        "On a 0% to 100% dial, the authors report core and aggregation links with discards below the open 30% average bound, and the edge comparison reaching about 60% average. The 70% threshold is for sampled hot intervals, not an average-load or discard-event measure. Counters collected at least 10 days per site; discard data from cloud and private sites only." :
        "Predict where the edge comparison lands on a 0% to 100% average-utilization dial. The reference is 70% for hot sampled intervals. Average load and event timing are not the same.");
    }
    const nav = stepper(1, { el, onStep:render,
      describe:["Sweep in the open bound for core and aggregation and swing the edge needle to its approximate reported high."] });
    return { el, group:"dashboard", stepNav:true, ...nav,
      notes:"What: This illustrative dial compares tier-level average-load limits on links with discards, not individual links or packet times.\nWhy: The open 30% bound is not an average for either tier; the amber guide defines hot sampled intervals, not the moments of discard.\nWhen: Ask for an edge prediction, swing the needle, then ask what could link a particular discard to a slow request." };
  },
});
