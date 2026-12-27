window.CracktroDeck.slide({
  id:"step", scope:true,
  css:`
    .fork-controls { display:flex; gap:22px; align-items:center; }
    .fork-controls label { display:flex; align-items:center; gap:12px; font-size:29px; }
    .fork-controls input { width:210px; }
    .fork-controls select { color:inherit; background:var(--paper); padding:8px; }
    .fork-controls output { width:46px; }
    .slide .fork-math { margin-left:auto; display:inline-flex; align-items:center; gap:10px; width:auto; height:auto; opacity:1; }
    .fork-map { display:block; width:100%; height:482px; }
    .fork-answer { font-size:36px; font-weight:650; margin-bottom:23px; }
  `,
  build({h,s,hbib,frame,stepper,uid,url}) {
    const ink="var(--ink)", teal="var(--teal)", amber="var(--amber)", muted="var(--muted)";
    const text=(x,y,value,size=30,fill=ink) => s("text",{x,y,fill,"text-anchor":"middle",
      "font-size":size,"font-weight":650},String(value));
    const tempos=[120,100], length=Math.round(60/(tempos[0]*.020));
    const advance=(position,beat) => {
      const entry=position===length;
      return {position:entry ? 1 : position+1, beat:entry ? beat%4+1 : beat,
        speeds:entry ? tempos : [tempos[0]]};
    };
    const source=h("input",{type:"range",min:1,max:length,value:24});
    const readout=h("output",{},"24");
    const beat=h("select",{},...[1,2,3,4].map(n=>h("option",{value:n},String(n))));
    const click=h("button",{type:"button","aria-pressed":"true"},"Click on");
    const next=h("button",{type:"button",class:"primary"},"Step one frame");
    const reset=h("button",{type:"button"},"Reset");
    const answer=h("div",{class:"fork-answer","aria-live":"polite"});
    const layer=s("g",{});
    const pulse=s("circle",{class:"tempo-move","data-cr-chart-mark":"",r:76,
      fill:"none",stroke:amber,"stroke-width":7});
    const map=s("svg",{class:"fork-map",viewBox:"0 0 1664 482",role:"img","data-cr-chart":""},
      s("defs",{},s("marker",{id:uid("tip"),viewBox:"0 0 10 10",refX:9,refY:5,
        markerWidth:3,markerHeight:3,orient:"auto"},s("path",{d:"M0 0L10 5L0 10Z",fill:teal}))),
      layer,pulse);
    let depth=0, observed=true;
    function draw() {
      const position=source.valueAsNumber, b=Number(beat.value);
      const start={position,beat:b,speeds:[120]}, first=advance(position,b);
      const trace=[start,first,advance(first.position,first.beat)].slice(0,depth+1);
      readout.textContent=position;
      click.setAttribute("aria-pressed",String(observed));
      click.textContent=observed ? "Click on" : "Click off";
      next.textContent=trace.at(-1).speeds.length>1 ? "Replay" : "Step one frame";
      layer.replaceChildren();
      const x=i=>255+546*i;
      layer.append(s("path",{d:"M60 228H1604",stroke:"var(--rule)","stroke-width":3,"stroke-dasharray":"9 12"}),
        text(x(0),42,`BEAT ${b}   /   SOURCE`,27,muted),
        text(x(1),42,`+20 ms${depth ? `   /   BEAT ${first.beat}` : ""}`,27,muted),
        text(x(2),42,depth===2 ? `+40 ms   /   BEAT ${trace[2].beat}` : depth && position===length ? "Two legal exits" : "120 or 100 BPM?",27,muted));
      if (observed) layer.append(s("path",{d:"M255 341l22 22-22 22-22-22Z",fill:"none",stroke:amber,"stroke-width":6}));
      layer.append(text(255,429,observed ? "Observed click" : "No click",30,amber));
      trace.forEach(({position,speeds},i)=>{
        const fork=speeds.length>1;
        for (const speed of speeds) {
          const y=fork ? (speed===120 ? 145 : 358) : 228;
          if (i) layer.append(s("path",{d:`M${x(i-1)+82} 228 C${x(i)-300} 228 ${x(i)-260} ${y} ${x(i)-88} ${y}`,
            class:"tempo-enter","data-cr-chart-mark":"",fill:"none",stroke:teal,"stroke-width":13,"marker-end":url("tip")}));
          layer.append(s("circle",{cx:x(i),cy:y,r:59,fill:i ? teal : ink}),
            text(x(i),y+19,position,55,"var(--paper)"),
            text(x(i),y+103,`${fork ? (speed===120 ? "Stay · " : "Switch · ") : ""}${speed} BPM`,31));
        }
      });
      const end=trace.at(-1), fork=end.speeds.length>1;
      pulse.style.transform=`translate(${x(depth-Number(fork))}px,228px)`;
      if (!depth) layer.append(text(x(1),253,"?",84,muted));
      const result=!depth ? `From ${position}, which positions and tempos can come next?` :
        fork ? `Beat ${end.beat}${end.beat===1 ? " (downbeat)" : " (not the downbeat)"}: both tempos can enter position 1.` :
        `Only position ${end.position} at 120 BPM. A click can change the score, not the exits.`;
      answer.replaceChildren(h("div",{class:"tempo-enter"},result));
      map.setAttribute("aria-label",`${observed ? "Click" : "No click"} at ${position}. `+
        trace.map(t=>`Beat ${t.beat}, position ${t.position}, ${t.speeds.join(" or ")} BPM`).join(" → "));
    }
    const math=window.CracktroDeck.explain({title:"Which tempos can follow?",steps:()=>{
      const p=source.valueAsNumber,b=Number(beat.value), from=depth===2 ? p+1 : p;
      const dest=advance(from,b);
      return [
        {text:`From beat ${b}, position ${from}, the next frame is beat ${dest.beat}, position ${dest.position} at ${dest.speeds.join(" or ")} BPM. Krebs, Böck & Widmer (2015), p. 74, Fig. 1b and Eqs. 7, 9.`},
        {text:"For four beats per bar, T is beats per minute, d is seconds per frame and M counts positions per bar.",math:"M(T) = round(240/(T * d))"},
        {text:"Our synthetic clocks divide evenly into four beats. Number each beat from 1.",math:"M(120)/4 = 240/(120 * 0.020 * 4) = 25"},
        {text:"The other clock has more positions per beat.",math:"M(100)/4 = 120/4 = 30"},
        {text:"Eq. 9 tests the destination. On beat entry, the transition weight is f(new,old) for every modeled tempo. Between beats the weights for staying and switching are:",math:"stay = 1, switch = 0"},
        {text:dest.position===1 ? "The next position starts another beat. Both 120 and 100 are allowed, not necessarily equally likely." : "The next position is still inside this beat, so keep 120 BPM.",
          math:dest.position===1 ? "25 + 1 -> 1" : `${from} + 1 = ${dest.position}`},
        {text:`The click at ${p} is ${observed ? "on" : "off"}. It belongs to the observation model (p. 73, §2.1.3), not the entry test. No winning path is inferred.`}
      ];
    }});
    math.classList.add("fork-math");
    math.append(h("span",{},"Show the math"));
    const el=frame("Trace   /   Synthetic · 20 ms per frame","One more frame before the fork",
      "The diamond marks a sound. The numbered circles are positions the tracker can occupy.",
      [map,answer,h("div",{class:"fork-controls"},h("label",{},"Beat",beat),
        h("label",{},"Source position",source,readout),click,next,reset,math)],
      [hbib("krebs2015","Krebs, Böck & Widmer (2015)")," · Fig. 1b, Eqs. 7 & 9, p. 74 · Two-tempo adaptation · CC BY 4.0"]);
    const guide=stepper(2,{el,describe:["Move to 25 at 120 BPM, with or without a click.","Enter beat 2 at position 1 at either 120 or 100 BPM."],
      onStep(i){source.value=24; beat.value=1; depth=i; draw();}});
    source.oninput=()=>{depth=1;draw();};
    beat.onchange=draw;
    for (const field of [source,beat]) field.onkeydown=e=>{
      if (/^(Arrow|Home|End|Page)/.test(e.key)) e.stopPropagation();
    };
    click.onclick=()=>{observed=!observed;draw();};
    next.onclick=()=>{
      if (depth && source.valueAsNumber+depth>length) depth=0;
      else if (depth===2) source.value=source.valueAsNumber+1;
      else depth++;
      draw();
    };
    const restart=(dir)=>{observed=true;guide.reset(dir);};
    reset.onclick=()=>restart();
    return {el,group:"trace",stepNav:true,...guide,reset:restart,enter:restart,
      still(){observed=true;guide.still();},
      notes:"What: A synthetic two-tempo clock advances one frame at a time.\nWhy: A sound can affect a path score but only a predicted beat entry opens the fork.\nWhen: Toggle the click, step twice, then try beat 4 to compare the downbeat."};
  }
});