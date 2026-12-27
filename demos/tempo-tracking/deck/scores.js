window.CracktroDeck.slide({
  id:"scores",scope:true,
  css:`
    .pairs { width:100%; height:465px; display:block; fill:var(--ink); }
    .pairs text { font-size:30px; }
    .pairs .pair-key { font:25px ui-monospace,monospace; fill:var(--muted); }
    .pairs .pair-value { font:760 44px system-ui,sans-serif; }
    .active .pairs .spike { animation:trace-score .16s linear var(--delay) both paused; }
    @keyframes trace-score { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    .pairs .expand-score { transform-origin:182px 218px; }
    :is(.still,.cr-still,.motion-off) .pairs .spike { animation:none !important; }
    :is(.still,.cr-still,.motion-off) .pairs .expand-score { --cr-tween:none; }
    @media (prefers-reduced-motion:reduce) {
      .active .pairs .spike { animation:none; }
      .pairs .expand-score { --cr-tween:none; }
    }
    .pair-actions { display:flex; align-items:center; gap:12px; }
    .slide .pair-math { display:inline-flex; align-items:center; width:auto; height:auto; gap:10px; margin-left:auto; opacity:1; }
    .pair-story { min-height:96px; display:grid; align-content:center; font-size:32px; }
  `,
  build:({ h,s,hbib,frame,stepper }) => {
    const pairs = [
      ["Ballroom","RNN 20 → 82","CMLt",830,854],
      ["Ballroom","RNN 20 → 82","AMLt",924,922],
      ["Greek","GMM 18 → 35","CMLt",778,935],
      ["Hainsworth","RNN 20 → 55","CMLt",803,791],
    ];
    const value = n => (n/1000).toFixed(3);
    const diff = (a,b) => `${b>a ? "+" : "−"}${(Math.abs(b-a)/10).toFixed(1)}`;
    const label = (x,y,t,cls="",anchor="start") => s("text",{x,y,class:cls,"text-anchor":anchor},t);
    // Table 1 order: F, Cem, CMLt, AMLt, D, then DB-F where reported.
    const datasets = ["Ballroom","Hainsworth","SMC","Greek","Indian","Turkish"];
    const train = datasets.map((name,i) => {
      const count = i<3 ? 5 : 6;
      const start = i<3 ? 5*i : 15+6*(i-3);
      return s("g",{},
        label(7+50*start+25*count,32,name,"","middle"),
        s("path",{d:`M${17+50*start} 49h${count*50-20}`,stroke:"var(--rule)","stroke-width":3}),
        ...Array.from({length:count},(_,j) => {
          const down = name==="Ballroom" && j===3;
          return s("path",{class:"spike",pathLength:1,"stroke-dasharray":"1 1",
            style:`--delay:${(start+j)*40}ms`,fill:"none",stroke:down ? "var(--amber)" : "var(--teal)",
            "stroke-width":7,"stroke-linejoin":"round","data-cr-chart-mark":"",
            d:`M${7+50*(start+j)} 146h12l13 ${down ? 72 : -72} 13 ${down ? -72 : 72}h12`});
        }));
    });
    const prompt = s("g",{},label(8,294,"Which Ballroom test slipped?","pair-value"),
      label(8,364,"Strict (CMLt) follows the reference beat continuously."),
      label(8,418,"Flexible (AMLt) also accepts tapping twice as fast."));
    const answer = s("g",{class:"expand-score tempo-move","data-cr-chart-mark":""},
      s("path",{d:"M182 218V245H8",fill:"none",stroke:"var(--amber)","stroke-width":4}),
      label(8,290,"BALLROOM  /  RNN 20 → 82","pair-key"),
      label(878,290,"PERCENTAGE POINTS","pair-key","end"),
      ...pairs.slice(0,2).map(([,,metric,a,b],i) => {
        const y = 356+76*i;
        return s("g",{},label(8,y,`${i ? "Flexible" : "Strict"} · ${metric}`),
          label(295,y,`${value(a)} → ${value(b)}`,"pair-value"),
          s("g",{fill:i ? "var(--amber)" : "var(--teal)"},label(878,y,diff(a,b),"pair-value","end")));
      }));
    const greek = s("g",{},label(947,234,"GREEK  /  STRICT CMLt · GMM 18 → 35","pair-key"),
      label(947,275,"0.778 → 0.935 (+)"),
      label(947,313,"(+) significant vs 0.778 · one-way ANOVA p<.05","pair-key"));
    const extra = s("g",{class:"tempo-enter"},s("rect",{x:925,y:338,width:739,height:125,fill:"var(--rule)",opacity:.28}),
      label(947,372,"EXTRA RUN  /  OUTSIDE THE 33","pair-key"),
      label(947,410,"Hainsworth · strict CMLt · RNN 20 → 55"),
      label(947,448,"0.803 → 0.791   (main run: 0.805)","pair-key"));
    const plot = s("svg",{class:"pairs",viewBox:"0 0 1664 465",role:"img","data-cr-chart":""},
      ...train,prompt,answer,greek,extra);
    const story = h("div",{class:"pair-story","aria-live":"polite"});
    const cues = [
      "Find the downward spike. Predict the test before you check the scores.",
      "Flexible continuity fell 0.2 percentage points. Strict continuity rose 2.4.",
      "The Greek (+) marks a significant gain. The 32 rises count direction only.",
      "Hainsworth fell with 55 tempos, but the main run used 82."
    ];
    let current = 0;
    const math = window.CracktroDeck.explain({
      title:"Read one matched comparison",
      steps:() => {
        const [dataset,system,metric,a,b] = pairs[current || 2];
        return [
          { text:`${dataset}, ${system}, ${metric}: ${value(a)} to ${value(b)}. Krebs, Böck & Widmer (2015), §3.2, p. 75; §4.2, pp. 76–77; Table 1, p. 77.` },
          { text:"These scores are fractions. Keep dataset, tracker and metric fixed. Subtract original from proposed, then multiply by 100 for percentage points.",math:`(${value(b)} - ${value(a)}) * 100 = ${((b-a)/10).toFixed(1)}` },
          { text:"Count upward changes, not significance marks: three beat datasets with five available metrics each, three bar datasets with six each. Ignore unavailable dashes and the auxiliary 55-tempo rows.",math:"3 * 5 + 3 * 6 = 33" },
          { text:"One main score fell. The grid and transitions changed together. Observations, initial distribution and tempo range were fixed within tracker.",math:"33 - 1 = 32" },
          ...(current ? [{text:"Ballroom strict continuity rose while flexible continuity fell. Compare the strict score in percentage points.",math:"(0.854 - 0.830) * 100 = 2.4"}] : []),
          { text:"Printed + means one-way ANOVA p < .05 vs the preceding row: Ballroom Cem, Greek CMLt and Indian F, Cem, AMLt and D (Table 1). No confidence intervals or multiple-test adjustment reported. An unmarked difference does not prove equivalence." },
        ];
      },
    });
    math.classList.add("pair-math");
    math.append(h("span",{},"Show the math"));
    const buttons = ["Strict fell","Flexible fell","Greek (+)","Extra · 55","Reset"].map((t,i) => {
      const b = h("button",{type:"button"},t);
      b.addEventListener("click",() => {
        const target = [1,1,2,3,0][i];
        while (nav.current()<target) nav.onNext();
        while (nav.current()>target) nav.onPrev();
        if (i<2) show(target,i);
      });
      return b;
    });
    function show(i,choice) {
      current = i;
      buttons.slice(0,4).forEach((b,j) => b.setAttribute("aria-pressed",String(i>0 && i===j)));
      prompt.style.visibility = i ? "hidden" : "visible";
      answer.style.visibility = i ? "visible" : "hidden";
      answer.style.transform = `scale(${i ? 1 : 0})`;
      extra.style.visibility = i>=3 ? "visible" : "hidden";
      const feedback = choice===0 ? "Not quite. " : choice===1 ? "Right. " : "";
      story.replaceChildren(h("strong",{class:"tempo-enter"},feedback+cues[i]));
      plot.setAttribute("aria-label",`32 scores rose. The fourth Ballroom spike points down. ${
        i ? "Ballroom strict CMLt 0.830 to 0.854, flexible AMLt 0.924 to 0.922." :
        "Which fell? Strict continuity follows the reference beat. Flexible also accepts double time."}
        Greek strict CMLt 0.778 to 0.935. Plus means significant versus 0.778 by one-way ANOVA, p below .05.
        ${i===3 ? "Outside the 33: Hainsworth strict 0.803 to 0.791, versus 0.805 in the main run." : ""}`);
    }
    const el = frame("Matched scores  /  Table 1","Only one of 33 main scores fell",
      "Each spike compares one score, original to proposed. Up means higher, not how much higher.",
      h("div",{},plot,story,h("div",{class:"pair-actions"},...buttons,math)),
      h("span",{},hbib("krebs2015","Krebs et al. (2015)")," · Table 1 · The grid and transitions changed together. The gate alone wasn’t tested."));
    const nav = stepper(3,{el,onStep:i => show(i),describe:cues.slice(1)});
    return { el,group:"audit",graph:{soundtrack:false},stepNav:true,
      notes:"What: Each spike matches one dataset, tracker and metric. Only one points down.\nWhy: Ballroom falls on flexible continuity even while strict continuity rises. The redesign bundled two changes.\nWhen: Ask for a strict or flexible prediction before revealing the pair. Interpret the Greek plus and exclude the extra run before the new trace.",
      ...nav,
    };
  },
});