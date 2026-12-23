window.CracktroDeck.slide({
  id:"finale",
  experience:{ soundtrack:{
    bed:{ instrument:"pad", notes:[45, 52], gain:.01, cutoff:640 },
    recall:{ instrument:"glass", motif:"recall", everyBars:6, gain:.008, cutoff:1700 },
  } },
  scope:true,
  css:`
    .finale-slide { box-sizing:border-box; padding:70px 100px; }
    .finale-slide .kicker { margin-bottom:22px; }
    .finale-slide h2 { max-width:none; font-size:62px; }
    .finale-stage { box-sizing:border-box; width:100%; height:700px; margin-top:18px; padding:18px 24px; background:#102740; border-radius:20px; }
    .finale-stage svg { width:100%; height:100%; }
    .finale-stage [data-beat] { visibility:hidden; }
    .finale-stage [data-beat].active { visibility:visible; animation:finale-appear 600ms ease-out both; }
    .finale-stage [data-beat].active .finale-growth { stroke-dasharray:500; animation:finale-trace 900ms ease-out both; }
    @keyframes finale-appear { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
    @keyframes finale-trace { from { stroke-dashoffset:500; } to { stroke-dashoffset:0; } }
    .still .finale-stage [data-beat], .cr-still .finale-stage [data-beat], .motion-off .finale-stage [data-beat] { animation:none; }
    .still .finale-stage .finale-growth, .cr-still .finale-stage .finale-growth, .motion-off .finale-stage .finale-growth { animation:none; }
    @media (prefers-reduced-motion:reduce) { .finale-stage [data-beat], .finale-stage .finale-growth { animation:none; } }
  `,
  build:({h,s,stepper,uid,url})=>{
    const blue="#61dafb", gold="#ffd166", white="#edf8ff", muted="#cbe0ea";
    const text=(x,y,label,size=27,fill=white,weight=600,anchor="start")=>
      s("text",{x,y,fill,"font-size":size,"font-weight":weight,"text-anchor":anchor},label);
    const matrix=(x,y,n)=>s("g",{},
      ...Array.from({length:n*n},(_,i)=>s("rect",{
        x:x+(i%n)*40,y:y+Math.floor(i/n)*40,width:34,height:34,rx:3,
        fill:i%n<4 && Math.floor(i/n)<4 ? gold : blue
      })));
    const stage=s("svg",{viewBox:"0 0 1600 660",role:"img"},
      s("defs",{},s("marker",{id:uid("path-arrow"),markerWidth:8,markerHeight:8,refX:7,refY:4,orient:"auto"},
        s("path",{d:"M0 0 L8 4 L0 8 Z",fill:blue})),
        s("marker",{id:uid("growth-arrow"),markerWidth:8,markerHeight:8,refX:7,refY:4,orient:"auto"},
          s("path",{d:"M0 0 L8 4 L0 8 Z",fill:gold}))),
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
      matrix(150,320,4),
      text(150,520,"16 scores",32,gold,800),
      s("g",{"data-beat":1},
        s("path",{d:"M325 400 C390 400 410 400 500 400",fill:"none",stroke:gold,"stroke-width":4,
          "marker-end":url("growth-arrow"),class:"finale-growth"}),
        text(520,300,"8 positions",28,white,700),
        matrix(520,320,8),
        text(880,410,"16 + 48 = 64 scores",34,white,800),
        text(880,452,"2× length → 4× pairs",28,white,700),
        text(880,490,"for dense, unmasked attention",23,muted,500),
        text(880,525,"Score count ≠ runtime or total model cost",21,muted,500)),
      s("g",{"data-beat":2},
        text(880,555,"YOUR DECISION",25,blue,800),
        text(880,592,"Does longer context earn its cost?",27,white,700),
        text(880,627,"Compare quality, latency and memory.",27,white,700)));
    const el=h("section",{class:"slide attention finale-slide"},
      h("p",{class:"kicker"},"Transfer"),
      h("h2",{},"Direct paths stay short; the pairwise grid grows"),
      h("div",{class:"finale-stage"},stage));
    const descriptions=[
      "Doubling from four to eight positions expands the dense unmasked score matrix from sixteen to sixty-four possible query-key pairs.",
      "Decide whether longer context earns its cost by comparing task quality, latency, and memory."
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
      notes:"What: One layer provides direct permitted paths, while dense unmasked attention has n squared possible position pairs.\nWhy: Doubling sequence length quadruples the possible scores, not necessarily runtime or total model cost.\nWhen: Reveal the larger grid, then compare task quality, latency and memory at different context lengths.",
    };
  },
});
