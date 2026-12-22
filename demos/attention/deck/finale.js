window.CracktroDeck.slide({
  id:"finale",
  scope:true,
  build:({h,s})=>{
    const axes=s("svg",{viewBox:"0 0 1480 620","aria-label":"The Transformer journey: sequence information becomes direct attention, then a stack of layers, then measured translation performance."},
      s("path",{d:"M180 500 C420 500 520 420 710 300 C900 180 1060 120 1300 120",fill:"none",stroke:"#61dafb","stroke-width":10}),
      s("circle",{cx:180,cy:500,r:22,fill:"#ff7a6b"}),
      s("circle",{cx:710,cy:300,r:22,fill:"#ffd166"}),
      s("circle",{cx:1300,cy:120,r:22,fill:"#79e28c"}),
      s("text",{x:180,y:555,"text-anchor":"middle",fill:"#edf8ff","font-size":30,"font-weight":700},"Direct comparison"),
      s("text",{x:710,y:355,"text-anchor":"middle",fill:"#edf8ff","font-size":30,"font-weight":700},"Parallel layers"),
      s("text",{x:1300,y:175,"text-anchor":"middle",fill:"#edf8ff","font-size":30,"font-weight":700},"Measured transfer"));
    return {
      group:"finale",
      notes:"What: Transfer the mechanism to the reader's own sequence.\nWhy: End by asking for a variable change and an observable consequence.\nWhen: Close with one question.",
      el:h("section",{class:"slide attention"},
        h("p",{class:"kicker"},"Transfer"),
        h("h2",{},"When does direct attention help—and what does it cost?"),
        h("div",{class:"att-layout"},
          h("div",{class:"att-stage"},axes),
          h("div",{class:"att-callout"},
            h("strong",{},"TAKEAWAY"),
            h("span",{},"Attention replaces a serial dependency chain with learned pairwise routing."),
            h("strong",{},"CHECK"),
            h("span",{},"Look for sequence length, memory cost, data scale, and the limits of the task."),
            h("strong",{},"NEXT"),
            h("span",{},"Trace one output token back through encoder–decoder attention."),
          )),
      ),
    };
  },
});
