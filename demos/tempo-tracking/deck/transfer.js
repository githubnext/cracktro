window.CracktroDeck.slide({
  id:"transfer",scope:true,
  css:`
    .fork-controls { display:flex; align-items:center; gap:16px; }
    .fork-controls label { display:flex; align-items:center; gap:16px; font-size:30px; }
    .fork-controls input { width:310px; min-height:56px; cursor:pointer; }
    .fork-controls output { min-width:2.2ch; font-weight:800; }
    .slide .fork-math { display:inline-flex; align-items:center; width:auto; height:auto; gap:10px; margin-left:auto; opacity:1; }
    .fork { width:100%; height:424px; display:block; fill:var(--ink); }
    .fork .number { font:800 68px ui-monospace,monospace; }
    .fork .exit { font-weight:730; font-size:42px; }
    .fork .trace { stroke:var(--teal); stroke-width:15; stroke-linecap:round; fill:none; stroke-dasharray:1; --cr-tween:stroke-dashoffset .6s ease-out; }
    .fork .landing { transform-box:fill-box; transform-origin:center; --cr-tween:transform .5s ease-out, opacity .4s; }
    .fork .tick { stroke:var(--rule); stroke-width:4; }
    .fork .lit { stroke:var(--amber); }
    .fork .boundary { fill:var(--amber); font-weight:750; }
    .fork-answer { min-height:134px; display:grid; align-content:center; }
    .fork-answer strong { font-size:44px; color:var(--teal); }
    .fork-answer p { font-size:30px; }
    :is(.still,.motion-off,.cr-still) .fork :is(.trace,.landing) { --cr-tween:none; }
    @media (prefers-reduced-motion:reduce) { .fork :is(.trace,.landing) { --cr-tween:none; } }
  `,
  build:({ h,s,hbib,frame,stepper }) => {
    const frameMs = 10;
    const speeds = [100,120];
    const length = bpm => Math.round(60000/(bpm*frameMs));
    const size = length(speeds[0]);
    let position = 50;
    const text = (x,y,t,cls="",anchor="start") => s("text",{x,y,class:cls,"text-anchor":anchor},t);
    const tick = Array.from({length:size},(_,i) =>
      s("path",{ d:`M0 -129v-${i%5===4 ? 27 : 14}`,class:"tick",transform:`rotate(${(i+1)*360/size})` }));
    const source = text(0,20,"50","number","middle");
    const hand = s("circle",{cx:0,cy:-114,r:10,fill:"var(--amber)",class:"tempo-move"});
    const dial = s("g",{transform:"translate(226 218)"},...tick,
      s("circle",{r:112,fill:"none",stroke:"var(--amber)","stroke-width":5}),hand,
      source,text(0,64,"100 BPM","","middle"));
    const routes = [
      ["M383 218H675C810 218 840 100 998 100H1072",100,"Stay · 100 BPM"],
      ["M383 218H675C810 218 840 336 998 336H1072",336,"Switch · 120 BPM"],
      ["M383 218H1072",218,"Stay · 100 BPM"],
    ].map(([d,y,name]) => {
      const trace = s("path",{d,pathLength:1,class:"trace"});
      const n = text(1138,y+21,"1","number","middle");
      const weight = text(1240,y+45,"");
      const exit = text(1240,y-10,name,"exit");
      const landing = s("g",{class:"landing"},
        s("circle",{cx:1138,cy:y,r:66,fill:"var(--paper)",stroke:"var(--teal)","stroke-width":9}),
        n,exit,weight);
      return {trace,landing,n,weight,exit,name};
    });
    const question = text(1070,242,"?","number","middle");
    const boundary = text(675,100,"","boundary","middle");
    const barline = s("path",{d:"M675 128V196M675 240V308",stroke:"var(--amber)","stroke-width":12});
    const art = s("svg",{class:"fork",viewBox:"0 0 1664 424",role:"img"},
      s("path",{d:"M98 9l17 17 -17 17 -17 -17Z",fill:"var(--amber)"}),
      text(132,37,"Click observed"),
      dial,text(226,408,"Source position","","middle"),
      s("path",{ d:"M384 218H675",fill:"none",stroke:"var(--rule)","stroke-width":6,"stroke-dasharray":"10 12" }),
      ...routes.map(r => r.trace),
      barline,boundary,text(675,362,"Next frame","","middle"),
      question,...routes.map(r => r.landing));
    const answer = h("div",{class:"fork-answer","aria-live":"polite"});
    const input = h("input",{type:"range",min:1,max:size,step:1,value:50,"aria-label":"Source position"});
    const readout = h("span",{class:"tempo-mono"},"50");
    const button = (title,action) => {
      const b = h("button",{type:"button"},title);
      b.addEventListener("click",action);
      return b;
    };
    const reveal = button("Reveal exits",() => show(position,true));
    input.addEventListener("input",() => show(Number(input.value),true));
    input.addEventListener("keydown",event => {
      if (/^(Arrow|Home|End|Page)/.test(event.key)) event.stopPropagation();
    });
    const math = window.CracktroDeck.explain({
      title:"Can this clock switch?",
      steps:() => {
        const entry = position === size;
        return [
          { text:`From ${position} at 100 BPM: ${entry ? "both tempos can start at 1" : `only position ${position+1} at 100 BPM`}. Synthetic one-beat clock after Krebs, Böck & Widmer (2015), p. 74, Fig. 1b, Eqs. 7–10.` },
          { text:"One minute has 60,000 milliseconds. Divide by beats per minute and milliseconds per frame, then round to the nearest whole frame. Unlike a four-beat bar, this cycle lasts one beat.",math:"frames = 60000 / (BPM * ms)" },
          ...speeds.map(bpm => ({text:`At ${bpm} BPM:`,math:`60000 / (${bpm} * ${frameMs}) = ${length(bpm)}`})),
          { text:"Eq. 9: test the source row’s length, not the destination’s. The click informs the observation score, not this test.",math:entry ? `${position} = ${size}` : `${position} < ${size}` },
          ...(entry ? [
            { text:"Each candidate starts at position 1. Eq. 10 uses the new-to-old speed ratio r. With penalty λ zero both relative weights are one.",math:"w = exp(-lambda * abs(r - 1))" },
            ...speeds.map(bpm => ({text:`${bpm} BPM, normalized over these two candidates only:`,math:`exp(-0 * abs(${bpm}/100 - 1)) / (1 + 1) = 0.5`})),
            { text:"Equal local weights don’t determine the winning path. That requires observations and the rest of the path scores." },
          ] : [{ text:"No beat entry yet. Advance one frame without changing tempo, even at zero penalty.",math:`${position} + 1 = ${position+1}` }]),
          { text:"Reported result, not a clock prediction (Table 1, p. 77): Ballroom AMLt fell from 0.924 to 0.922 under the combined redesign." },
        ];
      },
    });
    math.classList.add("fork-math");
    math.append(h("span",{},"Show the math"));
    const controls = h("div",{class:"fork-controls"},
      h("label",{},"Position",readout,input),reveal,button("Go to 60",() => show(size,false)),button("Reset",() => show(50,false)),math);
    function show(p,visible,final=false) {
      position = p;
      input.value = String(p);
      readout.textContent = source.textContent = String(p);
      const entry = p === size;
      hand.style.transform = `rotate(${p*360/size}deg)`;
      tick.forEach((t,i) => t.classList.toggle("lit",i<p));
      question.style.visibility = visible ? "hidden" : "visible";
      barline.style.visibility = visible && entry ? "visible" : "hidden";
      boundary.textContent = !visible ? "" : entry ? "Beat boundary" : `${size-p} ${p===size-1 ? "frame" : "frames"} left in beat`;
      routes.forEach(({trace,landing,n,weight,exit,name},i) => {
        const active = visible && (entry ? i<2 : i===2);
        trace.style.strokeDashoffset = active ? "0" : "1";
        landing.style.opacity = active ? "1" : "0";
        landing.style.transform = active ? "scale(1)" : "scale(.65)";
        landing.setAttribute("aria-hidden",String(!active));
        exit.textContent = active ? name : "";
        n.textContent = active ? String(i<2 ? 1 : p+1) : "";
        weight.textContent = !active ? "" : entry ? "½ transition probability" : "Only legal move";
      });
      const [title,detail] = final
        ? ["The click helps score the paths. It can’t add one.","Ballroom flexible continuity fell from 0.924 to 0.922. The grid and gate changed together."]
        : !visible
          ? [`After position ${p}, where can the clock go?`,"Name every legal tempo and position before revealing the next frame."]
          : entry
            ? ["Two equal exits. The path is still undecided.","Both restart at 1. Now fix this claim: “The beat gate always improves tracking.”"]
            : [`Only ${p+1} at 100 BPM. The click can’t open an exit.`,`${size} frames make a beat here. Position ${length(120)} ends the 120 BPM row, not this one.`];
      answer.replaceChildren(h("div",{class:"tempo-enter"},h("strong",{},title),
        h("p",{},...(final ? [h("b",{},"Reported · Table 1: ")] : []),detail)));
      art.setAttribute("aria-label",`Click observed at position ${p}, 100 BPM. ${visible ? entry ? "Beat boundary. Stay or switch to 120 BPM at position 1, equally weighted." : `Only ${p+1} at 100 BPM.` : "Predict the next state."}`);
    }
    const el = frame("Finale  /  Predict the next frame","The beat opens the fork, not the click",
      "SYNTHETIC clock: 10 ms per frame. Only 100 or 120 BPM. No penalty for switching.",
      h("div",{},controls,art,answer),
      h("span",{},hbib("krebs2015","Krebs et al. (2015)")," · Synthetic clock: Fig. 1b, Eqs. 7–10 · Reported scores: Table 1"));
    const cases = [[50,false],[50,true],[60,false],[60,true],[60,true,true]];
    return { el,group:"finale",graph:{soundtrack:false},stepNav:true,
      notes:"What: Predict the legal successors of a synthetic 100 BPM clock at positions 50 and 60.\nWhy: Permission depends on the source row. Equal transition probabilities don’t settle the best path, and one decline defeats a universal claim.\nWhen: Hold for both predictions. Leave the fork visible while the audience repairs the claim.",
      ...stepper(4,{el,onStep:i => show(...cases[i]),describe:[
        "Only position 51 at 100 BPM is legal.",
        "Move to position 60. Predict again.",
        "Both speeds restart at position 1 with equal weights.",
        "A legal choice predicts neither the winner nor a universal gain.",
      ]}),
    };
  },
});