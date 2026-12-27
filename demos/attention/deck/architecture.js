window.CracktroDeck.slide({
  id:"architecture",
  scope:true,
  css:`
    .architecture-slide { padding:64px 104px; }
    .architecture-slide .kicker { margin-bottom:22px; }
    .architecture-slide.active .kicker { animation:none; }
    .architecture-stage {
      display:block; width:100%; height:660px; margin-top:22px;
      --arch-ink:light-dark(#142638,var(--ink));
      --arch-blue:light-dark(#005977,var(--cyan));
      --arch-gold:light-dark(#855000,var(--gold));
      --arch-muted:light-dark(#354d60,#cbe0ea);
      --arch-paper:light-dark(#fbfdff,#102740);
    }
    .architecture-stage [data-beat] { display:none; }
    .architecture-stage [data-beat].shown { display:inline; }
    .architecture-stage[data-masked] .arch-future-label { display:none; }
    .architecture-stage .current .arch-shutter { animation: arch-close 520ms cubic-bezier(.2,.8,.2,1) both paused; }
    .architecture-stage .current .arch-lens { animation: arch-look 580ms ease-in-out both paused; }
    .architecture-stage .current .arch-token { animation: arch-print 480ms ease-out both paused; }
    @keyframes arch-close { from { transform:translateX(730px); } to { transform:translateX(0); } }
    @keyframes arch-look { from { transform:translateY(-110px); } to { transform:translateY(0); } }
    @keyframes arch-print { from { transform:translateY(136px); } to { transform:translateY(0); } }
    .still .architecture-stage .current :is(.arch-shutter,.arch-lens,.arch-token),
    .motion-off .architecture-stage .current :is(.arch-shutter,.arch-lens,.arch-token) { animation:none; }
    @media (prefers-reduced-motion:reduce) {
      .architecture-stage .current :is(.arch-shutter,.arch-lens,.arch-token) { animation:none; }
    }
  `,
  build:({h,s,stepper,uid,url,preview})=>{
    const ink="var(--arch-ink)", blue="var(--arch-blue)", gold="var(--arch-gold)";
    const muted="var(--arch-muted)", paper="var(--arch-paper)";
    const text=(x,y,label,size,fill=ink,weight=700,attrs={})=>
      s("text",{x,y,style:`fill:${fill}`,"font-size":size,"font-weight":weight,...attrs},label);
    const rect=(x,y,width,height,{fill="none",stroke="none",...attrs}={})=>
      s("rect",{x,y,width,height,style:`fill:${fill};stroke:${stroke}`,...attrs});
    const line=(d,stroke,attrs={})=>s("path",{d,style:`stroke:${stroke};fill:none`,"stroke-width":4,...attrs});
    const beat=(n,...children)=>s("g",{"data-beat":n},...children);
    const stage=s("svg",{class:"architecture-stage",viewBox:"0 0 1600 645",role:"group",
      "aria-label":"Illustrative translation from je suis ici. The decoder has generated I am and predicts what comes next."},
      s("defs",{},
        s("pattern",{id:uid("hatch"),width:34,height:34,patternUnits:"userSpaceOnUse",patternTransform:"rotate(35)"},
          rect(0,0,9,34,{fill:gold,opacity:.26})),
        s("clipPath",{id:uid("future")},rect(840,86,716,150,{rx:12})),
        s("clipPath",{id:uid("output")},rect(1010,391,502,169))),
      text(44,63,"SHIFTED-RIGHT TARGET INPUT",25,gold,800),
      text(870,63,"FUTURE OUTPUT POSITIONS",25,gold,800,{class:"arch-future-label"}),
      rect(44,86,1512,150,{rx:12,fill:paper,stroke:gold,"stroke-width":3}),
      ...[294,476,840,1080,1320].map(x=>line(`M${x} 88V234`,gold,{opacity:.43})),
      text(86,177,"[start]",49),
      text(371,183,"I",66),
      text(578,183,"am",66),
      beat(1,
        s("g",{"clip-path":url("future")},
          s("g",{class:"arch-shutter"},
            rect(840,86,716,150,{fill:paper}),
            rect(840,86,716,150,{fill:url("hatch")}),
            line("M844 86V236",gold,{"stroke-width":12}))),
        text(870,63,"FUTURE OUTPUT POSITIONS MASKED",25,gold,800),
        line("M44 255v14h778v-14",gold),
        text(44,308,"Masked self-attention reads the prefix",28,muted)),
      text(44,384,"ENCODED SOURCE",25,blue,800),
      rect(44,402,778,112,{rx:12,fill:paper,stroke:blue,"stroke-width":3}),
      text(89,475,"je",55),
      text(321,475,"suis",55),
      text(630,475,"ici",55),
      beat(2,
        rect(319,334,256,42,{rx:20,fill:paper,stroke:blue,"stroke-width":3}),
        text(343,364,"Decoder query",26,blue),
        line("M370 379v15h154v-15",blue,{"stroke-width":5}),
        s("g",{class:"arch-lens"},
          ...["M36 433v-39h42","M740 394h90v39","M36 483v39h42","M740 522h90v-39"]
            .map(d=>line(d,blue,{"stroke-width":8}))),
        text(44,573,"Cross-attention matches keys and blends values",28,muted)),
      beat(3,
        text(1010,373,"From the next-token distribution",27,muted),
        s("g",{"clip-path":url("output")},
          s("g",{class:"arch-token"},
            rect(1015,398,398,154,{fill:paper,stroke:gold,"stroke-width":8}),
            s("path",{d:"M1413 398l94 85v69h-94Z",style:`fill:${gold}`}),
            text(1044,437,"ONE POSSIBLE NEXT TOKEN",24,gold,800),
            text(1044,513,"here",65))),
        line("M989 558h545",gold,{"stroke-width":6,"stroke-linecap":"round"}))
    );
    const el=h("section",{class:"slide attention architecture-slide"},
      h("p",{class:"kicker"},"The architecture"),
      preview(h("h2",{},"The decoder sees the source, not the future"), "title", [.05, .05, .90, .28]),
      preview(stage, "visual", [.04, .36, .92, .59], [.01, .05, .96, .85]));
    return {
      group:"mechanism",stepNav:true,el,
      ...stepper(3,{
        el,
        describe:[
          "Masked self-attention uses the start token and the generated prefix 'I am', without seeing future positions.",
          "In cross-attention, the decoder query is matched against encoder keys, then the corresponding source values are weighted and combined.",
          "The output projection and softmax give next-token probabilities. 'Here' is one possible next token."
        ],
        onStep(i,_total,{instant}){
          stage.toggleAttribute("data-masked",i>0);
          stage.querySelectorAll("[data-beat]").forEach(node=>{
            node.classList.toggle("shown",Number(node.getAttribute("data-beat"))<=i);
            node.classList.toggle("current",!instant && Number(node.getAttribute("data-beat"))===i);
          });
        }
      }),
      notes:"What: Predict one translation token without peeking at future output positions.\nWhy: The shutter blocks future target positions; the query frame reads from the encoded source, not from future outputs.\nWhen: Show 'here' as a candidate, not a model result, then turn to the translation benchmarks.",
    };
  },
});
