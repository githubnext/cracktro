window.CracktroDeck.slide({
  id:"scores",scope:true,
  css:`
    .pairs { width:100%; height:414px; display:block; fill:var(--ink); }
    .pairs text { font-size:30px; }
    .pairs .pair-key { font:25px ui-monospace,monospace; fill:var(--muted); }
    .pairs .pair-value { font:700 30px ui-monospace,monospace; }
    .pairs .pair-focus { fill:var(--amber); opacity:.095; }
    .pairs .pair-line { stroke-width:9; stroke-linecap:round; transform-box:fill-box; transform-origin:left; }
    .pairs .pair-line.down { transform-origin:right; }
    .pair-actions { display:flex; align-items:center; gap:12px; }
    .slide .pair-math { display:inline-flex; align-items:center; width:auto; height:auto; gap:10px; margin-left:auto; opacity:1; }
    .pair-story { min-height:116px; display:grid; align-content:center; }
    .pair-story strong { font-size:35px; }
    .pair-story p { color:var(--muted); font-size:29px; }
  `,
  build:({ h,s,hbib,frame,stepper }) => {
    const pairs = [
      ["Ballroom","RNN 20 → 82","CMLt",830,854,
        "Strict timing improves. What if we accept a different beat level?",
        "CMLt counts the share tracked continuously at the reference beat level."],
      ["Ballroom","RNN 20 → 82","AMLt",924,922,
        "Same recordings, different test: down 0.2 percentage points.",
        "AMLt also accepts other metrical levels, such as tapping twice as fast. It’s a separate score."],
      ["Greek","GMM 18 → 35","CMLt",778,935,
        "Greek strict continuity rises 15.7 points and carries the paper’s +.",
        "The + marks a one-way ANOVA result (p < .05) against the row above. A rise alone doesn’t establish that."],
      ["Hainsworth","RNN 20 → 55","CMLt",803,791,
        "The 55-tempo variant also falls. It’s outside the main comparison.",
        "Against the same 0.803 baseline, the main 82-tempo model scored 0.805. The choice of row matters."],
    ];
    const value = n => (n/1000).toFixed(3);
    const diff = (a,b) => `${b>a ? "+" : "−"}${value(Math.abs(b-a))}`;
    const x = n => 650+(n-750)*2.4;
    const label = (x,y,t,cls="",anchor="start") => s("text",{x,y,class:cls,"text-anchor":anchor},t);
    const focus = s("rect",{class:"pair-focus tempo-move",x:0,y:65,width:1660,height:77,rx:10});
    const rows = pairs.map(([name,system,metric,a,b],i) => {
      const y = 104+i*82+(i===3 ? 22 : 0);
      const color = b>a ? "var(--teal)" : "var(--amber)";
      const line = s("line",{ x1:x(a),x2:x(b),y1:y,y2:y,stroke:color,
        class:`pair-line tempo-move ${b<a ? "down" : ""}`,"data-cr-chart-mark":"" });
      const end = s("path",{ d:`M${x(a)} ${y-13}l13 13 -13 13 -13 -13Z`,fill:color,
        class:"tempo-move","data-cr-chart-mark":"" });
      const reading = s("g",{},label(1290,y+10,value(a),"pair-value"),
        label(1420,y+10,value(b)+(i===2 ? "+" : ""),"pair-value"),
        label(1656,y+10,diff(a,b),"pair-key","end"));
      const el = s("g",{},label(13,y+10,name),label(228,y+10,system),label(487,y+10,metric),
        s("path",{ d:`M650 ${y}H1250`,stroke:"var(--rule)","stroke-width":2 }),
        line,s("circle",{ cx:x(a),cy:y,r:13,fill:"var(--paper)",stroke:"var(--ink)","stroke-width":4 }),
        end,reading);
      return { el,line,end,reading,offset:x(b)-x(a),y };
    });
    const plot = s("svg",{class:"pairs",viewBox:"0 0 1664 414",role:"img","data-cr-chart":""},
      focus,label(13,42,"DATASET","pair-key"),label(228,42,"TEMPOS","pair-key"),label(487,42,"TEST","pair-key"),
      ...[750,800,850,900,950,1000].map(n => label(x(n),42,value(n).slice(0,-1),"pair-key","middle")),
      label(1290,42,"○ OLD","pair-key"),label(1420,42,"◆ NEW","pair-key"),label(1656,42,"CHANGE","pair-key","end"),
      ...rows.map(row => row.el),
      s("path",{d:"M0 315H1270",stroke:"var(--rule)","stroke-width":2}),label(1290,322,"AUXILIARY  ↓","pair-key"));
    const story = h("div",{class:"pair-story","aria-live":"polite"});
    let current = 0;
    const math = window.CracktroDeck.explain({
      title:"Read one matched comparison",
      steps:() => {
        const [dataset,system,metric,a,b] = pairs[current];
        return [
          { text:`${dataset}, ${system}, ${metric}: ${value(a)} to ${value(b)}. Krebs, Böck & Widmer (2015), §3.2, p. 75; §4.2, pp. 76–77; Table 1, p. 77.` },
          { text:"These scores are fractions. Keep dataset, tracker and metric fixed. Subtract original from proposed, then multiply by 100 for percentage points.",math:`(${value(b)} - ${value(a)}) * 100 = ${((b-a)/10).toFixed(1)}` },
          { text:"Count upward changes, not significance marks: three beat datasets with five available metrics each, three bar datasets with six each. Ignore unavailable dashes and the auxiliary 55-tempo rows.",math:"3 * 5 + 3 * 6 = 33" },
          { text:"Only Ballroom AMLt fell among those main comparisons. The grid and transitions changed together. Observations, initial distribution and tempo range were fixed within tracker.",math:"33 - 1 = 32" },
          { text:"Printed + means one-way ANOVA p < .05 vs the preceding row: Ballroom Cem, Greek CMLt and Indian F, Cem, AMLt and D (Table 1). No confidence intervals or multiple-test adjustment reported. An unmarked difference does not prove equivalence." },
        ];
      },
    });
    math.classList.add("pair-math");
    math.append(h("span",{},"Show the math"));
    const buttons = ["Ballroom · strict","Ballroom · flexible","Greek · strict","Extra · 55","Reset"].map((t,i) => {
      const b = h("button",{type:"button"},t);
      b.addEventListener("click",() => show(i%4));
      return b;
    });
    function show(i) {
      current = i;
      focus.style.transform = `translateY(${rows[i].y-104}px)`;
      rows.forEach(({ line,end,reading,offset },j) => {
        buttons[j].setAttribute("aria-pressed",String(i===j));
        line.style.transform = `scaleX(${j<=i ? 1 : 0})`;
        end.style.transform = `translateX(${j<=i ? offset : 0}px)`;
        end.style.opacity = j<=i ? 1 : 0;
        reading.style.visibility = j<=i ? "visible" : "hidden";
      });
      const [dataset,,metric,a,b,title,detail] = pairs[i];
      story.replaceChildren(h("div",{class:"tempo-enter"},h("strong",{},title),h("p",{},detail)));
      plot.setAttribute("aria-label",`${dataset} ${metric}: ${value(a)} to ${value(b)}, change ${diff(a,b)}. Higher is better.`);
    }
    const el = frame("Matched scores  /  Table 1","Find the one decline",
      "32 of 33 main scores rose. Compare the same dataset, tracker and test. Higher is better.",
      h("div",{},plot,story,h("div",{class:"pair-actions"},...buttons,math)),
      h("span",{},hbib("krebs2015","Krebs et al. (2015)")," · Table 1 · (+) significant gain. Grid and transitions changed together. The gate alone wasn’t tested."));
    return { el,group:"audit",graph:{soundtrack:false},stepNav:true,
      notes:"What: Match the tracker, dataset and metric before comparing scores.\nWhy: Ballroom falls on flexible continuity even while strict continuity rises. The redesign bundled two changes.\nWhen: Ask which comparison reverses, interpret the Greek plus, then separate the auxiliary row before the new trace.",
      ...stepper(3,{el,onStep:show,describe:pairs.slice(1).map(p => p[5])}),
    };
  },
});