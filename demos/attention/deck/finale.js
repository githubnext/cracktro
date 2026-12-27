window.CracktroDeck.slide({
  id:"finale",
  graph:{ soundtrack:{
    bed:{ instrument:"pad", notes:[45, 52], gain:.01, cutoff:640 },
    recall:{ instrument:"glass", motif:"recall", everyBars:3, gain:.008, cutoff:1700 },
  } },
  scope:true,
  css:`
    .finale-slide { box-sizing:border-box; padding:70px 100px; }
    .finale-slide .kicker { margin-bottom:22px; }
    .finale-slide h2 { max-width:none; font-size:62px; }
    .finale-stage { box-sizing:border-box; width:100%; height:700px; margin-top:18px; padding:18px 24px; background:#102740; border-radius:20px; }
    .finale-stage svg { width:100%; height:100%; }
    .finale-stage [data-beat] { visibility:hidden; }
    .finale-stage [data-beat].active { visibility:visible; }
    .finale-stage [data-beat="2"].active { animation: finale-appear 600ms ease-out both paused; }
    .finale-stage [data-beat].active [data-cr-chart-mark] { animation: finale-add 450ms ease-out both paused; }
    .finale-stage [data-beat].active .finale-extra-rows { animation-delay:220ms; }
    @keyframes finale-appear { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
    @keyframes finale-add { from { opacity:0; } to { opacity:1; } }
    :is(.still, .cr-still, .motion-off) .finale-stage :is([data-beat].active, [data-beat].active [data-cr-chart-mark]) { animation:none; }
    @media (prefers-reduced-motion:reduce) {
      .finale-stage :is([data-beat].active, [data-beat].active [data-cr-chart-mark]) { animation:none; }
    }
  `,
  build:({h,s,stepper,uid,url,preview})=>{
    const blue="#61dafb", gold="#ffd166", white="#edf8ff", muted="#cbe0ea";
    const text=(x,y,label,size=27,fill=white,weight=600,anchor="start")=>
      s("text",{x,y,fill,"font-size":size,"font-weight":weight,"text-anchor":anchor},label);
    const cells=(x,y,columns,rows,fill,attrs={})=>s("g",attrs,
      ...Array.from({length:columns*rows},(_,i)=>s("rect",{
        x:x+(i%columns)*40,y:y+Math.floor(i/columns)*40,width:34,height:34,rx:3,fill
      })));
    const stage=s("svg",{viewBox:"0 0 1600 660",role:"img"},
      s("defs",{},s("marker",{id:uid("path-arrow"),markerWidth:8,markerHeight:8,refX:7,refY:4,orient:"auto"},
        s("path",{d:"M0 0 L8 4 L0 8 Z",fill:blue}))),
      text(20,38,"DIRECT PATH",25,blue,800),
      text(20,78,"One layer can connect distant positions",31,white,700),
      text(20,112,"when the attention mask permits it.",24,muted,500),
      s("path",{d:"M780 105 Q1080 -5 1367 100",fill:"none",stroke:blue,"stroke-width":5,"marker-end":url("path-arrow")}),
      ...[780,930,1080,1230,1380].map((x,i)=>s("circle",{cx:x,cy:110,r:i===0||i===4?14:8,fill:i===0||i===4?blue:muted})),
      text(780,155,"source position",22,muted,500,"middle"),
      text(1380,155,"query position",22,muted,500,"middle"),
      s("line",{x1:20,y1:175,x2:1570,y2:175,stroke:"#658da1","stroke-width":2}),
      text(20,225,"PAIRWISE SCORES",25,gold,800),
      text(20,258,"One square = one possible query–key score  ·  n positions → n² scores (dense, unmasked)",23,muted,500),
      text(150,300,"4 positions",28,white,700),
      cells(150,320,4,4,gold),
      text(150,520,"16 scores",32,gold,800),
      s("g",{"data-beat":1,"data-cr-chart":""},
        text(520,300,"8 positions",28,white,700),
        cells(520,320,4,4,gold),
        cells(680,320,4,4,blue,{"data-cr-chart-mark":""}),
        cells(520,480,8,4,blue,{"data-cr-chart-mark":"",class:"finale-extra-rows"}),
        s("rect",{x:515,y:315,width:163,height:163,rx:7,fill:"none",stroke:white,"stroke-width":3}),
        s("path",{d:"M493 377 H515 M837 513 H866",fill:"none",stroke:white,"stroke-width":2}),
        text(484,385,"16 original",25,white,800,"end"),
        text(880,365,"64 possible scores",38,white,800),
        text(880,406,"2× length → 4× pairs",28,white,700),
        text(880,456,"This counts pairs, not runtime or total compute.",24,muted,500),
        text(880,521,"48 added",25,white,800)),
      s("g",{"data-beat":2},
        text(880,581,"CONTEXT BUDGET",25,blue,800),
        text(880,615,"Use the shortest context that meets",28,white,700),
        text(880,647,"your quality target within latency and memory limits.",25,white,700)));
    const el=h("section",{class:"slide attention finale-slide"},
      h("p",{class:"kicker"},"Transfer"),
      preview(h("h2",{},"Direct paths stay short; the pairwise grid grows"), "title", [.05, .05, .90, .25]),
      h("div",{class:"finale-stage"},preview(stage, "visual", [.04, .32, .92, .64])));
    const descriptions=[
      "The one-hop path stays fixed as the dense unmasked score grid adds forty-eight cells around the outlined original sixteen, for sixty-four possible pairs.",
      "Use the shortest context that meets your quality target within latency and memory limits."
    ];
    return {
      group:"finale",stepNav:true,el,
      ...stepper(2,{
        el,describe:descriptions,
        onStep(i){
          stage.querySelectorAll("[data-beat]").forEach(node=>{
            node.classList.toggle("active",Number(node.getAttribute("data-beat"))<=i);
          });
          stage.setAttribute("aria-label",[
            "One self-attention layer can connect distant positions directly when the attention mask permits it. Dense unmasked self-attention has n squared possible query-key scores for n positions. Four positions have sixteen possible scores.",
            ...descriptions.slice(0,i),
            "These counts illustrate score-matrix size, not measured runtime or total model cost."
          ].join(" "));
        }
      }),
      notes:"What: One layer provides direct permitted paths, while dense unmasked attention has n squared possible query-key scores.\nWhy: Masking can rule out pairs; other variants need not use the full grid. Path length is not total compute, and score count is not measured runtime.\nWhen: Reveal the extra cells without changing the path, then choose the shortest context that meets quality, latency and memory targets.",
    };
  },
});
