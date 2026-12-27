window.CracktroDeck.slide({
  id:"tuning", scope:true,
  css:`
    .tuning-key,.tuning-base { display:flex; gap:18px; align-items:center; }
    .tuning-key { height:58px; font-size:26px; }
    .tuning-key .cr-acronym { padding:0; border:0; min-height:auto; font:inherit; font-weight:750; }
    .tuning-key span.tuning-line { width:65px; border-top:6px solid var(--teal); }
    .tuning-key span.tuning-dash { margin-left:42px; border-top:6px dashed var(--amber); }
    .tuning-plots { display:flex; gap:36px; height:485px; }
    .tuning-plots svg { width:calc(50% - 18px); height:100%; }
    .tuning-base { height:92px; justify-content:space-between; }
    .tuning-base .tuning-math { display:inline-flex; width:auto; height:auto; gap:12px; opacity:1; align-items:center; }
    .tuning-base p { font-weight:690; }
    .tuning-sweep { --cr-tween:clip-path .85s linear; }
    .tuning-cursor { --cr-tween:transform .85s linear; }
    .tuning-height { --cr-tween:transform .85s var(--rise); }
    .tuning-note { --cr-tween:opacity .35s ease-out .85s; }
    :is(.cr-still,.still,.motion-off) :is(.tuning-sweep,.tuning-cursor,.tuning-height,.tuning-note) { --cr-tween:none; }
    @media (prefers-reduced-motion:reduce) {
      :is(.tuning-sweep,.tuning-cursor,.tuning-height,.tuning-note) { --cr-tween:none; }
    }
  `,
  build({h,s,hbib,stepper,frame,acronym,uid,url}) {
    const teal="var(--teal)", amber="var(--amber)", ink="var(--ink)", muted="var(--muted)", rule="var(--rule)";
    const text=(x,y,str,size=26,fill=ink,anchor="start")=>
      s("text",{x,y,fill,"text-anchor":anchor,"font-size":size,"font-weight":620},str);
    // Drawing coordinates relative to the printed axes; not a series of measured scores.
    const sweep = (count) => {
      const left=74,right=784,top=104,bottom=390;
      const x=n=>left+(right-left)*(count?(n-20)/62:n/500);
      const y=v=>bottom-(bottom-top)*(count?(v-54)/12:(v-45)/20);
      const panel=s("svg",{viewBox:"0 0 814 486","data-cr-chart":"",role:"img"},
        text(10,33,count?"2   /   Add tempo choices":"1   /   Penalize tempo changes",33),
        text(10,74,count?"Keep each tracker’s best penalty fixed":"Use each tracker’s maximum tempo count",26,muted),
        ...(count?[54,58,62,66]:[45,50,55,60,65]).flatMap(v=>[
          text(58,y(v)+8,String(v),23,muted,"end"),
          s("path",{d:`M${left} ${y(v)} H${right}`,stroke:rule,"stroke-width":2})]),
        ...(count?[20,30,40,50,60,70,80]:[0,100,200,300,400,500]).map(n=>text(x(n),424,String(n),24,muted,"middle")),
        text(425,471,count?"Number of tempo choices":"Penalty λ",27,ink,"middle"));
      const traces=count?[
        "M0 134 L26 90 52 77 79 69 105 53 157 55 168 54 184 42 210 43 237 42 263 43 273 42 289 35 300 37 326 35",
        "M0 236 L26 199 52 171 66 157 92 150 110.42 151",
      ]:[
        "M0 129 L3 84 6 59 10 44 15 34 22 22 32 19 42 10 51 10 61 11 80 7.5 112 10 125 15 151 15 176 19 202 16 214 19 240 19 266 21 305 25 317 26",
        "M0 185 L3 143 10 109 15 99 61 72 70 72 85 79 101 81 125 80 154 89 198 100 240 104 259 106 300 118 320 121",
      ];
      const dx=(right-left)/(count?326:320),dy=(bottom-top)/(count?257:236);
      const lines=s("g",{transform:`translate(${left} ${top}) scale(${dx} ${dy})`});
      const curtain=s("g",{class:"tuning-sweep","data-cr-chart-mark":""},lines);
      const question=text(478,260,count?"How many choices are enough?":"Still climbing at λ = 500?",33,ink,"middle");
      panel.append(curtain,question);
      const notes=s("g",{class:"tuning-note","data-cr-chart-mark":""});
      const markers=[teal,amber].map((color,i)=>{
        const id=`ridge-${count}-${i}`;
        const ridge=`${traces[i]} V${count?257:236} H0 Z`;
        panel.append(s("defs",{},s("linearGradient",{id:uid(id),x1:"0%",y1:"0%",x2:"0%",y2:"100%"},
          s("stop",{offset:"0%","stop-color":color,"stop-opacity":.39}),
          s("stop",{offset:"100%","stop-color":color,"stop-opacity":.04}))));
        lines.append(s("path",{d:ridge,fill:"var(--paper)"}),s("path",{d:ridge,fill:url(id)}),
          s("path",{d:traces[i],fill:"none",stroke:color,"stroke-dasharray":i?"13 9":"none",
            "stroke-width":7,"stroke-linejoin":"round","vector-effect":"non-scaling-stroke"}));
        const target=count?[75,40][i]:[125,95][i];
        const tx=x(target),ty=top+dy*(count?[35,151][i]:[7.5,72][i]);
        const ax=count?[475,342][i]:[278,233][i], ay=count?[217,365][i]:[171,296][i];
        const label=`${i?"GMM":"RNN"} ${count?"≈":"λ ="} ${target}`;
        notes.append(s("path",{d:`M${tx} ${ty} V${ay-13} H${count&&!i?ax+193:ax-10}`,fill:"none",stroke:color,"stroke-width":4}),
          text(ax,ay,label,35,color));
        if(count&&i) notes.append(s("path",{d:`M${x(41)} ${ty-13} v26`,stroke:color,"stroke-width":4}),
          text(342,310,"GMM ends at 41",25,ink));
        // Match vertical motion to the drawn polyline while the cursor travels horizontally.
        const from=count?26:15;
        const start=count?[90,199][i]:[34,99][i];
        const end=count?[35,151][i]:[7.5,72][i];
        const stops=Array.from(traces[i].matchAll(/([\d.]+) ([\d.]+)/g))
          .filter(([,a])=>a>from&&a*dx<tx-left)
          .map(([,a,b])=>`${(start-b)/(start-end)} ${100*(a-from)*dx/(tx-left-from*dx)}%`);
        const height=s("g",{class:"tuning-height",style:`--rise:linear(0,${stops.join(",")},1 100%)`},
          s("circle",{r:22,fill:color,"fill-opacity":.21}),
          s("circle",{r:11,stroke:color,"stroke-width":5,fill:"var(--paper)"}),
          s("circle",{r:4,fill:color}));
        const marker=s("g",{class:"tuning-cursor","data-cr-chart-mark":""},height);
        curtain.append(marker);
        return {marker,height,tx,ty,start:top+dy*start,initial:left+dx*from};
      });
      panel.append(notes);
      return {panel,show(done){
        curtain.style.clipPath=`inset(0 ${done?0:814-markers[0].initial-24}px 0 0)`;
        question.style.visibility=done?"hidden":"visible";
        notes.style.opacity=done?"1":"0";
        notes.setAttribute("aria-hidden",String(!done));
        notes.style.visibility=done?"visible":"hidden";
        markers.forEach(({marker,height,tx,ty,start,initial})=>{
          marker.style.transform=`translateX(${done?tx:initial}px)`;
          height.style.transform=`translateY(${done?ty:start}px)`;
        });
        panel.setAttribute("aria-label",count
          ? `Figure 4, approximate tuning curves, each penalty fixed. ${done?"The authors estimate leveling near 75 tempos for RNN and 40 for GMM. GMM ends at 41.":"Predict the effect of more tempos."}`
          : `Figure 3, approximate tuning curves, maximal tempo counts. ${done?"Best penalties: RNN 125 and GMM 95. Higher penalties do not keep improving timing.":"Predict the effect of increasing the penalty."}`);
      }};
    };
    const plots=[sweep(false),sweep(true)];
    const note=h("p",{"aria-live":"polite"});
    let stage=0;
    const math=window.CracktroDeck.explain({title:"Reading the two tuning sweeps",steps:()=>[
      {text:[
        "The dots mark the initial climbs in two different sweeps. Will a sharper penalty keep improving timing?",
        "The highest reported timing scores occur at λ = 125 for RNN and 95 for GMM, not at the largest tested penalty.",
        "With those penalties fixed, the authors estimate leveling near 75 RNN tempo choices and 40 GMM choices. The GMM sweep ends at 41, so it cannot show a long plateau.",
      ][stage]+" Krebs, Böck & Widmer (2015), pp. 75–76, §§3.1–3.3 and 4.1, Figs. 3–4."},
      {text:"Vertical position is Cemgil, higher for closer beat timing. The authors describe a Gaussian window around annotated beats, with standard deviation 40 milliseconds. They average credit for the nearest detected beats. This is not an exact-hit count."},
      {text:"For example, a synthetic 40 ms timing error is one standard deviation. Its relative Gaussian credit is about 0.61. This illustrates one beat, not a score from the curves.",math:"exp(-0.5 * (40 / 40)^2) = 0.607"},
      {text:"Figure 3 changes λ, the unitless penalty for tempo changes. For 55–215 BPM, keep the number of tempos at the maximum each frame length permits: 82 for the 10 ms neural tracker and 41 for the 20 ms mixture tracker."},
      ...(stage>0?[{text:"Read the horizontal coordinate of each highest point using the maxima reported in §4.1. Figure 4 holds λ at 125 and 95 respectively and varies the number of tempos. The dashed curve ends at 41; it does not continue to 82."}]:[]),
      {text:"The curves are approximate redrawings, not digitized measurements. The printed axes have different ranges. The paper reports these sweeps on 1,139 tuning excerpts without uncertainty bars or raw series. No held-out optimum follows."},
    ]});
    math.classList.add("tuning-math"); math.append(h("span",{},"Show the math"));
    const key=h("div",{class:"tuning-key"},
      h("span",{class:"tuning-line"}),acronym({term:"RNN",expansion:"Recurrent neural network",text:"This tracker estimates beats from audio frames."}),
      "Recurrent neural network · beats",
      h("span",{class:"tuning-line tuning-dash"}),acronym({term:"GMM",expansion:"Gaussian mixture model",text:"This tracker estimates both beats and bar starts."}),
      "Gaussian mixture model · bars");
    const heading="Both scores peak before the strongest penalty";
    const el=frame("Score  /  Experiment 1",heading,
      "Higher Cemgil means closer beat timing. 1,139 tuning excerpts, not held-out tests.",
      h("div",{},key,h("div",{class:"tuning-plots"},...plots.map(p=>p.panel)),h("div",{class:"tuning-base"},note,math)),
      [hbib("krebs2015","Krebs, Böck & Widmer (2015)")," · §4.1, Figs. 3–4 · Approximate redraws, different vertical scales · No error bars reported"]);
    return {el,group:"score",stepNav:true,...stepper(2,{el,
      describe:["Reveal the best reported penalties at maximum tempo counts.","Fix those penalties and inspect the authors’ estimates of leveling."],
      onStep(i){
        stage=i;
        el.querySelector("h2").textContent=i?heading:"Where does beat timing peak?";
        plots.forEach((plot,j)=>plot.show(i>j));
        note.textContent=[
          "Predict: will the strongest penalty give the best timing?",
          "Both peak early. What if we add more tempo choices instead?",
          "The authors estimate leveling near 75 and 40. What do extra choices cost?",
        ][i];
      }}),
      notes:"What: On 1,139 tuning excerpts the neural and mixture trackers peak at penalties 125 and 95. The authors estimate leveling near 75 and 40 choices with those penalties fixed.\nWhy: Cemgil rewards close beat timing. These are not held-out scores. The mixture sweep ends at 41, too soon to show a long plateau.\nWhen: Ask for a prediction, reveal each sweep, then ask whether checking more tempos has to cost more."};
  },
});