window.CracktroDeck.slide({
  id:"tradeoffs",
  experience:{ soundtrack:false },
  scope:true,
  css:`
    .trade-slide { box-sizing:border-box; padding:70px 100px; }
    .trade-slide .kicker { margin-bottom:22px; }
    .trade-slide h2 { max-width:none; font-size:62px; }
    .trade-stage { box-sizing:border-box; width:100%; height:700px; margin-top:18px; padding:16px 24px; background:#102740; border-radius:20px; }
    .trade-stage svg { width:100%; height:100%; }
    .trade-stage [data-beat] { visibility:hidden; }
    .trade-stage [data-beat].active { visibility:visible; }
    .trade-stage [data-beat].active .trade-link { stroke-dasharray:1000; animation:trade-trace 900ms ease-out both; }
    .trade-stage [data-beat].active .trade-compare { animation:trade-align 700ms ease-out both; }
    @keyframes trade-trace { from { stroke-dashoffset:1000; } to { stroke-dashoffset:0; } }
    @keyframes trade-align { from { transform:translateY(18px); } to { transform:translateY(0); } }
    .still .trade-stage :is(.trade-link,.trade-compare), .motion-off .trade-stage :is(.trade-link,.trade-compare),
    .cr-still .trade-stage :is(.trade-link,.trade-compare) { animation:none !important; }
    @media (prefers-reduced-motion:reduce) { .trade-stage :is(.trade-link,.trade-compare) { animation:none !important; } }
  `,
  build:({h,s,stepper})=>{
    const text=(x,y,label,size=27,fill="#edf8ff",weight=600,anchor="start")=>
      s("text",{x,y,fill,"font-size":size,"font-weight":weight,"text-anchor":anchor},label);
    const blue="#61dafb", gold="#ffd166", muted="#cbe0ea";
    const beat=(n,...children)=>s("g",{"data-beat":n},...children);
    const xs=[130,240,350,460,570,680];
    const dot=(x,y,color)=>s("circle",{cx:x,cy:y,r:14,fill:color});
    const line=(x1,y1,x2,y2,color,delay=0)=>s("line",{x1,y1,x2,y2,stroke:color,
      "stroke-width":5,"stroke-linecap":"round",class:"trade-link","data-cr-chart-mark":"",style:`animation-delay:${delay}ms`});
    const stage=s("svg",{viewBox:"0 0 1600 700",role:"img"},
      text(130,46,"RECURRENT",30,gold,800),
      text(930,46,"SELF-ATTENTION",30,blue,800),
      s("g",{"data-beat":0,"data-cr-chart":""},
        ...xs.slice(0,-1).map((x,i)=>line(x+18,172,xs[i+1]-18,172,gold,i*300)),
        ...xs.map(x=>dot(x,172,gold)),
        text(130,228,"State passes position to position",26,muted),
        ...xs.map(x=>line(1200,110,x+800,172,blue)),
        ...xs.map(x=>dot(x+800,172,blue)),
        dot(1200,110,blue),
        text(930,228,"One position reads all positions",26,muted)),
      beat(1,
        s("g",{class:"trade-compare"},
          text(0,320,"Sequential operations",27,muted,700),
          text(520,320,"O(n)",36,gold,800),
          text(1120,320,"O(1)",36,blue,800),
          text(0,390,"Maximum path length",27,muted,700),
          text(520,390,"O(n)",36,gold,800),
          text(1120,390,"O(1)",36,blue,800),
          text(0,435,"Fewer sequential steps and hops between distant positions",25,muted,500))),
      beat(2,
        s("g",{class:"trade-compare"},
          s("line",{x1:0,y1:476,x2:1550,y2:476,stroke:"#658da1","stroke-width":2}),
          text(0,535,"Work per layer¹",27,muted,700),
          text(520,535,"O(n · d²)",36,gold,800),
          text(1120,535,"O(n² · d)",36,blue,800),
          text(0,590,"At fixed d, doubling n doubles the recurrent term and quadruples the pairwise term.",25,muted,500))),
      text(0,660,"¹ Table 1 comparison   ·   n = sequence length   ·   d = representation dimension",22,muted,500),
      text(0,692,"Vaswani et al. (2017), Table 1",21,muted,500));
    const el=h("section",{class:"slide attention trade-slide"},
      h("p",{class:"kicker"},"Tradeoffs"),
      h("h2",{},"Direct paths trade sequential steps for pairwise work"),
      h("div",{class:"trade-stage"},stage));
    const descriptions=[
      "Recurrent layers require order n sequential operations and maximum path length; self-attention requires order one for both.",
      "Table 1 gives per-layer work of order n times d squared for recurrence and n squared times d for self-attention. At fixed d, doubling sequence length doubles the former term and quadruples the latter."
    ];
    return {
      group:"evidence",stepNav:true,el,
      ...stepper(2,{
        el,describe:descriptions,
        onStep(i){
          stage.querySelectorAll("[data-beat]").forEach(node=>{
            node.classList.toggle("active",Number(node.getAttribute("data-beat"))<=i);
          });
          stage.setAttribute("aria-label",[
            "A recurrent state passes along a chain of positions; one self-attention position reads all positions directly.",
            ...descriptions.slice(0,i)
          ].join(" "));
        }
      }),
      notes:"What: Table 1 contrasts recurrent and self-attention layers in work, sequential operations, and maximum path length.\nWhy: Direct paths permit parallelism but the pairwise attention term grows quadratically with sequence length.\nWhen: Trace both paths, compare sequential depth and distance, then reveal per-layer work.",
    };
  },
});
