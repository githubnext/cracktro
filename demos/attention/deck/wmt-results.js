window.CracktroDeck.slide({
  id:"wmt-results",
  experience:{ soundtrack:false },
  scope:true,
  css:`
    .wmt-slide { box-sizing:border-box; padding:70px 100px; }
    .wmt-slide .kicker { margin-bottom:22px; }
    .wmt-slide h2 { max-width:none; font-size:62px; }
    .wmt-stage { box-sizing:border-box; width:100%; height:650px; margin-top:18px; padding:16px 24px; background:#102740; border-radius:20px; }
    .wmt-stage svg { width:100%; height:100%; }
    .wmt-stage [data-beat] { visibility:hidden; }
    .wmt-stage [data-beat].active { visibility:visible; }
    .wmt-stage [data-beat].active [data-cr-chart-mark] { animation:wmt-grow 700ms ease-out both; transform-box:fill-box; transform-origin:left center; }
    @keyframes wmt-grow { from { transform:scaleX(0); } to { transform:scaleX(1); } }
    .still .wmt-stage [data-cr-chart-mark], .motion-off .wmt-stage [data-cr-chart-mark] { animation:none !important; }
    @media (prefers-reduced-motion:reduce) { .wmt-stage [data-cr-chart-mark] { animation:none !important; } }
  `,
  build:({h,s,stepper})=>{
    const text=(x,y,label,size=27,fill="#edf8ff",weight=600,anchor="start")=>
      s("text",{x,y,fill,"font-size":size,"font-weight":weight,"text-anchor":anchor},label);
    const scale=16;
    const plot=(y,direction,base,big,beat)=>s("g",{"data-beat":beat,"data-cr-chart":""},
      text(0,y,direction,32,"#edf8ff",750),
      text(0,y+66,"Base",27,"#9bc1d4"),
      text(0,y+129,"Big",27,"#61dafb",750),
      s("line",{x1:210,y1:y+155,x2:1010,y2:y+155,stroke:"#9bc1d4","stroke-width":2}),
      ...[0,10,20,30,40,50].map(n=>s("g",{},
        s("line",{x1:210+n*scale,y1:y+150,x2:210+n*scale,y2:y+162,stroke:"#9bc1d4","stroke-width":2}),
        text(210+n*scale,y+188,String(n),22,"#9bc1d4",500,"middle"))),
      s("rect",{x:210,y:y+38,width:base*scale,height:36,rx:5,fill:"#658da1","data-cr-chart-mark":""}),
      s("rect",{x:210,y:y+101,width:big*scale,height:36,rx:5,fill:"#61dafb","data-cr-chart-mark":""}),
      text(225+base*scale,y+66,base.toFixed(1),28,"#edf8ff",750),
      text(225+big*scale,y+129,big.toFixed(1),28,"#edf8ff",750),
      text(1130,y+100,`+${(big-base).toFixed(1)}`,52,"#ffd166",800),
      text(1130,y+140,"BLEU vs base",24,"#9bc1d4"));
    const stage=s("svg",{viewBox:"0 0 1450 650",role:"img",
      "aria-label":"WMT 2014 newstest2014, BLEU, higher is better. Table 2 reports Transformer base and big scores of 27.3 and 28.4 for English to German, and 38.1 and 41.8 for English to French. The abstract also says 41.8, but section 6 says 41.0 for the French big model."},
      text(0,40,"WMT 2014 · newstest2014 · BLEU: translation overlap score ↑",27,"#9bc1d4",650),
      plot(100,"English → German",27.3,28.4,0),
      plot(340,"English → French",38.1,41.8,1),
      text(0,610,"Vaswani et al. (2017), arXiv v7: Table 2 and abstract say 41.8 · §6 says 41.0",22,"#9bc1d4",500));
    const el=h("section",{class:"slide attention wmt-slide"},
      h("p",{class:"kicker"},"Reported translation results"),
      h("h2",{},"Transformer big outscored base on both tests"),
      h("div",{class:"wmt-stage"},stage));
    return {
      group:"evidence",stepNav:true,el,
      ...stepper(1,{
        el,
        describe:["On English to French, Table 2 reports 38.1 BLEU for base and 41.8 for big, 3.7 points higher."],
        onStep(i){
          stage.querySelectorAll("[data-beat]").forEach(node=>{
            node.classList.toggle("active",Number(node.getAttribute("data-beat"))<=i);
          });
        }
      }),
      notes:"What: Table 2 reports higher BLEU for Transformer big than base on both translation tests.\nWhy: Compare model sizes within each language direction; the paper reports conflicting French big values.\nWhen: Reveal German first, then French, before discussing architectural tradeoffs.",
    };
  },
});
