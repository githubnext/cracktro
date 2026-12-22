window.CracktroDeck.slide({
  id:"wmt-results",
  scope:true,
  css:`.att-bar { transform-origin:left center; }`,
  build:({h,s})=>{
    const results=[
      {label:"En→De",base:27.3,big:28.4,prev:26.3},
      {label:"En→Fr",base:38.1,big:41.0,prev:40.4},
    ];
    let step=0;
    const rows=results.map((row,i)=>{
      const y=190+i*300;
      return s("g",{transform:`translate(200 ${y})`,"data-result":i},
        s("text",{x:-30,y:-35,fill:"#9bc1d4","font-size":30,"font-weight":700},row.label),
        s("rect",{x:0,y:40,width:row.prev*28,height:58,rx:12,fill:"#3b5d70"}),
        s("rect",{class:"att-bar",x:0,y:120,width:row.big*28,height:58,rx:12,fill:"#61dafb"}),
        s("text",{x:row.prev*28+20,y:82,fill:"#edf8ff","font-size":28},`${row.prev}`),
        s("text",{x:row.big*28+20,y:162,fill:"#ffd166","font-size":28, "font-weight":800},`Transformer big ${row.big}`));
    });
    const stage=s("svg",{viewBox:"0 0 1480 700","aria-label":"Reported WMT 2014 BLEU scores: 28.4 for English to German and 41.0 for English to French."},
      s("text",{x:200,y:80,fill:"#edf8ff","font-size":32,"font-weight":800},"newstest2014 · BLEU, higher is better"),...rows,
      s("text",{x:1300,y:220,"text-anchor":"end",fill:"#9bc1d4","font-size":24},"previous published"),
      s("text",{x:1300,y:470,"text-anchor":"end",fill:"#9bc1d4","font-size":24},"previous published"));
    const paint=next=>{step=next;stage.querySelectorAll("[data-result]").forEach((node,i)=>node.classList.toggle("off",i>=step));};
    return {
      group:"evidence",stepNav:true,
      enter:()=>paint(1),
      onNext(){if(step<3){paint(step+1);return true}return false},
      onPrev(){if(step>1){paint(step-1);return true}return false},
      steps:()=>[step-1,2],still:()=>paint(3),
      notes:"What: Authors' reported WMT 2014 BLEU results.\nWhy: Show the measured outcome beside a named baseline.\nWhen: Reveal En→De, then En→Fr. The synthetic attention matrices are on separate slides.",
      el:h("section",{class:"slide attention"},
        h("p",{class:"kicker"},"Reported evidence"),
        h("h2",{},"The new state arrived with fewer sequential constraints"),
        h("div",{class:"att-layout"},
          h("div",{class:"att-stage"},stage),
          h("div",{class:"att-callout"},
            h("strong",{},"28.4"),
            h("span",{},"English → German, Transformer big."),
            h("strong",{},"41.0"),
            h("span",{},"English → French, single model."),
            h("strong",{},"12 hours"),
            h("span",{},"Base models trained for 100,000 steps on eight P100 GPUs."),
          )),
      ),
    };
  },
});
