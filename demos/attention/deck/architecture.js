window.CracktroDeck.slide({
  id:"architecture",
  scope:true,
  build:({h,s})=>{
    let step=0;
    const stages=[];
    const node=(x,y,w,label,color="#61dafb")=>s("g",{transform:`translate(${x} ${y})`,"data-arch":stages.length},
      s("rect",{width:w,height:110,rx:18,fill:"#102740",stroke:color,"stroke-width":4}),
      s("text",{x:w/2,y:68,"text-anchor":"middle",fill:"#edf8ff","font-size":30,"font-weight":700},label));
    stages.push(node(520,40,440,"Output embeddings + positions","#ffd166"));
    stages.push(node(520,220,440,"Encoder × 6","#61dafb"));
    stages.push(node(520,400,440,"Cross-attention + decoder × 6","#ff7a6b"));
    stages.push(node(520,580,440,"Linear + softmax","#79e28c"));
    const stage=s("svg",{viewBox:"0 0 1480 750","aria-label":"The Transformer stack: inputs enter six encoder layers, cross-attention feeds six decoder layers, and the output is classified."},
      s("rect",{x:80,y:250,width:300,height:300,rx:24,fill:"#091c31",stroke:"#9bc1d4","stroke-width":3}),
      s("text",{x:230,y:350,"text-anchor":"middle",fill:"#9bc1d4","font-size":28},"Input"),
      s("text",{x:230,y:410,"text-anchor":"middle",fill:"#edf8ff","font-size":40,"font-weight":800},"Words"),
      s("path",{d:"M380 400 L500 400",stroke:"#61dafb","stroke-width":8}),
      s("text",{x:1100,y:120,"text-anchor":"middle",fill:"#9bc1d4","font-size":28},"Encoder"),
      s("text",{x:1100,y:440,"text-anchor":"middle",fill:"#9bc1d4","font-size":28},"Decoder"),
      s("text",{x:1100,y:250,"text-anchor":"middle",fill:"#61dafb","font-size":38,"font-weight":800},"self-attention"),
      s("text",{x:1100,y:500,"text-anchor":"middle",fill:"#ff7a6b","font-size":38,"font-weight":800},"masked self-attention"),
      s("text",{x:1100,y:650,"text-anchor":"middle",fill:"#ffd166","font-size":38,"font-weight":800},"encoder–decoder attention"),
      ...stages,
      s("path",{d:"M740 150 L740 210",stroke:"#ffd166","stroke-width":8}),
      s("path",{d:"M740 330 L740 390",stroke:"#61dafb","stroke-width":8}),
      s("path",{d:"M740 510 L740 570",stroke:"#ff7a6b","stroke-width":8}));
    const paint=next=>{step=next;stage.querySelectorAll("[data-arch]").forEach((node,i)=>node.classList.toggle("off",i>=step));};
    return {
      group:"mechanism",stepNav:true,
      enter:()=>paint(1),
      onNext(){if(step<5){paint(step+1);return true}return false},
      onPrev(){if(step>1){paint(step-1);return true}return false},
      steps:()=>[step-1,4],still:()=>paint(5),
      notes:"What: The reported six-by-six Transformer stack.\nWhy: Residuals, feed-forward networks, and attention compose at every layer.\nWhen: Trace embeddings into encoder, cross-attention, decoder, and output.",
      el:h("section",{class:"slide attention"},
        h("p",{class:"kicker"},"The architecture"),
        h("h2",{},"Six attention stacks changed what sequence networks repeat"),
        h("div",{class:"att-layout"},
          h("div",{class:"att-stage"},stage),
          h("div",{class:"att-callout"},
            h("strong",{},"POSITION"),
            h("span",{},"Positional encodings restore order without recurrence."),
            h("strong",{},"RESIDUAL"),
            h("span",{},"Each sub-layer adds to its input and normalizes."),
            h("strong",{},"MASK"),
            h("span",{},"Decoder self-attention prevents access to future output positions."),
          )),
      ),
    };
  },
});
