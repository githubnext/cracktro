window.CracktroDeck.slide({
  id:"attention",
  scope:true,
  css:`.att-dot { font-family:var(--mono); }`,
  build:({h,s,uid,url})=>{
    let step=0;
    const stage=s("svg",{viewBox:"0 0 1480 700","aria-label":"Three dot-product attention steps: score every key, scale the score, then weight the values."},
      s("defs",{},s("marker",{id:uid("arrow"),markerWidth:10,markerHeight:10,refX:8,refY:5,orient:"auto"},s("path",{d:"M0 0 L10 5 L0 10 Z",fill:"#61dafb"}))),
      s("g",{transform:"translate(80 180)"},
        s("rect",{width:260,height:300,rx:24,fill:"#102740",stroke:"#61dafb","stroke-width":3}),
        s("text",{x:130,y:-30,"text-anchor":"middle",fill:"#edf8ff","font-size":32,"font-weight":700},"Query"),
        s("text",{x:130,y:90,"text-anchor":"middle",fill:"#ffd166","font-size":92,"font-weight":800},"q"),
        s("text",{x:130,y:210,"text-anchor":"middle",fill:"#9bc1d4","font-size":28},"“which position?”")),
      s("g",{transform:"translate(610 180)"},
        s("rect",{width:260,height:300,rx:24,fill:"#102740",stroke:"#61dafb","stroke-width":3}),
        s("text",{x:130,y:-30,"text-anchor":"middle",fill:"#edf8ff","font-size":32,"font-weight":700},"Keys"),
        s("text",{x:130,y:90,"text-anchor":"middle",fill:"#61dafb","font-size":92,"font-weight":800},"K"),
        s("text",{x:130,y:210,"text-anchor":"middle",fill:"#9bc1d4","font-size":28},"compare each")),
      s("g",{transform:"translate(1140 180)"},
        s("rect",{width:260,height:300,rx:24,fill:"#102740",stroke:"#ff7a6b","stroke-width":3}),
        s("text",{x:130,y:-30,"text-anchor":"middle",fill:"#edf8ff","font-size":32,"font-weight":700},"Values"),
        s("text",{x:130,y:90,"text-anchor":"middle",fill:"#ff7a6b","font-size":92,"font-weight":800},"V"),
        s("text",{x:130,y:210,"text-anchor":"middle",fill:"#9bc1d4","font-size":28},"mix the content")),
      s("path",{d:"M360 330 L590 330",stroke:"#61dafb","stroke-width":8,markerEnd:url("arrow"),"data-att":1}),
      s("path",{d:"M890 330 L1120 330",stroke:"#61dafb","stroke-width":8,markerEnd:url("arrow"),"data-att":2}),
      s("text",{x:740,y:585,"text-anchor":"middle",fill:"#ffd166","font-size":34,"font-weight":700,"data-att":3},"softmax(qKᵀ / √dₖ) · V"));
    const paint=(next)=>{
      step=next;
      stage.querySelectorAll("[data-att]").forEach((node,i)=>node.classList.toggle("off",i>=step));
    };
    return {
      group:"mechanism",stepNav:true,
      enter:()=>paint(1),
      onNext(){if(step<4){paint(step+1);return true}return false},
      onPrev(){if(step>1){paint(step-1);return true}return false},
      steps:()=>[step-1,3],still:()=>paint(4),
      notes:"What: Scaled dot-product attention.\nWhy: A query chooses weighted values without recurrence.\nWhen: Reveal dot products, scaling, softmax, and the mix.",
      el:h("section",{class:"slide attention"},
        h("p",{class:"kicker"},"The central operation"),
        h("h2",{},"Attention is a query, a score, and a weighted sum"),
        h("div",{class:"att-stage"},stage),
      ),
    };
  },
});
