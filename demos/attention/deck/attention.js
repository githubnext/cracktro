window.CracktroDeck.slide({
  id:"attention",
  graph:{ soundtrack:false },
  scope:true,
  css:`
    .attention-example { padding:70px 120px; }
    .attention-example .kicker { margin-bottom:18px; }
    .attention-example.active .kicker { animation:none; }
    .attention-example .att-controls { display:flex; align-items:center; gap:14px; margin-top:18px; font-size:23px; }
    .attention-example .att-controls span { color:var(--muted); background:#102740; padding:6px 10px; border-radius:6px; }
    .attention-example button { padding:8px 18px; border:2px solid #61dafb; border-radius:8px; background:#102740; color:#edf8ff; font:700 23px var(--mono); cursor:pointer; }
    .attention-example button[aria-pressed="true"] { background:#61dafb; color:#102740; }
    .attention-example button:focus-visible { outline:4px solid #ffd166; outline-offset:4px; }
    .attention-example .att-stage { height:610px; }
    .attention-example .att-stage text { paint-order:stroke; stroke:#102740; stroke-width:6px; stroke-linejoin:round; }
    .attention-example .att-stream { --cr-tween:stroke-width 600ms ease; }
    .attention-example .att-query { --cr-tween:x2 600ms ease, y2 600ms ease; }
    .attention-example .att-bar { --cr-tween:width 600ms ease; transform-box:fill-box; transform-origin:left center; }
    .attention-example [data-beat] { visibility:hidden; }
    .attention-example [data-beat].active { visibility:visible; animation: att-appear 600ms ease-out both paused; }
    .attention-example [data-beat].active .att-bar { animation: att-grow 600ms ease-out both paused; }
    @keyframes att-appear { from { opacity:0; transform:translateX(-24px); } to { opacity:1; transform:translateX(0); } }
    @keyframes att-grow { from { transform:scaleX(0); } to { transform:scaleX(1); } }
    .still .attention-example [data-beat], .motion-off .attention-example [data-beat] { animation:none; }
    .still .attention-example .att-bar, .motion-off .attention-example .att-bar { animation:none !important; }
    .still .attention-example :is(.att-stream,.att-query,.att-bar), .motion-off .attention-example :is(.att-stream,.att-query,.att-bar) { --cr-tween:none; }
    @media (prefers-reduced-motion:reduce) { .attention-example [data-beat], .attention-example .att-bar { animation:none !important; } .attention-example :is(.att-stream,.att-query,.att-bar) { --cr-tween:none; } }
  `,
  build:({h,s,stepper,uid,url,preview})=>{
    const blue="#61dafb", gold="#ffd166", coral="#ff9a8f", white="#edf8ff", muted="#cbe0ea";
    const text=(x,y,label,size=27,fill=white,weight=600,anchor="start")=>
      s("text",{x,y,fill,"font-size":size,"font-weight":weight,"text-anchor":anchor},label);
    const beat=(n,...children)=>s("g",{"data-beat":n},...children);
    const keys=[[2,0],[0,2],[0,0]], values=[10,4,0];
    const scores=[], weights=[], bars=[], terms=[];
    const colors=[blue,coral,muted];
    const queryArrow=s("line",{class:"att-query",x1:155,y1:395,x2:252,y2:395,stroke:gold,"stroke-width":8,"marker-end":url("query-arrow")});
    const queryLabel=text(70,100,"q = [1, 0]",28,gold,800);
    const insight=text(70,535,"",23,white,700);
    const output=text(1510,565,"",46,white,800,"end");
    const streams=keys.map((_,i)=>{
      const y=170+i*115;
      const landing=[1450,1370,1510][i], bend=[1490,1320,1510][i];
      return s("path",{class:"att-stream",d:`M1250 ${y} C${bend} ${y} ${landing} 470 ${landing} 510`,
        fill:"none",stroke:colors[i],"stroke-width":0,"stroke-linecap":"round"});
    });
    const rows=keys.map((key,i)=>{
      const y=170+i*115;
      const score=text(670,y+8,"",23,white,700,"middle");
      const weight=text(995,y+8,"",25,white,700,"end");
      const bar=s("rect",{class:"att-bar","data-cr-chart-mark":"",x:760,y:y-14,width:0,height:24,rx:4,fill:colors[i]});
      const term=text(1195,y+8,"",27,white,800,"end");
      scores.push(score); weights.push(weight); bars.push(bar); terms.push(term);
      return s("g",{},
        s("circle",{cx:435,cy:y,r:8,fill:colors[i]}),
        text(455,y+8,`k${i+1} [${key.join(", ")}]`,22,white,700),
        beat(1,score),
        beat(2,s("rect",{x:760,y:y-14,width:145,height:24,rx:4,fill:"#31566c"}),bar,weight),
        beat(3,text(1020,y+8,`× ${values[i]} =`,25,muted,700),term));
    });
    const stage=s("svg",{viewBox:"0 0 1600 610",role:"img"},
      s("defs",{},
        s("marker",{id:uid("key-arrow"),markerWidth:8,markerHeight:8,refX:7,refY:4,orient:"auto"},
          s("path",{d:"M0 0 L8 4 L0 8 Z",fill:blue})),
        s("marker",{id:uid("key2-arrow"),markerWidth:8,markerHeight:8,refX:7,refY:4,orient:"auto"},
          s("path",{d:"M0 0 L8 4 L0 8 Z",fill:coral})),
        s("marker",{id:uid("query-arrow"),markerWidth:8,markerHeight:8,refX:7,refY:4,orient:"auto"},
          s("path",{d:"M0 0 L8 4 L0 8 Z",fill:gold}))),
      text(70,35,"SYNTHETIC EXAMPLE · one query, three positions · dₖ = 2",23,muted,700),
      queryLabel,
      text(670,100,"q · k / √2",23,blue,700,"middle"),
      text(850,100,"softmax",23,blue,700,"middle"),
      text(1020,100,"× value = contribution",21,coral,700),
      s("rect",{x:70,y:135,width:305,height:315,rx:16,fill:"#102740",stroke:"#31566c","stroke-width":2}),
      s("line",{x1:155,y1:395,x2:350,y2:395,stroke:blue,"stroke-width":4,"marker-end":url("key-arrow")}),
      s("line",{x1:155,y1:395,x2:155,y2:200,stroke:coral,"stroke-width":4,"marker-end":url("key2-arrow")}),
      s("circle",{cx:155,cy:395,r:6,fill:muted}),
      queryArrow,
      text(310,430,"k1",24,blue,700),text(175,200,"k2",24,coral,700),
      text(86,430,"k3",24,muted,700),text(88,470,"q points toward a key",21,gold,700),
      beat(4,...streams),
      s("g",{"data-cr-chart":""},...rows),
      beat(4,text(890,500,"Ribbon width ∝ contribution",21,muted,700),
        s("rect",{x:1250,y:510,width:300,height:78,rx:18,fill:"#102740",stroke:coral,"stroke-width":3}),
        text(1280,561,"SUM",25,coral,800),output),
      beat(5,insight),
      text(70,600,"Rounded display; scalar values stand in for value vectors.",21,muted,500));
    const buttons=[[1,0],[0,1]].map(q=>h("button",{type:"button","aria-pressed":"false"},`q = [${q.join(", ")}]`));
    const paintQuery=q=>{
      const dots=keys.map(key=>q[0]*key[0]+q[1]*key[1]);
      const logits=dots.map(dot=>dot/Math.sqrt(2));
      const exp=logits.map(Math.exp), sum=exp.reduce((a,b)=>a+b,0);
      const distribution=exp.map(x=>x/sum);
      queryLabel.textContent=`q = [${q.join(", ")}]`;
      insight.textContent=`Same values, new query: the ${q[0]===1?"first":"second"} value contributes more.`;
      queryArrow.setAttribute("x2",String(155+97*q[0]));
      queryArrow.setAttribute("y2",String(395-97*q[1]));
      logits.forEach((score,i)=>{
        scores[i].textContent=`${dots[i]} / √2 = ${score.toFixed(2)}`;
        weights[i].textContent=`${(distribution[i]*100).toFixed(1)}%`;
        bars[i].setAttribute("width",String(distribution[i]*145));
        terms[i].textContent=`${(distribution[i]*values[i]).toFixed(2)}`;
      });
      const result=distribution.reduce((total,w,i)=>total+w*values[i],0);
      streams.forEach((stream,i)=>stream.setAttribute("stroke-width",String(distribution[i]*values[i]*7)));
      output.textContent=result.toFixed(2);
      buttons.forEach((button,i)=>button.setAttribute("aria-pressed",String(q[i]===1)));
      stage.setAttribute("aria-label",`Synthetic example, query ${q.join(", ")}. Scaled scores ${logits.map(x=>x.toFixed(2)).join(", ")}. Softmax weights ${distribution.map(x=>(x*100).toFixed(1)+" percent").join(", ")}. Values 10, 4, and 0 produce weighted sum ${result.toFixed(2)}. Displayed numbers are rounded.`);
    };
    buttons.forEach((button,i)=>button.addEventListener("click",()=>paintQuery(i===0?[1,0]:[0,1])));
    paintQuery([1,0]);
    const el=h("section",{class:"slide attention attention-example"},
      h("p",{class:"kicker"},"The central operation"),
      preview(h("h2",{},"Softmax weights set each value’s share"), "title", [.05, .05, .90, .28]),
      h("div",{class:"att-controls"},h("span",{},"Try a query:"),...buttons),
      h("div",{class:"att-stage"},preview(stage, "visual", [.04, .36, .92, .59], [.04, .19, .29, .60])));
    let previousStep=0;
    return {
      group:"mechanism",stepNav:true,el,
      ...stepper(5,{
        el,
        describe:[
          "Divide each query-key dot product by the square root of the key dimension, two.",
          "Softmax turns the three scaled scores into weights that sum to one.",
          "Multiply each scalar value by its weight to find each contribution.",
          "The contributions flow into the output as a weighted sum.",
          "Switch the query to [0, 1]; the second key now dominates and the mixture changes."
        ],
        onStep(i){
          if(i===5 && previousStep!==5) paintQuery([0,1]);
          else if(i<5 && previousStep===5) paintQuery([1,0]);
          previousStep=i;
          stage.querySelectorAll("[data-beat]").forEach(node=>node.classList.toggle("active",Number(node.getAttribute("data-beat"))<=i));
        }
      }),
      notes:"What: This synthetic example follows a query through scaled dot-product attention.\nWhy: Softmax turns key matches into weights for mixing values, not the keys themselves.\nWhen: Reveal scores, weights, contributions and their sum, then switch the query.",
    };
  },
});
