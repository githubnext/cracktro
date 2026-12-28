window.CracktroDeck.slide({
  id:"hot-links", scope:true,
  css:`
    .hot-board { display:grid; grid-template-columns:1144px minmax(0,1fr); grid-template-rows:minmax(0,1fr) 64px; gap:18px 32px; height:100%; }
    .hot-matrix { display:block; width:100%; height:100%; }
    .hot-paper { align-self:center; border-left:3px solid var(--rule); padding-left:27px; }
    .hot-paper h3 { color:var(--teal); font:750 27px/1.2 ui-monospace,monospace; margin:0 0 25px; text-transform:uppercase; letter-spacing:0; }
    .hot-paper p { font-size:31px; line-height:1.29; }
    .hot-paper p + p { padding-top:24px; }
    .hot-paper .hot-cohort { display:block; color:var(--muted); font-size:25px; margin-bottom:4px; }
    .hot-controls { grid-column:1/-1; display:flex; align-items:center; gap:24px; }
    .hot-controls p { font-size:29px; color:var(--muted); }
    .hot-controls button:first-child { min-width:262px; }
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
    const rowData = hot[row], columnData = hot.map(link => link[column]);
    const count = values => values.filter(Boolean).length;
    const rowHits = count(rowData), columnHits = count(columnData);
    const text = labels(690, 29);
    const cellW = 105, cellH = 44;
    const dx = 118, dy = 56;
    const x = i => 145 + dx * i;
    const y = i => 123 + dy * i;
    const lane = (left, top, width, height) => s("rect", {
      x:left, y:top, width, height, rx:8, fill:"none", stroke:teal, "stroke-width":3,
      opacity:.22,
    });
    const across = lane(x(0)-7, y(row)-6, dx * rowData.length, dy);
    const down = lane(x(column)-7, y(0)-6, dx, dy * columnData.length);
    const cursor = s("path", {
      fill:"none", stroke:teal, "stroke-width":6, "stroke-linecap":"round",
      transform:"translate(0 0)", "data-cr-chart-mark":"",
    });
    const counted = (r, c) => s("circle", {
      cx:x(c)+cellW/2, cy:y(r)+cellH/2, r:20, fill:"none", stroke:teal, "stroke-width":3, visibility:"hidden",
    });
    const rowMarks = rowData.map((hot, c) => hot ? counted(row, c) : null);
    const columnMarks = columnData.map((hot, r) => hot ? counted(r, column) : null);
    const rowValue = text(868, y(row)+31, "", 58, teal);
    const columnValue = text(x(column)+cellW/2, 518, "", 48, teal, "middle");
    const columnLabel = text(x(column)+cellW/2, 549, "LINKS HOT IN D", 25, muted, "middle");
    const art = chart(1144, 558, { class:"hot-matrix" },
      text(0, 33, "SYNTHETIC", 27, teal),
      s("circle", { cx:206, cy:23, r:10, fill:amber }),
      text(230, 33, "Hot: ≥70% utilized", 28, ink),
      text(505, 33, "—  Below threshold", 28, muted),
      text(487, 74, "Intervals →", 27, muted, "middle"),
      text(0, 105, "Links ↓", 27, muted),
      ...rowData.map((_, i) => text(x(i)+cellW/2, 105, "ABCDEF"[i], 28, i === column ? teal : ink, "middle")),
      ...hot.map((link, r) => s("g", {},
        text(102, y(r)+33, "ABCDEF"[r], 29, r === row ? teal : ink, "middle"),
        ...link.map((value, c) => s("g", {},
          s("rect", { x:x(c), y:y(r), width:cellW, height:cellH, rx:4, fill:"none", stroke:rule, "stroke-width":2 }),
          value
            ? s("circle", { cx:x(c)+cellW/2, cy:y(r)+cellH/2, r:12, fill:amber })
            : s("path", { d:`M${x(c)+cellW/2-8} ${y(r)+cellH/2}h16`, stroke:muted, "stroke-width":3 }))))),
      across, down, ...rowMarks.filter(Boolean), ...columnMarks.filter(Boolean), cursor,
      rowValue, text(868, y(row)+64, "INTERVALS HOT", 24, muted), text(868, y(row)+94, "FOR LINK B", 24, muted),
      columnValue, columnLabel);

    const paperFacts = h("aside", { class:"hot-paper" },
      h("h3", {}, "In the paper"),
      h("p", {}, h("span", { class:"hot-cohort" }, "CLD4 and CLD5 core · Fig. 10(c)"),
        "Roughly ", h("strong", {}, "20%"), " of links were hot in at least half of their sampled intervals."),
      h("p", {}, h("span", { class:"hot-cohort" }, "CLD5 core · Fig. 13"),
        "In about a day of 5-minute bins, the plotted peak was below ", h("strong", {}, "25%"), " hot at once."));
    const toggle = button("Freeze interval D", () => {
      if (steps.current()) steps.onPrev();
      else steps.onNext();
    });
    const verdict = h("p", { role:"status" });
    const math = showMath({
      title:"Check which denominator changes",
      steps:() => [
        { text:"Benson, Akella & Maltz (2010), PDF pp. 9–11, §§6.2–6.3.1 and Figs. 9, 10, 13. Let U be utilization as a fraction of link capacity. H marks a hot link-interval cell. The threshold does not test for loss.", math:"H = 1 \"if\" U >= 0.70; H = 0 \"otherwise\"" },
        { text:"Figure 9 shows utilization, not hot-interval frequency. It holds time fixed for a selected five-minute interval: edge is mostly light; PRV2 aggregation is busier than the plotted clouds; CLD4 has a stronger core tail. EDU2 is absent. At utilization u, the curve counts the share of plotted links at or below u.", math:"F(u) = (\"links with\" U <= u)/(\"observed links in the site and tier\")" },
        ...(steps.current() ? [columnMath, rowMath] : [rowMath, columnMath]),
        { text:"Figure 10(a,b) and §6.3.1 report the edge and aggregation share above 0.1% hot intervals; PRV2 has a visible aggregation tail. Figure 10(c) and p. 10 give the CLD4/5 core share hot in at least half of intervals. These shares are reported, not recomputed from traces.", math:[
          "(\"edge and aggregation links with\" P > 0.001)/(\"observed edge and aggregation links\") = 0.03",
          "(\"CLD4/5 core links with\" P >= 0.50)/(\"observed CLD4/5 core links\") ~~ 0.20",
        ] },
        { text:"Figure 13 uses about a day of five-minute bins and different scales for each site. At the rare CLD1 peak read about 0.002; for CLD2, many bars reach about 0.02–0.03, and the gap is unexplained. CLD5's tallest bars approach 0.24. These are approximate graph readings, expressed as percentages by multiplying by 100.", math:[
          "0.002 * 100 = 0.2", "(0.02 * 100) \"to\" (0.03 * 100) = 2 \"to\" 3", "0.24 * 100 = 24 < 25",
        ] },
        { text:"The CLD1 conversion uses the plotted fraction instead of the conflicting percentage in §6.3.1. To count distinct links ever hot, you need link identities across intervals; none of these plotted per-interval fractions supplies them. Spare capacity is not necessarily on an eligible path." },
      ],
    });
    const rowMath = {
      text:"Follow the same link over time (persistence, P). Count its hot intervals, then divide by all sampled intervals for that link. Figure 10 distributes P across links; the example here is synthetic.",
      math:`P_B = ("hot intervals for B")/("observed intervals for B") = ${rowHits}/${rowData.length}`,
    };
    const columnMath = {
      text:"Freeze time and count across links (prevalence, Q). Divide hot links by all observed links in that interval. Figure 13 tracks Q over time at each site; the example here is synthetic.",
      math:`Q_D = ("hot links in D")/("observed links in D") = ${columnHits}/${columnData.length}`,
    };
    preview(art, "visual");
    const el = frame("Dashboard audit / Hot links", "A small hot-link share can still include your output",
      "Follow one link over time. Then freeze time and count across links.",
      h("div", { class:"hot-board" }, art, paperFacts,
        h("div", { class:"hot-controls" }, toggle, verdict, math)),
      h("span", {}, hbib("benson2010", "Benson, Akella & Maltz (2010)"), " · Figs. 9, 10, 13"));

    const setAttr = (node, name, value) => {
      if (node.getAttribute(name) !== value) node.setAttribute(name, value);
    };
    let settleScan = false;
    function paint(scanColumn, progress) {
      const values = scanColumn ? columnData : rowData;
      const marks = scanColumn ? columnMarks : rowMarks;
      const position = progress * values.length;
      const visited = Math.floor(position + .5);
      const hits = count(values.slice(0, visited));
      const setCount = (node, n, total) => {
        const value = `${n} of ${total}`;
        if (node.textContent !== value) node.textContent = value;
      };
      setCount(rowValue, scanColumn ? rowHits : hits, rowData.length);
      if (scanColumn) setCount(columnValue, hits, columnData.length);
      marks.forEach((mark, i) => { if (mark) setAttr(mark, "visibility", i < visited ? "visible" : "hidden"); });
      setAttr(cursor, "transform", scanColumn
        ? `translate(${x(column)-7} ${y(position)-6})`
        : `translate(${x(position)-7} ${y(row)-6})`);
      setAttr(cursor, "visibility", progress === 1 ? "hidden" : "visible");
    }
    const steps = stepper(1, {
      el,
      describe:["Freeze interval D. Scan down the links: link C is the only one hot in this interval."],
      onStep(i, total, { direction, instant }) {
        settleScan = direction < 0 || instant;
        const inactiveMarks = i ? rowMarks : columnMarks;
        inactiveMarks.forEach(mark => { if (mark) setAttr(mark, "visibility", "hidden"); });
        across.setAttribute("opacity", i ? ".4" : "1");
        down.setAttribute("opacity", i ? "1" : ".22");
        cursor.setAttribute("d", i ? `M0 0h${dx}` : `M0 0v${dy}`);
        columnValue.setAttribute("visibility", i ? "visible" : "hidden");
        columnLabel.setAttribute("visibility", i ? "visible" : "hidden");
        toggle.textContent = i ? "Follow link B" : "Freeze interval D";
        verdict.textContent = i ? "Check link C if it carries your slow request." : "Now ask: how many links are hot together?";
        art.setAttribute("aria-label", `Synthetic grid. Link B is hot in ${rowHits} of ${rowData.length} intervals.${
          i ? ` Only link C is hot in interval D: ${columnHits} of ${columnData.length} links.` : ""}`);
        paint(i === 1, settleScan || window.CracktroDeck.reducedMotion() ? 1 : 0);
      },
    });
    const scanMs = 1050;
    return {
      el, group:"dashboard", stepNav:true, ...steps,
      graph:{
        signals:{ rowScan:scanMs },
        operators:{ scan:{ op:"StepRise", params:{ count:1 } } },
        tracks:{ version:1, bpm:60, rowsPerBeat:1000, tracks:{
          reveal:[{ row:0, value:0, interp:"linear" }, { row:scanMs, value:1 }],
        } },
        stepMs:scanMs, stillMs:scanMs,
        render({ values, domains }) {
          const i = steps.current();
          if (domains.step === i) paint(i === 1, settleScan ? 1 : i ? values["--reveal-1"] : values["--rowScan"]);
        },
      },
      notes:"What: Scan along link B and then down interval D. The grid is synthetic; the paper callout uses a separate cohort.\nWhy: A tier snapshot, per-link persistence and simultaneous prevalence have different denominators. None diagnoses a slow service or establishes rerouting capacity.\nWhen: Link C is the only hot link in interval D. Check that output if it is on the request path; verify whether it actually queued or dropped packets.",
    };
  },
});
