window.CracktroDeck.slide({
  id:"diff",scope:true,
  css:`
    .grid-picture { width:100%; height:469px; display:block; }
    .grid-feedback { height:82px; font-size:35px; font-weight:650; }
    .grid-controls { display:flex; align-items:center; gap:24px; }
    .slide .grid-math { margin-left:auto; display:inline-flex; align-items:center; gap:10px; width:auto; height:auto; opacity:1; }
  `,
  build({h,s,hbib,frame,stepper,uid,url}) {
    const ink="var(--ink)", muted="var(--muted)", teal="var(--teal)", amber="var(--amber)";
    const text=(x,y,value,size=28,fill=ink,anchor="middle")=>s("text",
      {x,y,fill,"font-size":size,"font-weight":650,"text-anchor":anchor},String(value));
    const x=i=>44+i*64, y=v=>241+(4-v)*81;
    const plot=s("g",{}), edges=s("g",{}), comparison=s("g",{});
    const cursor=s("rect",{x:-27,y:115,width:54,height:255,rx:27,class:"tempo-move",
      fill:amber,"fill-opacity":.09,stroke:amber,"stroke-width":4,"data-cr-chart-mark":""});
    const arrow=d=>s("path",{d,stroke:teal,"stroke-width":8,fill:"none",
      "marker-end":url("tip"),class:"tempo-enter","data-cr-chart-mark":""});
    const map=s("svg",{viewBox:"0 0 1664 469",class:"grid-picture","data-cr-chart":"",role:"img"},
      s("defs",{},s("marker",{id:uid("tip"),viewBox:"0 0 10 10",refX:9,refY:5,
        markerWidth:3,markerHeight:3,orient:"auto"},s("path",{d:"M0 0L10 5L0 10Z",fill:teal}))),
      text(0,37,"1a   /   Fixed bar",34,teal,"start"),text(0,86,"Speed in positions per frame",28,muted,"start"),
      text(1068,85,"Pale 1 repeats the start",27,muted,"end"),
      plot,cursor,edges,
      s("path",{d:"M1182 8V446",stroke:"var(--rule)","stroke-width":2}),
      text(1220,37,"1b   /   Variable rows",34,teal,"start"),comparison);
    for (const speed of [5,4,3]) {
      plot.append(text(42,y(speed)+10,speed,32));
      for (let i=1;i<=17;i++) {
        plot.append(s("circle",{cx:x(i),cy:y(speed),r:9,fill:i===17 ? "var(--rule)" : muted}));
      }
    }
    for (let i=1;i<=17;i++) plot.append(text(x(i),408,i===17 ? 1 : i,28,i===17 ? muted : ink));
    plot.append(text(620,456,"Position in the bar",27,muted));
    const feedback=h("div",{class:"grid-feedback","aria-live":"polite"});
    const replay=h("button",{type:"button",class:"primary"},"Move pointer");
    const wrap=h("button",{type:"button","aria-pressed":"false"},"Start at 13");
    const reset=h("button",{type:"button"},"Reset");
    let start=5,phase=0;
    const landing=()=>1+(start+4-1)%16;
    function draw() {
      const left=x(start),right=x(start+4);
      cursor.style.transform=`translateX(${phase ? right : left}px)`;
      edges.replaceChildren();
      if (phase) {
        for (const speed of phase===1 ? [4] : [5,4,3]) {
          edges.append(arrow(`M${left+20} 241 L${right-25} ${y(speed)+(speed-4)*8}`),
            s("circle",{cx:right,cy:y(speed),r:15,fill:teal}));
        }
        edges.append(text((left+right)/2,135,"+4",31,amber));
      }
      edges.append(s("circle",{cx:left,cy:241,r:19,fill:amber,stroke:"var(--paper)","stroke-width":4}));
      comparison.replaceChildren(text(1220,86,"One position per frame",28,muted,"start"));
      for (const [n,cy] of [[5,158],[7,241],[9,324]]) {
        for (let j=0;j<n;j++) comparison.append(s("circle",{cx:1230+j*395/(n-1),cy,r:8,
          fill:j===n-1 ? "var(--rule)" : muted}));
      }
      if (phase>=3) {
        const pivot=1230+395*5/6;
        comparison.append(arrow(`M${pivot-63} 241H${pivot-12}`),
          s("circle",{cx:pivot,cy:241,r:13,fill:amber}));
        for (const cy of [158,241,324]) comparison.append(arrow(`M${pivot} 241L1616 ${cy}`));
        comparison.append(text(1428,398,"Any modeled tempo",29,teal),text(1428,438,"only on beat entry",29,teal));
      } else comparison.append(text(1428,407,"When can it switch?",29,muted));
      const result=[
        `Start at ${start} with speed 4. Where will the pointer land in one frame?`,
        `The old speed moves the pointer four places to ${landing()}. Which speeds can it take now?`,
        `At position ${landing()}: slow to 3, stay at 4 or speed up to 5. All three moves are legal.`,
        `At ${landing()}, the old rule allows 3, 4 or 5. The new clock must hold its tempo between beats.`
      ][phase];
      feedback.replaceChildren(h("div",{class:"tempo-enter"},result));
      map.setAttribute("aria-label",`Old fixed bar of 16 positions. ${result} New rows have unequal lengths.`);
      replay.textContent=["Move pointer","Show speeds","Compare clocks","Replay"][phase];
      wrap.setAttribute("aria-pressed",String(start===13));
    }
    const math=window.CracktroDeck.explain({title:"Move first, then choose speed",steps:()=>[
      {text:`Starting at ${start} with speed 4, the old clock lands at ${landing()} for all three speed choices. Krebs, Böck & Widmer (2015), p. 73, Eqs. 4–6 and p. 74, Fig. 1a.`},
      {text:"Position p runs from 1 to M in a fixed bar. Add the previous speed v in positions per frame, wrapping by the remainder after division by M.",math:'next = 1 + ((p + v - 1) "mod" M)'},
      {text:"Here M is 16. The pale column repeats position 1, not a seventeenth state.",math:`next = 1 + ((${start} + 4 - 1) "mod" 16) = ${landing()}`},
      {text:"At an interior speed, c is the chance of changing speed. Staying gets the remaining probability. Each adjacent speed gets half of c, subject to the modeled range.",math:"P(4) = 1 - c, P(3) = P(5) = c/2"},
      {text:`The three possible states at position ${landing()} are not BPM values. The selected rows illustrate the rule, not a count of all tempos.`},
      {text:"Fig. 1b and Eqs. 7, 9 instead allocate one position per frame. T is BPM and d is seconds per frame. Only arrival at a predicted beat allows every modeled tempo. The right sketch shows example edges, not measurements.",math:"M(T) = round(240/(T * d))"}
    ]});
    math.classList.add("grid-math");
    math.append(h("span",{},"Show the math"));
    const el=frame("Trace   /   Two rules for one frame","The old clock could shift every frame",
      "Whiteley and colleagues introduced the bar pointer in 2006. The 2015 model changes its moves.",
      [map,feedback,h("div",{class:"grid-controls"},replay,wrap,reset,math)],
      [hbib("krebs2015","Krebs, Böck & Widmer (2015)")," · §§2.1, 2.3 · Eqs. 5–7, 9 · Fig. 1a–b adapted, selected rows · CC BY 4.0"]);
    const guide=stepper(3,{el,describe:["Advance four positions to 9.","Reveal speeds 3, 4 and 5 at position 9.","Compare frame-by-frame shifts with beat-only changes."],
      onStep(i){phase=i;start=5;draw();}});
    replay.onclick=()=>{phase=(phase+1)%4;draw();};
    wrap.onclick=()=>{start=start===5 ? 13 : 5; draw();};
    reset.onclick=()=>guide.reset();
    return {el,group:"trace",stepNav:true,...guide,
      notes:"What: The old bar pointer advances by its previous speed before choosing another speed.\nWhy: The new graph changes when and how far tempo can move, not the idea of a pointer.\nWhen: Predict the landing, reveal the neighboring speeds, try the wrap from 13 and ask whether legal tempos are equally likely."};
  }
});