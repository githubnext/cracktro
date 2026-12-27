window.CracktroDeck.slide({
  id: "cost", scope: true,
  css: `
    .budget-controls { display:flex; align-items:center; gap:14px; }
    .budget-controls button:nth-child(3) { margin-left:32px; }
    .slide .budget-math { display:inline-flex; align-items:center; gap:10px; width:auto; height:auto; opacity:1; margin-left:auto; }
    .budget { display:block; width:100%; height:485px; fill:var(--ink); }
    .budget .strip { transform-box:fill-box; transform-origin:left center; }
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
    const rack = [0,1].map(i => {
      const y = 122+i*182;
      const tempos = text(0,y,"","number");
      const ticks = s("path",{stroke:i ? "var(--teal)" : "var(--ink)","stroke-width":5});
      const checks = text(400,y,"","number");
      const edges = text(1260,y,"","small","end");
      const ids = text(1656,y,"","number","end");
      const states = text(1656,y+57,"","small","end");
      const strips = Array.from({length:9},() => {
        const track = s("rect",{width:860,fill:"none",stroke:"var(--rule)","stroke-width":2});
        const fill = s("rect",{class:"strip tempo-move",width:860,
          fill:i ? "var(--teal)" : "var(--ink)", "data-cr-chart-mark":""});
        return {track,fill,el:s("g",{},track,fill)};
      });
      return {tempos,ticks,checks,edges,ids,states,strips,el:s("g",{},
        tempos,text(103,y,i ? "Proposed" : "Original"),ticks,checks,edges,ids,states,
        s("g",{transform:`translate(400 ${y+21})`},...strips.map(d => d.el)))};
    });
    const scale = text(400,463,"","small");
    const art = s("svg",{ class:"budget",viewBox:"0 0 1664 485",role:"img","data-cr-chart":"" },
      text(0,54,"Tempo choices"),text(400,54,"Moves checked"),text(1656,54,"Predecessor IDs stored","label","end"),
      ...rack.map(r => r.el),scale);
    const result = h("p",{ class:"budget-answer","aria-live":"polite" });
    const math = window.CracktroDeck.explain({
      title:"Counting a Viterbi search",
      steps:() => [
        { text:`${tracker}, ${frames} frames: fewer strips mean fewer moves to check. Krebs, Böck & Widmer (2015), §2.4, pp. 74–75 and Table 1, p. 77.` },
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
      const lanes = Math.round(pair[0][2]/pair[1][2]);
      scale.textContent = `0 to ${format(pair[0][2]*200)} checks across ${lanes} strips. Outlines show unused capacity.`;
      rack.forEach(({tempos,ticks,checks,edges,ids,states,strips},i) => {
        const [n,S,E] = pair[i];
        tempos.textContent = String(n);
        ticks.setAttribute("d",Array.from({length:n},(_,j) => `M${4+j%41*8} ${142+i*182+Math.floor(j/41)*51}v42`).join(""));
        checks.textContent = format(E*k);
        edges.textContent = `${format(E)} edges × ${k} frames`;
        ids.textContent = format(S*k);
        states.textContent = `${format(S)} states × ${k}`;
        strips.forEach(({el,track,fill},j) => {
          const pitch = 108/lanes;
          el.setAttribute("transform",`translate(0 ${j*pitch})`);
          el.setAttribute("visibility",j < lanes ? "visible" : "hidden");
          track.setAttribute("height",pitch-4);
          fill.setAttribute("height",pitch-4);
          // Fill whole lanes first, preserving the fractional remainder before scaling by duration.
          const fraction = Math.min(1,Math.max(0,E*lanes/pair[0][2]-j));
          fill.style.transform = `scaleX(${fraction*k/200})`;
        });
      });
      const summary = pair.map(([n,states,edges]) => `${n} tempos: ${format(states*k)} IDs and ${format(edges*k)} checks.`).join(" ");
      art.setAttribute("aria-label",`${key}, ${k} frames. ${summary}`);
      result.replaceChildren(h("span",{class:"tempo-enter"},`About 1 check for every ${lanes} before: ${format((pair[0][2]-pair[1][2])*k)} fewer checks. That’s a count, not a stopwatch.`));
    }
    const el = frame("Search budget  /  Table 1","More tempos, fewer moves to check",
      "Each tick is a tempo choice. Why does the longer list need fewer strips of work?",
      h("div",{},controls,art,result),
      h("span",{},hbib("krebs2015","Krebs et al. (2015)")," · §2.4, Table 1 · ID width affects bytes. Counts exclude audio features and observation scores."));
    const cases = [["RNN",100],["RNN",200],["GMM",100],["GMM",200]];
    return { el,group:"audit",graph:{ soundtrack:false },stepNav:true,
      notes:"What: Count predecessor IDs and moves separately for the reported graphs.\nWhy: More tempo options need not mean more transitions. Neither count predicts total runtime.\nWhen: Ask for the doubled totals before stepping, then compare the bar tracker and ask which scores fell.",
      ...stepper(3,{ el,onStep:i => show(...cases[i]),describe:[
        "Double the beat tracker’s frames to 200. Both budgets double.",
        "Switch to the bar tracker at 100 frames. Compare 18 with 35 tempos on a nine-strip scale.",
        "Double the bar tracker’s frames. The proposed graph still needs fewer checks.",
      ] }),
    };
  },
});