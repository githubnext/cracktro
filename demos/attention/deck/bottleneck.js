window.CracktroDeck.slide({
  id: "bottleneck",
  scope: true,
  build: ({ h, s }) => {
    const words = ["The", "cat", "sat", "on", "the", "mat"];
    const wordNodes = words.map((word, i) => s("g", { transform:`translate(${170+i*210} 320)` },
      s("rect", { width:170, height:84, rx:18, fill:i===2?"#ffd166":"#17425e", stroke:i===2?"#ffd166":"#61dafb","stroke-width":3 }),
      s("text", { x:85,y:58,"text-anchor":"middle",fill:i===2?"#091c31":"#edf8ff","font-size":34,"font-family":"Mona Sans,sans-serif","font-weight":700 },word)));
    let step=0;
    const paint=next=>{
      step=next;
      stage.querySelectorAll("[data-reveal]").forEach((node,i)=>node.classList.toggle("off",i>=step));
    };
    const arrows = words.slice(1).map((_,i)=>s("path",{d:`M${340+i*210} 362 C${420+i*210} 250 ${500+i*210} 250 ${550+i*210} 362`,fill:"none",stroke:"#61dafb","stroke-width":5,"stroke-dasharray":"12 12","data-reveal":i}));
    const stage=s("svg",{viewBox:"0 0 1480 700","aria-label":"An animated sequence of six words. A recurrent path carries information one word at a time."},
      s("text",{x:740,y:80,"text-anchor":"middle",fill:"#9bc1d4","font-size":28}, "A recurrent network forwards one hidden state at a time"),
      ...wordNodes,...arrows,
      s("path",{d:"M255 520 C520 620 960 620 1225 520",fill:"none",stroke:"#ff7a6b","stroke-width":10,"data-reveal":0}),
      s("circle",{cx:255,cy:520,r:18,fill:"#ff7a6b","data-reveal":0}),
      s("text",{x:740,y:650,"text-anchor":"middle",fill:"#ffd166","font-size":34,"font-weight":700,"data-reveal":0},"Long-range context is a chain of handoffs"));
    return {
      group:"mechanism",stepNav:true,
      enter:()=>paint(0),
      onNext(){if(step<2){paint(step+1);return true}return false},
      onPrev(){if(step>0){paint(step-1);return true}return false},
      steps:()=>[step,2],still:()=>paint(2),
      notes:"What: Recurrence serializes a sequence.\nWhy: A distant word must survive a chain of handoffs.\nWhen: Step once to show the recurrent path, then the bottleneck.",
      el:h("section",{class:"slide attention"},
        h("p",{class:"kicker"},"The bottleneck"),
        h("h2",{},"Recurrence makes context travel through time"),
        h("div",{class:"att-layout"},
          h("div",{class:"att-stage"},stage),
          h("div",{class:"att-callout"},
            h("strong",{},"PREDICT"),
            h("span",{},"Which word should receive context from every earlier word?"),
            h("strong",{},"COST"),
            h("span",{},"Sequential state updates limit parallel work across positions."),
            h("strong",{},"BREAK"),
            h("span",{},"Replace the handoff chain with direct comparisons."),
          )),
      ),
    };
  },
});
