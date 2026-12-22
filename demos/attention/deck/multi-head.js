window.CracktroDeck.slide({
  id:"multi-head",
  scope:true,
  build:({h,s})=>{
    let step=0;
    const heads=[];
    const patterns=[
      [[.8,.1,.1],[.1,.8,.1],[.1,.1,.8]],
      [[.6,.3,.1],[.3,.5,.2],[.1,.2,.7]],
      [[.2,.7,.1],[.2,.2,.6],[.7,.2,.1]],
      [[.45,.45,.1],[.1,.45,.45],[.1,.1,.8]],
    ];
    for(let gi=0;gi<4;gi++){
      const g=s("g",{transform:`translate(${gi%2*620+180} ${Math.floor(gi/2)*300+100})`,"data-head":gi});
      g.append(s("text",{x:0,y:-28,fill:["#61dafb","#ffd166","#ff7a6b","#79e28c"][gi],"font-size":26,"font-weight":700},`head ${gi+1}`));
      patterns[gi].forEach((row,r)=>row.forEach((v,c)=>g.append(s("rect",{x:c*92,y:r*92,width:84,height:84,rx:10,fill:["#61dafb","#ffd166","#ff7a6b","#79e28c"][gi],"fill-opacity":String(.12+v*.75),stroke:"#8db1c2","stroke-width":2}))));
      heads.push(g);
    }
    const stage=s("svg",{viewBox:"0 0 1480 700","aria-label":"Four synthetic attention heads observe the same three positions with different pairing patterns."},...heads);
    const paint=next=>{step=next;stage.querySelectorAll("[data-head]").forEach((node,i)=>node.classList.toggle("off",i>=step));};
    return {
      group:"mechanism",stepNav:true,
      enter:()=>paint(1),
      onNext(){if(step<5){paint(step+1);return true}return false},
      onPrev(){if(step>1){paint(step-1);return true}return false},
      steps:()=>[step-1,4],still:()=>paint(5),
      notes:"What: Multiple heads run the same attention operation independently.\nWhy: One head may link syntax, another nearby content.\nWhen: Reveal four synthetic patterns, not claims from a trained model.",
      el:h("section",{class:"slide attention"},
        h("p",{class:"kicker"},"Parallel views"),
        h("h2",{},"Multi-head attention lets one position ask several questions"),
        h("div",{class:"att-layout right"},
          h("div",{class:"att-callout"},
            h("strong",{},"SYNTHETIC"),
            h("span",{},"These matrices illustrate diverse pairings; they are not extracted weights."),
            h("strong",{},"FAMILY"),
            h("span",{},"Head outputs are concatenated and projected by one learned linear layer."),
          ),
          h("div",{class:"att-stage"},stage)),
      ),
    };
  },
});
