window.CracktroDeck.slide({
  id:"architecture",
  scope:true,
  css:`
    .architecture-slide .kicker { margin-bottom:22px; }
    .architecture-slide.active .kicker { animation:none; }
    .architecture-stage { width:100%; height:700px; }
    .architecture-stage svg { width:100%; height:100%; }
    .architecture-stage text { paint-order:stroke; stroke:#102740; stroke-width:4px; stroke-linejoin:round; }
    .architecture-stage [data-beat] { visibility:hidden; }
    .architecture-stage [data-beat].active { visibility:visible; }
    .architecture-stage [data-beat].active path { animation:arch-flow 500ms ease-out both; }
    @keyframes arch-flow { from { stroke-dasharray:1000; stroke-dashoffset:1000; } to { stroke-dasharray:1000; stroke-dashoffset:0; } }
    .still .architecture-stage [data-beat] path, .motion-off .architecture-stage [data-beat] path { animation:none; }
    @media (prefers-reduced-motion:reduce) { .architecture-stage [data-beat] path { animation:none; } }
  `,
  build:({h,s,stepper})=>{
    const text=(x,y,label,size=27,fill="#edf8ff",weight=600)=>s("text",{
      x,y,fill,"font-size":size,"font-weight":weight,"text-anchor":"middle"
    },label);
    const box=(x,y,label,color,detail)=>s("g",{},
      s("rect",{x,y,width:460,height:64,rx:14,fill:"#102740",stroke:color,"stroke-width":3}),
      text(x+230,y+(detail?24:40),label,23),
      ...(detail?[text(x+230,y+55,detail,18,"#cbe0ea",500)]:[]));
    const path=(d,color)=>s("path",{d,fill:"none",stroke:color,"stroke-width":5,
      "stroke-linecap":"round","stroke-linejoin":"round"});
    const up=(x,y,color)=>s("path",{d:`M${x-9} ${y+12} L${x} ${y} L${x+9} ${y+12}`,fill:"none",stroke:color,"stroke-width":5});
    const beat=(n,...children)=>s("g",{"data-beat":n},...children);
    const blue="#61dafb", coral="#ff9a8f", gold="#ffd166";
    const stage=s("svg",{viewBox:"0 0 1600 700",role:"img",
      "aria-label":"Source tokens flow upward through an encoder stack. Shifted output tokens flow upward through a decoder stack. Masked self-attention sees only earlier outputs; cross-attention takes queries from the decoder and keys and values from the encoder output."},
      text(330,44,"ENCODER · 6 LAYERS",29,blue,800),
      text(1270,44,"DECODER · 6 LAYERS",29,coral,800),
      s("path",{d:"M65 180 H595 V480 H65 Z",fill:"none",stroke:blue,"stroke-width":2,"stroke-dasharray":"9 8"}),
      s("path",{d:"M1005 180 H1535 V480 H1005 Z",fill:"none",stroke:coral,"stroke-width":2,"stroke-dasharray":"9 8"}),
      beat(0,
        box(100,390,"Self-attention",blue,"source attends to source"),
        box(100,220,"Feed-forward",blue,"position-wise"),
        path("M330 390 V284",blue),up(330,284,blue),
        box(100,510,"Source embeddings + positions",blue),
        path("M330 510 V454",blue),up(330,454,blue),
        text(330,637,"SOURCE TOKENS",25,blue,800),
        path("M330 608 V574",blue),up(330,574,blue)),
      beat(1,
        box(1040,390,"Masked self-attention",coral,"only earlier output positions"),
        box(1040,510,"Output embeddings + positions",coral),
        path("M1270 510 V454",coral),up(1270,454,coral),
        text(1270,637,"OUTPUT TOKENS · SHIFTED RIGHT",25,coral,800),
        path("M1270 608 V574",coral),up(1270,574,coral)),
      beat(2,
        box(1040,305,"Cross-attention",gold,"decoder queries · encoder keys + values"),
        path("M1270 390 V369",coral),up(1270,369,coral),
        path("M330 220 V150 H850 V337 H1040",gold),
        s("path",{d:"M1028 328 L1040 337 L1028 346",fill:"none",stroke:gold,"stroke-width":5}),
        text(705,133,"ENCODER OUTPUT",22,gold,800)),
      beat(3,
        box(1040,220,"Feed-forward",coral,"position-wise"),
        path("M1270 305 V284",coral),up(1270,284,coral),
        box(1040,75,"Linear + softmax",coral,"next-token probabilities"),
        path("M1270 220 V139",coral),up(1270,139,coral),
        text(800,685,"Each sublayer: residual connection + layer normalization",23,"#cbe0ea",600))
    );
    const el=h("section",{class:"slide attention architecture-slide"},
      h("p",{class:"kicker"},"The architecture"),
      h("h2",{},"The decoder looks back—and attends to the source"),
      h("div",{class:"architecture-stage"},stage));
    return {
      group:"mechanism",stepNav:true,el,
      ...stepper(3,{
        el,
        describe:[
          "Shifted output tokens enter masked decoder self-attention, which cannot see future positions.",
          "Decoder queries attend to keys and values from the encoder output.",
          "Feed-forward layers and the output projection complete the path; each sublayer has a residual connection and layer normalization."
        ],
        onStep(i){
          stage.querySelectorAll("[data-beat]").forEach(node=>{
            node.classList.toggle("active",Number(node.getAttribute("data-beat"))<=i);
          });
        }
      }),
      notes:"What: Source and shifted output tokens travel through separate six-layer stacks.\nWhy: Masking prevents access to future output positions, while cross-attention reads the source.\nWhen: Follow the encoder, decoder history, source bridge, and next-token prediction.",
    };
  },
});
