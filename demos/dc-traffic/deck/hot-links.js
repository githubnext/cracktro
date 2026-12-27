window.CracktroDeck.slide({
  id:"hot-links", scope:true,
  css:`
    .hot-board { display:grid; grid-template-columns:900px minmax(0,1fr); grid-template-rows:minmax(0,1fr) 64px; gap:16px 36px; height:100%; }
    .hot-matrix { display:block; width:100%; height:100%; }
    .hot-cursor { --cr-tween:opacity .36s ease; opacity:.16; }
    .hot-cursor.is-counting { opacity:1; }
    .hot-evidence { display:grid; grid-template-rows:repeat(3,auto); gap:14px; align-content:start; }
    .hot-evidence article { border-left:5px solid var(--rule); padding:4px 0 8px 20px; }
    .hot-evidence article.is-counting { border-color:var(--teal); }
    .hot-evidence h3 { color:var(--teal); font:750 31px/1.2 system-ui,sans-serif; margin:0 0 6px; text-transform:none; letter-spacing:0; }
    .hot-evidence p { font-size:26px; line-height:1.27; }
    .hot-evidence p + p { margin-top:5px; }
    .hot-controls { grid-column:1/-1; display:flex; align-items:center; gap:24px; }
    .hot-controls p { font-size:28px; color:var(--muted); }
    .hot-controls button { min-width:265px; }
  `,
  build({ frame, h, s, labels, chart, stepper, preview, button, showMath, hbib, ink, muted, teal, amber, rule }) {
    const hot = [
      [0,0,1,0,0,0],
      [1,1,1,0,1,0],
      [0,0,0,1,0,0],
      [0,0,0,0,0,1],
      [0,1,0,0,0,0],
      [0,0,1,0,0,0],
    ];
    const row = 1, column = 3;
    const rowHits = hot[row].filter(Boolean).length;
    const columnHits = hot.filter(link => link[column]).length;
    const text = labels(690, 27);
    const x = i => 156 + 80 * i;
    const y = i => 118 + 55 * i;
    const cursor = (left, top, width, height) => s("rect", {
      x:left, y:top, width, height, rx:8, fill:"none", stroke:teal, "stroke-width":5,
      class:"hot-cursor cr-motion", "data-cr-chart-mark":"",
    });
    const across = cursor(x(0)-7, y(row)-6, 480, 56);
    const down = cursor(x(column)-7, y(0)-6, 80, 331);
    const art = chart(900, 550, { class:"hot-matrix",
      "aria-label":`Synthetic link by interval matrix. Link B is hot in ${rowHits} of ${hot[row].length} intervals; interval D has ${columnHits} hot link out of ${hot.length}.` },
      text(0, 37, "SYNTHETIC", 25, teal),
      text(191, 37, "●  Hot: ≥70% utilized     —  Below threshold", 27, ink),
      text(392, 75, "Intervals →", 27, muted, "middle"),
      text(0, 99, "Links ↓", 27, muted),
      ...hot[0].map((_, i) => text(x(i)+33, 101, "ABCDEF"[i], 25, i === column ? teal : ink, "middle")),
      ...hot.map((link, r) => s("g", {},
        text(109, y(r)+31, "ABCDEF"[r], 27, r === row ? teal : ink, "middle"),
        ...link.map((value, c) => s("g", {},
          s("rect", { x:x(c), y:y(r), width:66, height:44, rx:4, fill:"none", stroke:rule, "stroke-width":2 }),
          value
            ? s("circle", { cx:x(c)+33, cy:y(r)+22, r:10, fill:amber })
            : s("path", { d:`M${x(c)+26} ${y(r)+22}h14`, stroke:muted, "stroke-width":2.5 }))))),
      across, down,
      text(644, y(row)+16, `B: ${rowHits} of ${hot[row].length}`, 35, teal),
      text(644, y(row)+52, "intervals hot", 27, muted),
      text(x(column)+33, 480, `D: ${columnHits} of ${hot.length}`, 35, teal, "middle"),
      text(x(column)+33, 516, "links hot", 27, muted, "middle"));

    const evidence = (title, ...lines) => h("article", {}, h("h3", {}, title), ...lines.map(line => h("p", {}, line)));
    const snapshot = evidence("Snapshot · Fig. 9(a–c)",
      "One selected 5-minute interval: edge mostly light; PRV2 aggregation busier than the plotted clouds; CLD4 has a stronger core tail. EDU2 not plotted.");
    const persistence = evidence("Along a row · Fig. 10(a–c)",
      "Reported: 3% of edge/aggregation links hot in >0.1% of intervals; PRV2 stands out in aggregation.",
      "CLD4/5: roughly 20% of core links hot in ≥50% of intervals each.");
    const prevalence = evidence("Down a column · Fig. 13",
      "About a day of 5-minute bins: CLD1 peaks at approx. 0.2%; CLD2 often a few percent (gap unexplained); CLD5 peaks below 25%.",
      "Core links hot at once, not ever. Site scales differ.");
    const toggle = button("Count links instead", () => {
      if (steps.current()) steps.onPrev();
      else steps.onNext();
    });
    const verdict = h("p", { role:"status" });
    const math = showMath({
      title:"Check which denominator changes",
      steps:() => [
        { text:"Benson, Akella & Maltz (2010), PDF pp. 9–11, §§6.2–6.3.1 and Figs. 9, 10, 13. Let U be utilization as a fraction of link capacity. H marks a hot link-interval cell. The threshold does not test for loss.", math:"H = 1 \"if\" U >= 0.70; H = 0 \"otherwise\"" },
        { text:"Figure 9 shows utilization, not hot-interval frequency: at utilization u, a tier's curve counts the share of plotted links at or below u. It holds time fixed for one selected five-minute interval.", math:"F(u) = (\"links with\" U <= u)/(\"observed links in the site and tier\")" },
        ...(steps.current() ? [columnMath, rowMath] : [rowMath, columnMath]),
        { text:"Figure 10(a,b) and §6.3.1 give the edge and aggregation share above 0.1% hot intervals. Figure 10(c) and p. 10 give the CLD4/5 core share hot in at least half of intervals. These shares are reported, not recomputed from traces.", math:[
          "(\"edge and aggregation links with\" P > 0.001)/(\"observed edge and aggregation links\") = 0.03",
          "(\"CLD4/5 core links with\" P >= 0.50)/(\"observed CLD4/5 core links\") ~~ 0.20",
        ] },
        { text:"Figure 13 y-axes show fractions of core links. At the CLD1 peak read about 0.002; for CLD2, many bars reach about 0.02–0.03; CLD5's tallest bars approach 0.24. These are approximate graph readings. Multiply a fraction by 100 to express it as a percentage.", math:[
          "0.002 * 100 = 0.2", "(0.02 * 100) \"to\" (0.03 * 100) = 2 \"to\" 3", "0.24 * 100 = 24 < 25",
        ] },
        { text:"The CLD1 conversion uses the plotted fraction instead of the conflicting percentage in §6.3.1. To count distinct links ever hot, you need link identities across intervals; none of these plotted per-interval fractions supplies them. Spare capacity is not necessarily on an eligible path." },
      ],
    });
    const rowMath = {
      text:"Follow the same link over time (persistence, P). Count its hot intervals, then divide by all sampled intervals for that link. Figure 10 distributes P across links; the example here is synthetic.",
      math:`P_B = ("hot intervals for B")/("observed intervals for B") = ${rowHits}/${hot[row].length}`,
    };
    const columnMath = {
      text:"Freeze time and count across links (prevalence, Q). Divide hot links by all observed links in that interval. Figure 13 tracks Q over time at each site; the example here is synthetic.",
      math:`Q_D = ("hot links in D")/("observed links in D") = ${columnHits}/${hot.length}`,
    };
    preview(art, "visual");
    const el = frame("Dashboard audit / Hot links", "Count hot intervals, then count hot links",
      "A busy tier doesn’t tell you which link keeps heating up or how many are hot together.",
      h("div", { class:"hot-board" }, art, h("div", { class:"hot-evidence" }, snapshot, persistence, prevalence),
        h("div", { class:"hot-controls" }, toggle, verdict, math)),
      h("span", {}, hbib("benson2010", "Benson, Akella & Maltz (2010)"), " · §§6.2–6.3.1"));
    const steps = stepper(1, {
      el,
      describe:["Freeze interval D. Count hot links together, not how long any link stays hot."],
      onStep(i) {
        across.classList.toggle("is-counting", i === 0);
        down.classList.toggle("is-counting", i === 1);
        persistence.classList.toggle("is-counting", i === 0);
        prevalence.classList.toggle("is-counting", i === 1);
        toggle.textContent = i ? "Follow one link instead" : "Count links instead";
        verdict.textContent = i ? "A small fleet share can still include your output." : "One link can heat up repeatedly while its neighbors stay quiet.";
      },
    });
    return {
      el, group:"dashboard", stepNav:true, ...steps,
      notes:"What: Follow link B, then freeze interval D. The grid is synthetic; captions beside it summarize the published panels.\nWhy: A tier snapshot, per-link persistence and simultaneous prevalence have different denominators. None diagnoses a slow service or establishes rerouting capacity.\nWhen: Before clearing the network, check the actual output and the interval when your service slowed.",
    };
  },
});
