window.CracktroDeck.slide({
  id:"weights", scope:true,
  css:`
    .weight-plots { display:grid; grid-template-columns: 960px 1fr; gap:24px; height:522px; }
    .weight-plots svg { width:100%; height:100%; }
    .weight-controls { display:flex; align-items:center; gap:24px; height:108px; }
    .weight-controls label { font-weight:700; min-width:220px; }
    .weight-controls input { width:345px; height:48px; cursor:pointer; }
    .weight-controls .weight-math { display:inline-flex; width:auto; height:auto; gap:12px; opacity:1; margin-left:auto; align-items:center; }
    .weight-bar { transform-origin:0 0; --cr-tween:transform .65s ease; }
    .active .weight-trace { animation:trace-peak 1.4s ease-out both paused; }
    @keyframes trace-peak { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    :is(.still,.cr-still,.motion-off) .weight-trace { animation:none !important; }
    :is(.still,.cr-still,.motion-off) .weight-bar { --cr-tween:none; }
    @media (prefers-reduced-motion:reduce) {
      .active .weight-trace { animation:none; }
      .weight-bar { --cr-tween:none; }
    }
  `,
  build({ h, s, uid, url, hbib, frame, stepper }) {
    const ink="var(--ink)", muted="var(--muted)", teal="var(--teal)", amber="var(--amber)", rule="var(--rule)";
    const text = (x,y,value,size=28,fill=ink,anchor="start") =>
      s("text",{x,y,fill,"font-size":size,"font-weight":620,"text-anchor":anchor},value);
    const weight = (ratio,lambda) => Math.exp(-lambda*Math.abs(ratio-1));
    const position = text(119,247,"",42,ink,"middle");
    const stay = text(350,121,"",31,teal), change = text(350,306,"",31,amber);
    const switchBar = s("rect",{class:"weight-bar",width:556,height:32,rx:5,fill:amber,"data-cr-chart-mark":""});
    const switchPath = s("path",{d:"M218 235 C274 235 258 339 324 339",fill:"none",stroke:amber,
      "stroke-width":7,"marker-end":url("switch")});
    const summary = text(12,474,"",31);
    const reading = text(12,514,"",26,muted);
    const watch = s("svg",{viewBox:"0 0 960 522",role:"img","data-cr-chart":""},
      s("defs",{},...[["stay",teal],["switch",amber]].map(([id,fill]) =>
        s("marker",{id:uid(id),viewBox:"0 0 10 10",refX:9,refY:5,markerWidth:4,markerHeight:4,orient:"auto"},
          s("path",{d:"M0 0 L10 5 L0 10 Z",fill})))),
      text(12,40,"SYNTHETIC  /  120 BPM",27,amber),text(906,40,"Relative weight",27,muted,"end"),
      s("path",{d:"M12 62 H906 M12 423 H906",stroke:rule,"stroke-width":2}),
      s("circle",{cx:119,cy:235,r:96,stroke:ink,"stroke-width":5,fill:"none"}),
      s("circle",{cx:119,cy:235,r:85,stroke:amber,"stroke-width":9,"stroke-dasharray":"6 15.36",fill:"none"}),
      position,text(119,282,"of 25",24,muted,"middle"),
      s("path",{d:"M218 235 C274 235 258 154 324 154",fill:"none",stroke:teal,"stroke-width":7,"marker-end":url("stay")}),
      stay,s("rect",{x:350,y:138,width:556,height:32,rx:5,fill:teal}),text(906,211,"1",30,teal,"end"),
      switchPath,change,s("g",{transform:"translate(350 323)"},switchBar),summary,reading);
    const raw = text(906,396,"",30,amber,"end");
    watch.append(raw);

    const x = ratio => 72+420*(ratio-.4);
    const peak = s("svg",{viewBox:"0 0 680 522",role:"img","data-cr-chart":"",
      "aria-label":"Figure 2. Relative weight reaches one at equal tempos. The peak narrows as lambda increases from 10 to 25 to 100."},
      text(17,40,"FIG. 2  /  Paper settings",27,teal),
      ...[0,.5,1].flatMap(v=>[
        s("path",{d:`M72 ${411-300*v} H639`,stroke:rule,"stroke-width":2}),
        text(57,420-300*v,String(v),24,muted,"end")]),
      ...[.4,.7,1,1.3,1.6].map(r=>text(x(r),449,String(r),25,r===1?ink:muted,"middle")),
      text(350,505,"New BPM ÷ old BPM",28,ink,"middle"));
    [10,25,100].forEach((lambda,i)=>{
      const color=[teal,amber,ink][i], dash=["12 7","15 5 3 5","none"][i];
      const d = Array.from({length:1351},(_,j)=>{
        const r=.4+j/1000;
        return `${j?"L":"M"}${x(r).toFixed(2)} ${(411-300*weight(r,lambda)).toFixed(2)}`;
      }).join("");
      const style=i===2?{pathLength:1,"stroke-dasharray":"1 1",class:"weight-trace","data-cr-chart-mark":""}:{"stroke-dasharray":dash};
      peak.append(s("path",{d,stroke:color,fill:"none","stroke-width":i===2?7:5,...style}),
        s("path",{d:`M441 ${157+i*53} h70`,stroke:color,"stroke-width":5,"stroke-dasharray":dash}),
        text(528,166+i*53,`λ = ${lambda}`,24,color));
    });
    peak.append(s("circle",{cx:x(1),cy:111,r:11,fill:amber}),text(x(1),87,"Stay",25,amber,"middle"));
    const slider = h("input",{id:uid("penalty"),type:"range",min:0,max:6,step:1,value:0});
    const label = h("label",{for:slider.id});
    const positions = [24,25].map(p=>h("button",{type:"button"},`Position ${p}`));
    const reset = h("button",{type:"button"},"Reset");
    let pos=25, penalty=0;
    const math = window.CracktroDeck.explain({title:"Which exits get a weight?",steps:()=>{
      const w=weight(100/120,penalty);
      return [
        {text:`At position ${pos}, ${pos===25?`switching has weight ${w.toFixed(6)} against 1 for staying.`:"only position 25 at 120 BPM is next. Switching is unavailable, not a low score."} Krebs, Böck & Widmer (2015), pp. 74–75, Eqs. 7, 9–10 and Fig. 2.`},
        {text:"Synthetic clock: 20 ms per frame. Divide seconds per minute by beats per minute and seconds per frame. Only leaving position 25 enters a new beat.",math:"60/(120 * 0.020) = 25"},
        {text:"At beat entry, r is new BPM divided by old BPM. The dimensionless penalty λ scales the absolute distance d from equal tempo. Eq. 10 gives the relative weight.",math:"w = e^(-lambda * d)"},
        {text:"Staying gives d = 0 and weight 1. For 120 to 100 BPM the ratio is below one, so subtract it from one.",math:"d = 1 - 100/120 = 1/6"},
        ...(pos===25 ? [
          {text:"Substitute the slider value for the switch bar.",math:`w = e^(-${penalty}/6) ~~ ${w.toFixed(6)}`},
          {text:"Divide by the total over both permitted exits. This is a transition probability, not the probability of a decoded path.",math:`P = w/(1+w) ~~ ${(w/(1+w)).toFixed(6)}`},
        ] : [{text:`At position 24 the beat gate is closed even at λ = ${penalty}. Normalize the single continuation alone.`,math:"P = 1/1 = 1"}]),
        {text:"The separate Figure 2 curves use λ = 10, 25 and 100, not the slider. They all reach 1 at r = 1. Viterbi compares whole paths with audio evidence (Eq. 1, p. 73). This ideal calculation does not prune small weights or use reciprocal interval ratios."},
      ];
    }});
    math.classList.add("weight-math");
    math.append(h("span",{},"Show the math"));
    const el = frame("Score  /  Beat entry","The penalty changes the odds, not the exits",
      "If we raise the penalty λ from 0 to 6, can the clock still slow to 100 BPM?",
      h("div",{},h("div",{class:"weight-plots"},watch,peak),
        h("div",{class:"weight-controls"},label,slider,...positions,reset,math)),
      [hbib("krebs2015","Krebs, Böck & Widmer (2015)")," · Eqs. 9–10 and Fig. 2 · Ideal weights, before any pruning"]);
    function paint(p,l) {
      pos=p; penalty=l;
      const open=p===25, w=weight(100/120,l);
      slider.value=String(l); label.textContent=`Penalty λ = ${l}`;
      positions.forEach((b,i)=>b.setAttribute("aria-pressed",String(p===24+i)));
      position.textContent=String(p);
      stay.textContent=open?"Stay at 120  ·  next beat, position 1":"Stay at 120  ·  position 25";
      change.textContent=open?"Switch to 100  ·  next beat, position 1":"Switch to 100  ·  unavailable";
      switchPath.style.visibility=open?"visible":"hidden";
      switchBar.style.transform=`scaleX(${open?w:0})`;
      raw.textContent=open?w.toFixed(6):"";
      summary.textContent=open?`Switch probability: ${(w/(1+w)).toFixed(6)}  ·  two legal exits`:"One legal exit: continue at 120 BPM with probability 1.";
      reading.textContent=open?"Viterbi scores whole paths with audio, not just these two moves.":"Changing λ cannot open the gate between beats.";
      watch.setAttribute("aria-label",`Synthetic, position ${p} at 120 BPM, λ ${l}. ${stay.textContent}, weight 1. ${change.textContent} ${raw.textContent}. ${summary.textContent}`);
    }
    positions.forEach((b,i)=>b.addEventListener("click",()=>paint(24+i,penalty)));
    slider.addEventListener("input",()=>paint(pos,slider.valueAsNumber));
    slider.addEventListener("keydown",e=>{if(/^(Arrow|Home|End|Page)/.test(e.key)) e.stopPropagation();});
    reset.addEventListener("click",()=>paint(25,0));
    return {el,group:"score",stepNav:true,...stepper(2,{el,
      describe:["Raise λ to 6 without removing the slower exit.","Move back to position 24: only continuation is allowed."],
      onStep(i){paint(i===2?24:25,i===0?0:6);}}),
      notes:"What: This synthetic clock has two exits at beat entry. The ideal penalty shrinks the slower move’s weight, not the list of moves.\nWhy: Normalizing gives a local transition probability. The decoder also weighs observations along whole paths.\nWhen: Ask which arrow disappears, raise λ, then step back one frame. Reset and try the slider. Does a sharper peak improve timing?"};
  },
});