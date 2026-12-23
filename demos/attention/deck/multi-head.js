window.CracktroDeck.slide({
  id:"multi-head",
  experience:{ soundtrack:{
    headA:{ instrument:"glass", motif:"headA", everyBars:4, probability:.8, pan:-.45, gain:.008, cutoff:2200 },
    headB:{ instrument:"glass", motif:"headB", everyBars:4, probability:.8, transpose:-12, pan:.45, gain:.008, cutoff:2000 },
    merge:{ instrument:"glass", notes:[64, 69, 71], gain:.007, cutoff:2200, cue:{ step:2 } },
  } },
  scope:true,
  css:`
    .multi-head-slide { padding:70px 120px; }
    .multi-head-slide .kicker { margin-bottom:18px; }
    .multi-head-slide.active .kicker { animation:none; }
    .multi-head-slide h2 { max-width:1650px; }
    .multi-head-slide .head-stage { width:100%; height:650px; margin-top:20px; }
    .multi-head-slide .head-stage svg { width:100%; height:100%; background:#091c31; }
    .multi-head-slide .head-weight { transform-box:fill-box; transform-origin:left; animation:head-weight-in 700ms ease-out both; }
    @keyframes head-weight-in { from { transform:scaleX(0); } to { transform:scaleX(1); } }
    .multi-head-slide [data-beat] { visibility:hidden; }
    .multi-head-slide [data-beat].active { visibility:visible; animation:head-arrive 650ms ease-out both; }
    @keyframes head-arrive { from { opacity:0; transform:translateX(-45px); } to { opacity:1; transform:translateX(0); } }
    .still .multi-head-slide :is([data-beat],.head-weight), .motion-off .multi-head-slide :is([data-beat],.head-weight) { animation:none; }
    @media (prefers-reduced-motion:reduce) { .multi-head-slide :is([data-beat],.head-weight) { animation:none; } }
  `,
  build:({h,s,stepper,uid,url})=>{
    const blue="#61dafb", gold="#ffd166", white="#edf8ff", muted="#cbe0ea";
    const text=(x,y,label,size=24,fill=white,weight=600,anchor="start")=>
      s("text",{x,y,fill,"font-size":size,"font-weight":weight,"text-anchor":anchor},label);
    const beat=(n,...children)=>s("g",{"data-beat":n},...children);
    const arrow=(x1,y1,x2,y2)=>s("line",{x1,y1,x2,y2,stroke:muted,"stroke-width":4,"marker-end":url("arrow")});
    const rows=[
      {name:"HEAD 1",color:blue,weights:[70,20,10],y:125},
      {name:"HEAD 2",color:gold,weights:[10,20,70],y:370}
    ];
    const headRows=rows.map(({name,color,weights,y})=>s("g",{"data-cr-chart":""},
      s("rect",{x:260,y,width:625,height:188,rx:16,fill:"#102740",stroke:color,"stroke-width":3}),
      text(280,y+35,name,25,color,800),
      ...weights.map((weight,i)=>s("g",{},
        s("path",{class:"head-weight","data-cr-chart-mark":"",
          d:`M 510 ${y+68+i*45} C 675 ${y+68+i*45}, 745 ${y+94}, 885 ${y+94}`,
          fill:"none",stroke:color,"stroke-opacity":".72","stroke-width":weight*.35}),
        text(285,y+76+i*45,`position ${i+1}`,21,white,700),
        text(425,y+76+i*45,`× ${weight}%`,21,color,800))),
      s("rect",{x:905,y:y+58,width:150,height:72,rx:10,fill:"#102740",stroke:color,"stroke-width":4}),
      text(980,y+103,name==="HEAD 1"?"head₁":"head₂",28,color,800,"middle")));
    const stage=s("svg",{viewBox:"0 0 1680 650",role:"img",
      "aria-label":"Synthetic example for one query and three positions. Head one assigns weights 70, 20 and 10 percent; head two assigns 10, 20 and 70 percent. Each head mixes its own projected values into an output vector. The two vectors are concatenated, then a learned output projection produces one vector."},
      s("defs",{},s("marker",{id:uid("arrow"),markerWidth:8,markerHeight:8,refX:7,refY:4,orient:"auto"},
        s("path",{d:"M0 0 L8 4 L0 8 Z",fill:muted}))),
      text(20,40,"SYNTHETIC EXAMPLE · one query · three positions · two heads",23,muted,700),
      text(280,95,"Projected values × attention weights",21,muted,700),
      text(20,155,"SAME",26,white,800),text(20,188,"POSITIONS",26,white,800),
      text(20,236,"Each head has",20,muted),text(20,265,"its own Q, K, V",20,muted),
      text(20,294,"projections.",20,muted),
      arrow(135,325,245,219),arrow(135,325,245,464),
      ...headRows,
      text(980,95,"weighted value",20,muted,600,"middle"),
      text(980,119,"output vectors",20,muted,600,"middle"),
      beat(1,
        arrow(1060,219,1115,286),arrow(1060,464,1115,362),
        text(1215,213,"CONCATENATE",23,white,800,"middle"),
        s("rect",{x:1125,y:240,width:180,height:75,rx:8,fill:"#102740",stroke:blue,"stroke-width":4}),
        text(1215,287,"head₁",26,blue,800,"middle"),
        s("rect",{x:1125,y:315,width:180,height:75,rx:8,fill:"#102740",stroke:gold,"stroke-width":4}),
        text(1215,362,"head₂",26,gold,800,"middle"),
        text(1215,426,"one longer vector",21,muted,600,"middle")),
      beat(2,
        arrow(1315,315,1370,315),
        s("rect",{x:1380,y:253,width:250,height:125,rx:16,fill:"#102740",stroke:white,"stroke-width":3}),
        text(1505,295,"learned",22,muted,700,"middle"),
        text(1505,333,"projection Wᴼ",27,white,800,"middle"),
        text(1505,365,"→ output vector",22,white,700,"middle")),
      text(20,620,"Ribbon width = attention weight, not value magnitude. Values and weights are illustrative.",21,muted));
    const el=h("section",{class:"slide attention multi-head-slide"},
      h("p",{class:"kicker"},"Parallel views"),
      h("h2",{},"Independent heads mix values before one projection"),
      h("div",{class:"head-stage"},stage));
    return {
      group:"mechanism",stepNav:true,el,
      ...stepper(2,{
        el,
        describe:[
          "Concatenate the two head output vectors into one longer vector.",
          "A learned output projection transforms the concatenation into the final output vector."
        ],
        onStep(i){stage.querySelectorAll("[data-beat]").forEach(node=>node.classList.toggle("active",Number(node.getAttribute("data-beat"))<=i));}
      }),
      notes:"What: Two illustrative heads attend to the same positions using separate learned projections.\nWhy: Each head mixes its projected values; concatenation preserves their outputs before a learned output projection combines them.\nWhen: Reveal the concatenation, then the projection. The paper uses eight heads; these weights are synthetic.",
    };
  },
});
