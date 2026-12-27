window.CracktroDeck.slide({
  id:"discards", scope:true,
  css:`
    .discard-audit { display:block; width:100%; height:520px; }
    .discard-actions { display:flex; align-items:center; gap:16px; margin-top:14px; }
    .discard-choices { display:flex; align-items:center; gap:16px; flex-shrink:0; }
    .discard-feedback { font-size:27px; font-weight:650; color:var(--teal); }
    .discard-reveal { visibility:hidden; }
    [data-step="1"] .discard-reveal { visibility:visible; }
    [data-step="1"] .discard-prompt { visibility:hidden; }
    .active[data-step="1"] .discard-load { animation:discard-scan .46s ease-out both paused; }
    html.motion-off .discard-load, .cr-still .discard-load { animation:none !important; }
    @media (prefers-reduced-motion:reduce) {
      .active[data-step="1"] .discard-load { animation:none; }
    }
    @keyframes discard-scan { from { opacity:.2; transform:translateX(-24px); } to { opacity:1; transform:none; } }
  `,
  build({ h, s, frame, chart, labels, linear, button, showMath, stepper, hbib, preview, ink, muted, teal, amber, rule }) {
    const cues = [
      ["Edge", "Reached about 60%", 60, "Shorter plotted tail"],
      ["Aggregation", "Below about 30%", 30, "Longest plotted tail (CLD4)"],
      ["Core", "Below about 30%", 30, "Shorter plotted tail"],
    ];
    const label = labels(670, 31);
    const scale = linear([0, 100], [295, 785]);
    const { position:x } = scale;
    const busy = 70;
    const rect = (x, y, width, height, attrs) => s("rect", { x, y, width, height, ...attrs });
    const line = (x1, y1, x2, y2, stroke, width=2) =>
      s("line", { x1, y1, x2, y2, stroke, "stroke-width":width });
    const ruleAt = y => line(0, y, 1664, y, rule);
    const board = chart(1664, 520, { class:"discard-audit" },
      rect(263, 0, 854, 348, { fill:teal, "fill-opacity":.07 }),
      label(18, 43, "Link tier", 28, muted),
      label(295, 43, "Average load on links with discards", 33, teal),
      ...scale.ticks(4).map(({value, position}) => label(position, 81, `${value}%`, 24, muted, "middle")),
      rect(x(busy), 98, x(100)-x(busy), 250, { fill:amber, "fill-opacity":.10 }),
      s("line", { x1:x(busy), x2:x(busy), y1:98, y2:348, stroke:amber, "stroke-width":3, "stroke-dasharray":"7 6" }),
      label(839, 80, "Hot interval: ≥70%", 25, amber),
      label(1147, 43, "Discard magnitude", 31, ink),
      label(1147, 77, "“Bits” as labeled • not a loss rate", 25, muted),
      ...cues.map(([tier, value, pct, tail], i) => {
        const y = 122 + i * 83;
        const end = x(pct);
        return s("g", {},
          ruleAt(y - 24), label(18, y + 26, tier),
          line(x(0), y + 15, x(100), y + 15, rule, 5),
          i === 0 ? s("g", { class:"discard-prompt" }, label(839, y + 26, "Where will they land?", 25, muted)) : null,
          s("g", { class:"discard-reveal discard-load cr-motion", "data-cr-chart-mark":"" },
            i ? line(x(0), y + 15, end, y + 15, teal, 13) : null,
            i ? line(end, y + 3, end, y + 27, teal, 3) :
              s("circle", { cx:end, cy:y+15, r:11, fill:amber }),
            label(839, y + 26, value, 28, teal)),
          label(1147, y + 26, tail, 28, i === 1 ? amber : muted));
      }),
      ruleAt(348),
      label(18, 384, "MISSING JOIN", 24, amber),
      label(295, 384, "Brief output queue / burst", 28),
      label(815, 384, "No queue trace or matching burst", 28, muted),
      label(295, 427, "Slow request", 28),
      label(815, 427, "Not linked to a discard", 28, muted),
      ruleAt(448),
      label(18, 492, "Cloud and private sites only for discards. Counter collection: at least 10 days per site (§3.1).", 28, muted));
    preview(board, "visual");

    const feedback = h("p", { class:"discard-feedback", "aria-live":"polite" });
    let choice;
    const options = ["Average load", "Discard magnitude"].map(view =>
      button(view, () => {
        choice = view;
        if (!nav.onNext()) render(1);
      }));
    const math = showMath({
      title:"Read the average, not a loss probability",
      steps:[
        { text:"Benson, Akella & Maltz (2010), §6.3.2, PDF pp. 10–11, Figure 12(a–c): the authors report average utilization for links with discards, not utilization at the time of a discard." },
        { text:"U is the reported average utilization as a percentage of link capacity. The slide uses the authors’ prose comparison, not recomputed rates: core and aggregation below about 30%; edge reaches about 60%. The lines ending at 30% are bounds, not individual links; the edge dot marks the approximate upper comparison.", math:['U_"core, agg" < "about " 30%', 'U_"edge, upper" ~~ 60%'] },
        { text:"The shaded guide borrows the paper’s hot-spot threshold (§6.3, PDF p. 9), defined for sampled intervals. U here is an average. A point left of the guide does not say whether that link ever crossed the threshold or when it had a discard.", math:'U_"interval" >= 70%' },
        { text:"Figure 11(a–c), PDF p. 10: the aggregation panel (especially CLD4) shows a longer magnitude tail than edge or core. Its axis says bits; §3.1, PDF p. 3, describes packet discard counts for cloud and private sites. No unit conversion or packet denominator is documented for this comparison." },
        { text:"Neither chart establishes that any discard happened during or outside a burst. The paper does not join discard events to a matching burst, output queue, or request." },
      ],
    });
    const el = frame("Dashboard audit / Illustrative redraw", "Discards appeared on links averaging under 30%",
      "A slow request, a quiet dashboard. Which evidence tests whether a discard needs a busy link?",
      [board, h("div", { class:"discard-actions" },
        h("div", { class:"discard-choices", role:"group", "aria-label":"Choose an evidence view" }, options),
        feedback, math)],
      [hbib("benson2010", "Benson, Akella & Maltz (2010)"), " · Figs. 11–12 · Tier comparison, not a diagnosis"]);

    function render(step) {
      if (!step) choice = undefined;
      options.forEach((option, i) =>
        option.setAttribute("aria-pressed", String(Boolean(step) && (i === 0 ? choice !== "Discard magnitude" : choice === "Discard magnitude"))));
      feedback.textContent = !step ? "Pick a view." : choice === "Discard magnitude" ?
        "Size cannot test the busy-link claim." : "Low averages did not rule out discards.";
      board.setAttribute("aria-label", step ?
        "The authors report discard-bearing edge links reaching about 60% average utilization, and aggregation and core links below about 30%. The 70% threshold defines hot sampled intervals, not average-load or discard events. Aggregation has the longest plotted discard magnitude tail, especially CLD4. Cloud and private sites only for discards; counters collected for at least 10 days per site. No discard is joined to a burst, output queue, or request." :
        "Compare the edge, aggregation, and core on a 0% to 100% average-utilization scale. The 70% reference defines hot sampled intervals. Aggregate discard magnitude does not say whether the links were busy. Choose a view to reveal average load on links with discards; there is no event-level join.");
    }
    const nav = stepper(1, { el, onStep:render,
      describe:["Reveal the reported average load of links with discards and the missing event-level join."] });
    return { el, group:"dashboard", stepNav:true, ...nav,
      notes:"What: The illustrative redraw compares reported averages for links with discards, not their load at the moment of a discard.\nWhy: Discard magnitude cannot test a high-average requirement or tell us the chance that a packet was dropped.\nWhen: Ask for the evidence view, then point to the missing join before asking how to diagnose the request." };
  },
});
