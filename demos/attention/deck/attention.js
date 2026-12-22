window.CracktroDeck.slide({
  id:"attention",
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
    .attention-example .att-mix-part { transition:x 600ms ease, width 600ms ease; }
    .attention-example [data-beat] { visibility:hidden; }
    .attention-example [data-beat].active { visibility:visible; animation:att-appear 600ms ease-out both; }
    @keyframes att-appear { from { opacity:0; transform:translateX(-24px); } to { opacity:1; transform:translateX(0); } }
    .still .attention-example [data-beat], .motion-off .attention-example [data-beat] { animation:none; }
    .still .attention-example .att-mix-part, .motion-off .attention-example .att-mix-part { transition:none; }
    @media (prefers-reduced-motion:reduce) { .attention-example [data-beat] { animation:none; } .attention-example .att-mix-part { transition:none; } }
  `,
  build:({h,s,stepper})=>{
    const blue="#61dafb", gold="#ffd166", coral="#ff9a8f", white="#edf8ff", muted="#cbe0ea";
    const text=(x,y,label,size=27,fill=white,weight=600,anchor="start")=>
      s("text",{x,y,fill,"font-size":size,"font-weight":weight,"text-anchor":anchor},label);
    const beat=(n,...children)=>s("g",{"data-beat":n},...children);
    const keys=[[2,0],[0,2],[0,0]], values=[10,4,0];
    const scores=[], weights=[], bars=[], terms=[];
    const mix=keys.map((_,i)=>s("rect",{class:"att-mix-part",x:740,y:546,width:0,height:36,fill:[blue,gold,coral][i]}));
    const query=text(70,87,"q = [1, 0]",34,gold,800);
    const output=text(1530,566,"",34,coral,800,"end");
    const rows=keys.map((key,i)=>{
      const y=172+i*112;
      const score=text(580,y+9,"",25,white,700,"middle");
      const weight=text(1020,y+9,"",29,white,700,"end");
      const bar=s("rect",{x:710,y:y-20,width:0,height:30,rx:5,fill:blue});
      const term=text(1510,y+9,"",29,white,700,"end");
      scores.push(score); weights.push(weight); bars.push(bar); terms.push(term);
      return s("g",{},
        s("rect",{x:42,y:y-48,width:1516,height:92,rx:12,fill:"#102740",stroke:"#31566c","stroke-width":2}),
        text(70,y+9,`k${i+1} = [${key.join(", ")}]`,29,white,700),
        beat(1,score),
        beat(2,s("rect",{x:710,y:y-20,width:220,height:30,rx:5,fill:"#31566c"}),bar,weight),
        text(1105,y+9,`v${i+1} = ${values[i]}`,29,muted,700),
        beat(3,term));
    });
    const stage=s("svg",{viewBox:"0 0 1600 610",role:"img"},
      text(70,35,"SYNTHETIC EXAMPLE · one query, three positions · dₖ = 2",23,muted,700),
      query,
      text(580,87,"q · k / √2",25,blue,700,"middle"),
      text(820,87,"softmax weight",25,blue,700,"middle"),
      text(1105,87,"scalar value",25,coral,700),
      text(1510,87,"weight × value",25,coral,700,"end"),
      ...rows,
      beat(3,text(740,525,"CONTRIBUTIONS · SCALE 0–10",24,muted,700),
        text(1190,525,"k1",23,blue,700),text(1280,525,"k2",23,gold,700),text(1370,525,"k3",23,coral,700),
        s("rect",{x:740,y:546,width:460,height:36,rx:5,fill:"#31566c"}),
        ...mix,text(1240,571,"sum =",28,coral,700),output),
      beat(4,text(70,535,"A new query shifts the mixture →",26,gold,700)),
      text(70,600,"Rounded display; full-precision weights mix each entire value vector.",21,muted,500));
    const buttons=[[1,0],[0,1]].map(q=>h("button",{type:"button","aria-pressed":"false"},`q = [${q.join(", ")}]`));
    const paintQuery=q=>{
      const dots=keys.map(key=>q[0]*key[0]+q[1]*key[1]);
      const logits=dots.map(dot=>dot/Math.sqrt(2));
      const exp=logits.map(Math.exp), sum=exp.reduce((a,b)=>a+b,0);
      const distribution=exp.map(x=>x/sum);
      query.textContent=`q = [${q.join(", ")}]`;
      logits.forEach((score,i)=>{
        scores[i].textContent=`${dots[i]} / √2 = ${score.toFixed(2)}`;
        weights[i].textContent=`${(distribution[i]*100).toFixed(1)}%`;
        bars[i].setAttribute("width",String(distribution[i]*220));
        terms[i].textContent=`${(distribution[i]*values[i]).toFixed(2)}`;
      });
      const result=distribution.reduce((total,w,i)=>total+w*values[i],0);
      let offset=740;
      mix.forEach((part,i)=>{
        const width=distribution[i]*values[i]*46;
        part.setAttribute("x",String(offset));
        part.setAttribute("width",String(width));
        offset+=width;
      });
      output.textContent=result.toFixed(2);
      buttons.forEach((button,i)=>button.setAttribute("aria-pressed",String(q[i]===1)));
      stage.setAttribute("aria-label",`Synthetic example, query ${q.join(", ")}. Scaled scores ${logits.map(x=>x.toFixed(2)).join(", ")}. Softmax weights ${distribution.map(x=>(x*100).toFixed(1)+" percent").join(", ")}. Values 10, 4, and 0 produce weighted sum ${result.toFixed(2)}. Displayed numbers are rounded.`);
    };
    buttons.forEach((button,i)=>button.addEventListener("click",()=>paintQuery(i===0?[1,0]:[0,1])));
    paintQuery([1,0]);
    const el=h("section",{class:"slide attention attention-example"},
      h("p",{class:"kicker"},"The central operation"),
      h("h2",{},"Softmax weights set each value’s share"),
      h("div",{class:"att-controls"},h("span",{},"Try a query:"),...buttons),
      h("div",{class:"att-stage"},stage));
    let previousStep=0;
    return {
      group:"mechanism",stepNav:true,el,
      ...stepper(4,{
        el,
        describe:[
          "Divide each query-key dot product by the square root of the key dimension, two.",
          "Softmax turns the three scaled scores into weights that sum to one.",
          "Multiply each scalar value by its weight and add the contributions to get the output.",
          "Switch the query to [0, 1]; the second key now dominates and the mixture changes."
        ],
        onStep(i){
          if(i===4 && previousStep!==4) paintQuery([0,1]);
          else if(i<4 && previousStep===4) paintQuery([1,0]);
          previousStep=i;
          stage.querySelectorAll("[data-beat]").forEach(node=>node.classList.toggle("active",Number(node.getAttribute("data-beat"))<=i));
        }
      }),
      notes:"What: This synthetic example follows a query through scaled dot-product attention.\nWhy: Softmax turns key matches into weights for mixing values, not the keys themselves.\nWhen: Reveal scores, weights and their sum, then switch the query to change the mixture.",
    };
  },
});
