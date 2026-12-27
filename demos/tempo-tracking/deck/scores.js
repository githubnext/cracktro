window.CracktroDeck.slide({
  id:"scores",scope:true,
  css:`
    .pairs { width:100%; height:414px; display:block; fill:var(--ink); }
    .pairs text { font-size:30px; }
    .pairs .pair-key { font:25px ui-monospace,monospace; fill:var(--muted); }
    .pairs .pair-value { font:760 70px system-ui,sans-serif; paint-order:stroke; stroke:var(--paper); stroke-width:10; }
    .pairs .pair-line { transform-box:fill-box; transform-origin:left; }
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
        "Strict continuity improves. What if double time counts too?",
        "The strict test counts how much of the music the tracker follows continuously at the reference beat."],
      ["Ballroom","RNN 20 → 82","AMLt",924,922,
        "The flexible score slips by just 0.2 percentage points.",
        "Allowing other beat levels, like tapping twice as fast, raises both scores but reverses their order."],
      ["Greek","GMM 18 → 35","CMLt",778,935,
        "The authors flagged the Greek gain of 15.7 percentage points.",
        "They tested it against the original Greek tracker. A higher score alone doesn’t establish significance."],
      ["Hainsworth","RNN 20 → 55","CMLt",803,791,
        "The extra run falls too. It’s outside the 33.",
        "The main run used 82 tempos. Changing both grid and transitions means we can’t isolate the gate."],
    ];
    const value = n => (n/1000).toFixed(3);
    const diff = (a,b) => `${b>a ? "+" : "−"}${(Math.abs(b-a)/10).toFixed(1)}`;
    const x = points => 800+130*points;
    const label = (x,y,t,cls="",anchor="start") => s("text",{x,y,class:cls,"text-anchor":anchor},t);
    const rows = pairs.slice(0,2).map(([,,metric,a,b],i) => {
      const y = 105+i*107;
      const color = b>a ? "var(--teal)" : "var(--amber)";
      const offset = x((b-a)/10)-x(0);
      const line = s("rect",{ x:x(0)+Math.min(0,offset),y:y-19,width:Math.abs(offset),height:38,fill:color,
        class:`pair-line tempo-move ${b<a ? "down" : ""}`,"data-cr-chart-mark":"" });
      const reading = s("g",{fill:color},
        label(x(0)+offset+(i ? -22 : 22),y+23,diff(a,b),"pair-value",i ? "end" : "start"));
      const el = s("g",{},label(8,y+10,`${i ? "Flexible" : "Strict"} · ${metric}`),
        label(1648,y+10,`${value(a)} → ${value(b)}`,"","end"),line,reading);
      return { el,line,reading };
    });
    const greek = s("g",{},label(8,312,"GREEK  /  STRICT · GMM 18 → 35","pair-key"),
      label(8,356,"0.778 → 0.935 (+)"),
      label(8,397,"(+) Significant vs. Greek 0.778 · one-way ANOVA, p < .05","pair-key"));
    const extra = s("g",{},s("rect",{x:925,y:276,width:739,height:138,fill:"var(--rule)",opacity:.28}),
      label(950,312,"EXTRA RUN  /  NOT IN THE 33","pair-key"),
      label(950,356,"Hainsworth · strict · RNN 20 → 55"),
      label(950,397,"0.803 → 0.791   (main run: 0.805)","pair-key"));
    const plot = s("svg",{class:"pairs",viewBox:"0 0 1664 414",role:"img","data-cr-chart":""},
      label(8,36,"BALLROOM  /  RNN 20 → 82","pair-key"),
      label(1648,36,"ORIGINAL → PROPOSED","pair-key","end"),
      ...[-3,-2,-1,0,1,2,3].map(n => s("g",{},
        label(x(n),36,n>0 ? `+${n}` : String(n).replace("-","−"),"pair-key","middle"),
        s("path",{d:`M${x(n)} 49V259`,stroke:n ? "var(--rule)" : "var(--ink)","stroke-width":n ? 2 : 5}))),
      ...rows.map(row => row.el),greek,extra);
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
      buttons.slice(0,4).forEach((b,j) => b.setAttribute("aria-pressed",String(i===j)));
      rows.forEach(({ line,reading },j) => {
        line.style.transform = `scaleX(${j<=i ? 1 : 0})`;
        reading.style.visibility = j<=i ? "visible" : "hidden";
      });
      greek.style.visibility = i>=2 ? "visible" : "hidden";
      extra.style.visibility = i>=3 ? "visible" : "hidden";
      const [dataset,,metric,a,b,title,detail] = pairs[i];
      story.replaceChildren(h("div",{class:"tempo-enter"},h("strong",{},title),h("p",{},detail)));
      plot.setAttribute("aria-label",`${dataset} ${metric}: ${value(a)} to ${value(b)}, change ${diff(a,b)} percentage points. Higher is better.`);
    }
    const el = frame("Matched scores  /  Table 1","Only Ballroom’s flexible score fell",
      "32 of 33 main scores rose. Bars show the change in continuity, in percentage points.",
      h("div",{},plot,story,h("div",{class:"pair-actions"},...buttons,math)),
      h("span",{},hbib("krebs2015","Krebs et al. (2015)")," · Table 1 · (+) significant gain. The grid and transitions changed together. The gate alone wasn’t tested."));
    return { el,group:"audit",graph:{soundtrack:false},stepNav:true,
      notes:"What: Match the tracker, dataset and metric before comparing scores.\nWhy: Ballroom falls on flexible continuity even while strict continuity rises. The redesign bundled two changes.\nWhen: Ask which comparison reverses, interpret the Greek plus, then separate the auxiliary row before the new trace.",
      ...stepper(3,{el,onStep:show,describe:pairs.slice(1).map(p => p[5])}),
    };
  },
});