window.CracktroDeck.slide({
  id:"tradeoffs",
  graph:{ soundtrack:false },
  scope:true,
  css:`
    .trade-slide { box-sizing:border-box; padding:68px 100px; }
    .trade-slide .kicker { margin-bottom:18px; color:light-dark(#18314a,#61dafb);
      background:light-dark(#eaf5ff,#102740); width:max-content; border-radius:4px; padding:5px 8px; }
    .trade-slide h2 { max-width:none; font-size:74px; }
    .trade-stage { position:relative; height:730px; margin-top:15px; background:#102740; border-radius:22px; }
    .trade-stage footer { position:absolute; left:18px; bottom:16px; color:#cbe0ea; font-size:24px; }
    .trade-stage svg { width:100%; height:100%; }
    .trade-stage [data-beat]:not(.active) { visibility:hidden; }
    .trade-stage .active .trade-curve { stroke-dasharray:1; animation: trade-trace 900ms ease-out both paused; }
    .trade-stage .active .trade-reveal { animation: trade-align 600ms ease-out both paused; }
    @keyframes trade-trace { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    @keyframes trade-align { from { transform:translateY(25px); } to { transform:translateY(0); } }
    :is(.still,.cr-still,.motion-off) .trade-stage .active :is(.trade-curve,.trade-reveal) { animation:none; }
    @media (prefers-reduced-motion:reduce) { .trade-stage .active :is(.trade-curve,.trade-reveal) { animation:none; } }
  `,
  build:({h,hbib,s,stepper,preview})=>{
    const ink="#edf8ff", muted="#cbe0ea", blue="#61dafb", gold="#ffd166", grid="#658da1";
    const text=(x,y,label,size=27,fill=ink,weight=600,anchor="start")=>
      s("text",{x,y,fill,"font-size":size,"font-weight":weight,"text-anchor":anchor},label);
    const line=(x1,y1,x2,y2,stroke=grid,attrs={})=>
      s("line",{x1,y1,x2,y2,stroke,"stroke-width":2,...attrs});
    const beat=(n,...children)=>s("g",{"data-beat":n},...children);
    const x=n=>120+530*n, y=work=>584-167*work;
    const end=1.6;
    const curve=(d,stroke)=>s("path",{d,stroke,fill:"none","stroke-width":7,
      "stroke-linecap":"round",pathLength:1,class:"trade-curve","data-cr-chart-mark":""});
    const crossing="At fixed representation width d, the work terms cross at sequence length n = d. Below that, the self-attention term is smaller; above it, the recurrent term is smaller.";
    const ratio="Doubling sequence length doubles the recurrent term and quadruples the self-attention term.";
    const depth="Self-attention requires constant sequential depth and path length, versus order n for a recurrent layer.";
    const stage=s("svg",{viewBox:"0 0 1720 730",role:"img","data-cr-chart":""},
      text(48,57,"SYMBOLIC WORK PER LAYER ↑   ·   d = FEATURES PER POSITION (FIXED)",25,muted,800),
      s("rect",{x:x(0),y:87,width:x(1)-x(0),height:y(0)-87,fill:blue,"fill-opacity":.08}),
      text(x(0)+26,123,"n < d: SHORTER THAN MODEL WIDTH",25,blue,800),
      text(x(0)+26,159,"The regime highlighted in the paper",24,muted),
      line(x(0),87,x(0),y(0)),
      line(x(0),y(0),x(end)+54,y(0)),
      line(x(1),87,x(1),y(0),muted,{"stroke-dasharray":"7 9"}),
      text(x(1),621,"n = d",26,ink,800,"middle"),
      text(x(end)+54,621,"Sequence length n →",23,muted,600,"end"),
      beat(0,
        curve(`M${x(0)} ${y(0)} L${x(end)} ${y(end)}`,gold),
        curve(`M${x(0)} ${y(0)} Q${x(end/2)} ${y(0)} ${x(end)} ${y(end*end)}`,blue),
        text(x(end)+19,y(end*end)-3,"Self-attention",28,blue,800),
        text(x(end)+19,y(end*end)+32,"n² · d",25,blue),
        text(x(end)+19,y(end)-3,"Recurrence",28,gold,800),
        text(x(end)+19,y(end)+32,"n · d²",25,gold)),
      beat(1,s("g",{class:"trade-reveal","data-cr-chart-mark":""},
        s("circle",{cx:x(1),cy:y(1),r:13,stroke:ink,"stroke-width":4,fill:"#102740"}),
        line(x(1),y(1)+15,x(1),y(1)+51,ink),
        text(x(1)+16,y(1)+61,"Equal work terms",24,ink,750),
        text(1270,124,"DOUBLE THE SEQUENCE",24,muted,750),
        text(1270,179,"2× recurrence",36,gold,800),
        text(1270,232,"4× self-attention",36,blue,800))),
      beat(2,s("g",{class:"trade-reveal"},
        line(1270,310,1670,310),
        text(1270,367,"BUT STILL FEWER HOPS",24,muted,750),
        text(1270,416,"O(1) attention",31,blue,800),
        text(1270,461,"O(n) recurrence",31,gold,800),
        text(1270,509,"Sequential operations",23,muted),
        text(1270,541,"and maximum path length",23,muted))));
    const el=h("section",{class:"slide attention trade-slide"},
      h("p",{class:"kicker"},"The cost of direct paths"),
      preview(h("h2",{},"Long sequences cost attention more work"), "title", [.05, .05, .90, .28]),
      h("div",{class:"trade-stage"},preview(stage, "visual", [.04, .36, .92, .59], [.02, .03, .70, .84]),
        h("footer",{},hbib("transformer-paper","Vaswani et al. (2017)"),
          ", Table 1 and §4 · Scaling terms only; the crossover is not a measured runtime threshold.")));
    return {
      group:"evidence",stepNav:true,el,
      ...stepper(2,{
        el,describe:[ratio,depth],
        onStep(i){
          stage.querySelectorAll("[data-beat]").forEach(node=>{
            node.classList.toggle("active",Number(node.getAttribute("data-beat"))<=i);
          });
          stage.setAttribute("aria-label",[crossing,...[ratio,depth].slice(0,i)].join(" "));
        },
      }),
      notes:"What: At fixed width, the self-attention work term is smaller until sequence length passes model width.\nWhy: When a sequence doubles, there are twice as many positions and twice as many partners per position. Parallel depth is a separate advantage.\nWhen: Follow the shaded regime to the crossover, show the doubling contrast, then return to the opening shortcut.",
    };
  },
});
