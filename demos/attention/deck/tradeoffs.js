window.CracktroDeck.slide({
  id:"tradeoffs",
  scope:true,
  css:`.att-table{display:grid;width:min(1500px,100%);gap:14px}.att-row{display:grid;grid-template-columns:300px 520px 1fr;align-items:center;gap:22px;padding:22px 28px;border:2px solid #31526a;border-radius:16px;background:#0d2235}.att-row strong{color:#ffd166}.att-row span{color:#9bc1d4}.att-row b{color:#edf8ff;font-weight:700}`,
  build:({h})=>{
    let step=0;
    const rows=[
      ["Parallelism","Sequential recurrence","Every position in a layer"],
      ["Dependency range","Repeated hidden-state hops","Direct pairwise links"],
      ["Complexity","O(n·d) recurrent steps","Self-attention O(n²·d)"],
      ["Interpretation","No direct pairwise path","Attention links remain observable"],
      ["Limit","Sequential training bottleneck","Quadratic work for long sequences"],
    ];
    const table=h("div",{class:"att-table"});
    rows.forEach((row,i)=>{
      table.append(h("div",{class:"att-row","data-trade":i},
        h("strong",{},row[0]),h("span",{},row[1]),h("b",{},row[2])));
    });
    const paint=next=>{step=next;table.querySelectorAll("[data-trade]").forEach((node,i)=>node.classList.toggle("off",i>=step));};
    return {
      group:"evidence",stepNav:true,
      enter:()=>paint(1),
      onNext(){if(step<6){paint(step+1);return true}return false},
      onPrev(){if(step>1){paint(step-1);return true}return false},
      steps:()=>[step-1,5],still:()=>paint(6),
      notes:"What: The Transformer trades a sequential constraint for quadratic attention.\nWhy: Every architectural gain has a boundary.\nWhen: Add one tradeoff at a time.",
      el:h("section",{class:"slide attention"},
        h("p",{class:"kicker"},"Tradeoffs"),
        h("h2",{},"A shorter path creates a longer pairwise table"),
        h("div",{class:"att-stage",style:"height:720px"},table),
      ),
    };
  },
});
