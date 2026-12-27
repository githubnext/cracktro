window.CracktroDeck.slide({
  id:"wmt-results",
  graph:{ soundtrack:false },
  scope:true,
  css:`
    .wmt-slide { box-sizing:border-box; padding:68px 100px; }
    .wmt-slide .kicker { margin-bottom:18px; color:light-dark(#18314a,#61dafb);
      background:light-dark(#eaf5ff,#102740); width:max-content; border-radius:4px; padding:5px 8px; }
    .wmt-slide h2 { max-width:none; font-size:76px; }
    .wmt-stage { position:relative; height:740px; margin-top:12px; background:#102740; border-radius:22px; }
    .wmt-stage footer { position:absolute; left:42px; bottom:10px; color:#cbe0ea; font-size:22px; font-weight:500; }
    .wmt-stage svg { width:100%; height:100%; }
    .wmt-stage [data-beat]:not(.active) { visibility:hidden; }
    .wmt-stage .active .wmt-mark { animation: wmt-land 640ms ease-out both paused; }
    @keyframes wmt-land { from { transform:translateX(-22px); } to { transform:translateX(0); } }
    :is(.still,.cr-still,.motion-off) .wmt-stage .active .wmt-mark { animation:none; }
    @media (prefers-reduced-motion:reduce) { .wmt-stage .active .wmt-mark { animation:none; } }
  `,
  build:({h,hbib,s,stepper,preview})=>{
    const ink="#edf8ff", muted="#cbe0ea", cyan="#61dafb", gold="#ffd166", grid="#658da1";
    const text=(x,y,label,size=27,fill=ink,weight=600,anchor="start")=>
      s("text",{x,y,fill,"font-size":size,"font-weight":weight,"text-anchor":anchor},label);
    const line=(x1,y1,x2,y2,stroke=grid,attrs={})=>
      s("line",{x1,y1,x2,y2,stroke,"stroke-width":2,...attrs});
    const benchmark=1060, scale=210;
    const plot=(y,direction,base,prior,big,beat,alternate)=>{
      const x=score=>benchmark+(score-prior)*scale;
      const mark=(score,label,kind,shift=0,labelOffset=0,anchor="middle")=> {
        const px=x(score), isBig=kind==="big", isPrior=kind==="prior";
        const color=isBig?cyan:isPrior?gold:muted;
        const point=isPrior
          ? s("path",{d:`M${px} ${y-12} l12 12 -12 12 -12 -12 Z`,fill:color})
          : s("circle",{cx:px,cy:y,r:isBig?13:9,fill:kind==="alternate"?"#102740":color,
            stroke:color,"stroke-width":kind==="alternate"?3:0});
        return s("g",{class:"wmt-mark","data-cr-chart-mark":""},
          line(px,y,px,y+(shift>0?49:-35),color),
          point,text(px+labelOffset,y+shift,`${label} ${score.toFixed(isPrior?2:1)}`,25,color,isBig?800:650,anchor));
      };
      return s("g",{"data-beat":beat,"data-cr-chart":""},
        text(32,y-8,direction,30,ink,800),
        text(32,y+30,"WMT 2014 · newstest2014",22,muted),
        line(360,y,1630,y),
        line(x(prior),y,x(big),y,cyan,{"stroke-width":5}),
        mark(prior,"Prior","prior",-46),
        mark(base,"Base","base",76),
        mark(big,alternate?"Table 2: Big":"Big","big",76,alternate?10:0,alternate?"start":"middle"),
        ...(alternate?[
          mark(alternate,"§6: Big","alternate",76,-10,"end"),
          s("g",{class:"wmt-mark"},
            s("path",{d:`M${x(prior)-8} ${y+119} H${x(alternate)} m12 -8 -12 8 12 8`,
              stroke:muted,"stroke-width":4,fill:"none"}),
            s("path",{d:`M${x(prior)+8} ${y+119} H${x(big)} m-12 -8 12 8 -12 8`,
              stroke:cyan,"stroke-width":4,fill:"none"}),
            text(x(alternate)-15,y+128,"BEHIND",24,muted,800,"end"),
            text(x(big)+15,y+128,"AHEAD",24,cyan,800)),
        ]:[]));
    };
    const stage=s("svg",{viewBox:"0 0 1700 740",role:"img"},
      s("rect",{x:benchmark,y:103,width:578,height:537,fill:cyan,"fill-opacity":.08}),
      line(benchmark,103,benchmark,640,gold,{"stroke-width":4,"stroke-dasharray":"6 10"}),
      text(32,61,"BLEU ↑  ·  HIGHER IS BETTER WITHIN EACH TEST",25,muted,750),
      text(benchmark,61,"CONVS2S ENSEMBLE",26,gold,800,"middle"),
      text(1655,61,"SAME SCALE OF BLEU POINTS",21,muted,650,"end"),
      plot(220,"English → German",27.3,26.36,28.4,0),
      line(32,329,1668,329),
      plot(467,"English → French",38.1,41.29,41.8,1,41),
      text(32,687,"BLEU measures overlap with reference translations; it does not judge meaning or fluency directly.",25,muted));
    const el=h("section",{class:"slide attention wmt-slide"},
      h("p",{class:"kicker"},"Reported translation results"),
      preview(h("h2",{},"Even Transformer base beats the German ensemble"), "title", [.05, .05, .90, .28]),
      h("div",{class:"wmt-stage"},preview(stage, "visual", [.04, .36, .92, .59], [0, .04, 1, .40]),
        h("footer",{},hbib("transformer-paper","Vaswani et al. (2017)"),", WMT 2014 newstest2014 · Table 2 and §6")));
    const german="For English to German, the prior ConvS2S ensemble scored 26.36 BLEU, Transformer base 27.3, and Transformer big 28.4.";
    const french="For English to French, base scored 38.1, the prior ensemble 41.29, and big 41.8 in Table 2. Section 6 gives 41.0, below the prior ensemble.";
    return {
      group:"evidence",stepNav:true,el,
      ...stepper(1,{
        el,describe:[french],
        onStep(i){
          stage.querySelectorAll("[data-beat]").forEach(node=>{
            node.classList.toggle("active",Number(node.getAttribute("data-beat"))<=i);
          });
          stage.setAttribute("aria-label",i ? `${german} ${french}` : german);
        },
      }),
      notes:"What: Table 2 places Transformer big to the right of the earlier ConvS2S ensemble in both directions.\nWhy: German gives a clearer win; the paper's conflicting French result changes who leads. BLEU scores reference overlap, not translation quality in full.\nWhen: Read the German gap first, then reveal why the French lead depends on which part of the paper you read.",
    };
  },
});
