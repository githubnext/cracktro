window.CracktroDeck.slide({
  id: "cost", scope: true,
  css: `
    .budget-controls { display:flex; align-items:center; gap:14px; }
    .budget-controls button:nth-child(3) { margin-left:32px; }
    .slide .budget-math { display:inline-flex; align-items:center; gap:10px; width:auto; height:auto; opacity:1; margin-left:auto; }
    .budget { display:block; width:100%; height:485px; fill:var(--ink); }
    .budget .bar { transform-box:fill-box; transform-origin:left center; }
    .budget .number { font:750 45px ui-monospace,monospace; }
    .budget .label { font-size:29px; }
    .budget .small { font:25px ui-monospace,monospace; fill:var(--muted); }
    .budget-answer { font-size:34px; font-weight:680; color:var(--teal); }
  `,
  build: ({ h, s, hbib, frame, stepper }) => {
    const rows = {
      RNN: [[20,11520,33280], [82,5617,8343]],
      GMM: [[18,133200,376800], [35,26716,41708]],
    };
    const format = value => window.CracktroMeasurements.format({ value });
    let tracker = "RNN", frames = 100;
    const text = (x,y,label,cls="label",anchor="start") =>
      s("text",{ x,y,class:cls,"text-anchor":anchor },label);
    const counts = [0,1].map(i => text(0,170+i*164,"","number"));
    const charts = ["Predecessor IDs stored", "Moves checked"].map((label,j) => {
      const maximum = text(612,89,"","small","end");
      const series = [0,1].map(i => {
        const y = 164+i*164;
        const factor = text(0,y,"","small");
        const total = text(612,y,"","number","end");
        const bar = s("rect",{ class:"bar tempo-move", x:0,y:y+22,width:612,height:49,
          fill:i ? "var(--teal)" : "var(--ink)", "data-cr-chart-mark":"" });
        return { factor,total,bar,el:s("g",{},factor,total,bar) };
      });
      return { maximum,series,el:s("g",{ transform:`translate(${344+j*696} 0)`, "data-cr-chart":"" },
        text(0,50,label),text(0,89,"0","small"),maximum,
        ...[0,153,306,459,612].map(x => s("path",{ d:`M${x} 99V416`,stroke:"var(--rule)","stroke-width":2 })),
        ...series.map(d => d.el)) };
    });
    const art = s("svg",{ class:"budget",viewBox:"0 0 1664 485",role:"img" },
      text(0,50,"Tempo choices"),
      ...counts.flatMap((n,i) => [n,text(0,226+i*164,i ? "Proposed" : "Original")]),
      ...charts.map(c => c.el),
      text(0,468,"Table 1 counts × frames. Each axis runs from zero to the original total at 200 frames for this tracker.","small"));
    const result = h("p",{ class:"budget-answer","aria-live":"polite" });
    const math = window.CracktroDeck.explain({
      title:"Counting a Viterbi search",
      steps:() => [
        { text:`${tracker}, ${frames} frames: both bars shrink with the proposed graph. Krebs, Böck & Widmer (2015), §2.4, pp. 74–75 and Table 1, p. 77.` },
        { text:"To reconstruct the best path, keep the winning predecessor’s ID for each state at each frame. S counts states; K counts frames.",math:"IDs = S * K" },
        { text:"Each permitted transition is an edge. E counts the graph’s reported edges; the decoder checks them each frame.",math:"checks = E * K" },
        ...rows[tracker].flatMap(([tempos,states,edges],i) => [
          { text:`${i ? "Proposed" : "Original"}: ${tempos} tempo choices. Storage in IDs:`, math:`${states} * ${frames} = ${states*frames}` },
          { text:"Move checks:", math:`${edges} * ${frames} = ${edges*frames}` },
        ]),
        { text:"The graph counts are reported; the budgets are computed. ID width affects bytes (§4.2, p. 77). Neither count measures elapsed time or includes feature extraction and observation scoring." },
      ],
    });
    math.classList.add("budget-math");
    math.append(h("span",{},"Show the math"));
    const button = (name,action) => {
      const b = h("button",{type:"button"},name);
      b.addEventListener("click",action);
      return b;
    };
    const systems = Object.keys(rows).map(key => button(key === "RNN" ? "RNN · beat" : "GMM · bar",() => show(key,frames)));
    const sizes = [100,200].map(k => button(`${k} frames`,() => show(tracker,k)));
    const controls = h("div",{class:"budget-controls"},...systems,...sizes,button("Reset",() => show("RNN",100)),math);
    function show(key,k) {
      tracker = key;
      frames = k;
      const pair = rows[key];
      systems.forEach((b,i) => b.setAttribute("aria-pressed",String(key === Object.keys(rows)[i])));
      sizes.forEach((b,i) => b.setAttribute("aria-pressed",String(k === (i+1)*100)));
      counts.forEach((n,i) => { n.textContent = String(pair[i][0]); });
      charts.forEach(({ maximum,series },j) => {
        const max = pair[0][j+1]*200;
        maximum.textContent = format(max);
        series.forEach(({ factor,total,bar },i) => {
          const value = pair[i][j+1];
          factor.textContent = `${format(value)} ${j ? "edges" : "states"}`;
          total.textContent = format(value*k);
          bar.style.transform = `scaleX(${value*k/max})`;
        });
      });
      const summary = pair.map(([n,states,edges]) => `${n} tempos: ${format(states*k)} IDs and ${format(edges*k)} checks.`).join(" ");
      art.setAttribute("aria-label",`${key}, ${k} frames. ${summary}`);
      result.replaceChildren(h("span",{class:"tempo-enter"},`${key} · ${k} frames: ${format((pair[0][2]-pair[1][2])*k)} fewer moves to check. That’s a count, not a stopwatch.`));
    }
    const el = frame("Search budget  /  Table 1","More tempos, fewer moves to check",
      "Double the clip length. Will the smaller graph still save work?",
      h("div",{},controls,art,result),
      h("span",{},hbib("krebs2015","Krebs et al. (2015)")," · §2.4, Table 1 · ID width affects bytes. Counts exclude audio features and observation scores."));
    const cases = [["RNN",100],["RNN",200],["GMM",100],["GMM",200]];
    return { el,group:"audit",graph:{ soundtrack:false },stepNav:true,
      notes:"What: Count predecessor IDs and moves separately for the reported graphs.\nWhy: More tempo options need not mean more transitions. Neither count predicts total runtime.\nWhen: Ask for the doubled totals before stepping, then compare the bar tracker and ask which scores fell.",
      ...stepper(3,{ el,onStep:i => show(...cases[i]),describe:[
        "Double the beat tracker’s frames to 200. Both budgets double.",
        "Switch to the bar tracker at 100 frames. Compare 18 with 35 tempos on new scales.",
        "Double the bar tracker’s frames. The proposed graph still needs fewer checks.",
      ] }),
    };
  },
});