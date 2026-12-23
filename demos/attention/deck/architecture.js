window.CracktroDeck.slide({
  id:"architecture",
  scope:true,
  css:`
    .architecture-slide { padding:64px 104px; }
    .architecture-slide .kicker { margin-bottom:22px; }
    .architecture-slide.active .kicker { animation:none; }
    .architecture-stage { width:100%; height:650px; }
    .architecture-stage svg { width:100%; height:100%; }
    .architecture-stage [data-beat] { visibility:hidden; }
    .architecture-stage [data-beat].active { visibility:visible; }
    .architecture-stage [data-beat].current .architecture-flow { animation:arch-flow 420ms ease-out both; }
    @keyframes arch-flow { from { stroke-dasharray:1; stroke-dashoffset:1; } to { stroke-dasharray:1; stroke-dashoffset:0; } }
    .still .architecture-stage [data-beat] .architecture-flow,
    .motion-off .architecture-stage [data-beat] .architecture-flow { animation:none; }
    @media (prefers-reduced-motion:reduce) { .architecture-stage [data-beat] .architecture-flow { animation:none; } }
  `,
  build:({h,s,stepper,uid,url})=>{
    const ink="var(--ink)", blue="var(--cyan)", gold="var(--gold)", muted="#cbe0ea";
    const text=(x,y,label,size=30,fill=ink,weight=600)=>s("text",{
      x,y,fill,"font-size":size,"font-weight":weight
    },label);
    const panel=(x,y,w,height,color)=>s("rect",{
      x,y,width:w,height,rx:20,fill:"#102740",stroke:color,"stroke-width":3
    });
    const marker=(id,color)=>s("marker",{
      id:uid(id),viewBox:"0 0 12 12",refX:11,refY:6,markerWidth:12,markerHeight:12,
      markerUnits:"userSpaceOnUse",orient:"auto"
    },s("path",{d:"M0 0 L12 6 L0 12 Z",fill:color}));
    const flow=(d,color,id)=>s("path",{
      class:"architecture-flow",d,pathLength:1,fill:"none",stroke:color,"stroke-width":5,
      "stroke-linecap":"round","stroke-linejoin":"round",...(id?{"marker-end":url(id)}:{})
    });
    const beat=(n,...children)=>s("g",{"data-beat":n},...children);
    const stage=s("svg",{viewBox:"0 0 1600 650",role:"group",
      "aria-label":"One translation prediction. The encoder reads the source; the decoder uses what it has generated so far."},
      s("defs",{},marker("source",blue),marker("decoder",gold)),
      text(70,62,"ENCODER / SOURCE",30,blue,800),
      text(850,62,"DECODER / GENERATED PREFIX",30,gold,800),
      panel(70,88,470,152,blue),
      panel(850,88,680,152,gold),
      text(102,151,"je suis ici",48),
      text(102,205,"Encode the input sequence",28,muted,500),
      text(882,151,"[start]  I am",48),
      text(882,205,"Shift right: feed back earlier outputs",28,muted,500),
      beat(1,
        flow("M1320 242 V389",gold,"decoder"),
        text(882,291,"Masked self-attention",32,gold,750),
        text(882,334,"No future output positions",28,muted,500),
        text(1080,367,"Decoder query",28,gold,700)),
      beat(2,
        flow("M305 242 V449",blue),
        flow("M305 449 H849",blue,"source"),
        text(347,408,"Encoder keys + values",32,blue,750),
        panel(850,390,680,118,blue),
        text(882,439,"Cross-attention",39,ink,800),
        text(882,481,"Match query to keys; blend source values",27,muted,500)),
      beat(3,
        flow("M1380 510 V570",gold,"decoder"),
        text(882,549,"Decoder → vocabulary probabilities",26,gold,700),
        panel(850,571,680,72,gold),
        text(882,615,"POSSIBLE NEXT TOKEN",27,gold,800),
        text(1290,623,"here",48,ink,800))
    );
    const el=h("section",{class:"slide attention architecture-slide"},
      h("p",{class:"kicker"},"The architecture"),
      h("h2",{},"The decoder reads both inputs"),
      h("div",{class:"architecture-stage"},stage));
    return {
      group:"mechanism",stepNav:true,el,
      ...stepper(3,{
        el,
        describe:[
          "Masked self-attention uses the start token and the generated prefix 'I am', without seeing future positions.",
          "In cross-attention, the decoder query is matched against encoder keys, then the corresponding source values are weighted and combined.",
          "The output projection and softmax give next-token probabilities. 'Here' is one possible next token."
        ],
        onStep(i){
          stage.querySelectorAll("[data-beat]").forEach(node=>{
            node.classList.toggle("active",Number(node.getAttribute("data-beat"))<=i);
            node.classList.toggle("current",Number(node.getAttribute("data-beat"))===i);
          });
        }
      }),
      notes:"What: Predict one translation token using the generated prefix and the encoded source.\nWhy: Masked self-attention keeps future output positions out; cross-attention brings source context in.\nWhen: Show why 'here' can come next, then move from the architecture to the translation benchmarks.",
    };
  },
});
