window.CracktroDeck.slide({
  id:"default-call",
  experience:{ soundtrack:{
    bed:{ instrument:"pad", notes:[50, 55, 57], gain:.011, cutoff:620 },
    maybe:{ instrument:"glass", motif:"footnote", everyBars:4, probability:.4, transpose:-5, gain:.009, cutoff:1500 },
  } },
  scope:true,
  css:`
    .dc-body { align-self:center; display:grid; grid-template-columns:420px 1fr 400px; gap:40px; align-items:center; }
    .dc-panel { display:grid; gap:14px; }
    .dc-panel .lab, .dc-report .lab { font:700 21px/1.2 ui-monospace,Menlo,monospace; color:var(--muted); letter-spacing:.06em; text-transform:uppercase; }
    .dc-probe { display:flex; align-items:center; gap:16px; padding:14px 18px; border:2px dashed var(--rule); border-radius:12px;
      font:700 30px/1.1 ui-monospace,Menlo,monospace; color:var(--muted); transition:border-color .3s, background .3s, color .3s; }
    .dc-probe i { width:28px; height:28px; border-radius:50%; background:#ddd; flex:none; transition:background .3s, box-shadow .3s; }
    .dc-probe.tested { border-style:solid; border-color:var(--ink); color:var(--ink); background:#fff; }
    .dc-probe.hit i { background:var(--verm); box-shadow:0 0 0 8px #d55e0033; }
    .dc-probe.miss i { background:var(--sci-axis,#333); }
    .dc-probe small { display:block; font:400 20px/1.2 Helvetica,Arial,sans-serif; color:var(--muted); }
    .dc-fan svg { width:100%; height:600px; overflow:visible; }
    .dc-card { transition:transform .75s cubic-bezier(.3,1.25,.5,1), opacity .4s; }
    .dc-card.hidden { opacity:0; }
    .dc-card.dim rect { fill:#f1f1f1; stroke:#b8b8b8; }
    .dc-card.dim text { fill:#4a4a4a; }
    .dc-card .x { opacity:0; transition:opacity .4s; }
    .dc-card.struck .x { opacity:1; }
    .dc-card .q { opacity:0; transition:opacity .4s; }
    .dc-card.dim:not(.struck) .q { opacity:1; }
    .dc-report { padding:26px 30px; border:3px solid var(--ink); border-radius:12px; display:grid; gap:12px; background:#fff; box-shadow:0 12px 26px #0000001a; }
    .dc-report .call { font:700 92px/1 ui-monospace,Menlo,monospace; transition:color .3s; }
    .dc-report .fn { font-size:30px; }
    .dc-report .why { font-size:24px; color:var(--muted); }
    .dc-flip { animation:dc-flip .5s ease-out; }
    @keyframes dc-flip { from { transform:rotateX(90deg); opacity:.2; } to { transform:none; opacity:1; } }
  `,
  build({ h, s, stepper, cypHead, cypFoot }) {
    const probe = (name, note) => {
      const el = h("div", { class:"dc-probe" }, h("i", { "aria-hidden":"true" }), h("span", {}, name, h("small", {}, note)));
      return el;
    };
    const p100 = probe("g.100C>T", "on many alleles");
    const p1847 = probe("g.1847G>A", "defines *4 (splice defect)");
    const pMore = probe("other SNVs", "*36, *37, *47, *49, *100 …");
    const cx = 380, cy = 300;
    const ring = ["*10", "*4", "*36", "*47", "*100", "*49", "*37"];
    const meta = { "*10":["decreased", "var(--orange-ink)"], "*4":["no function", "var(--verm-ink)"] };
    const cards = ring.map((name, i) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / ring.length;
      const [fn, color] = meta[name] || ["?", "var(--muted)"];
      return [name, fn, color, Math.round(Math.cos(a) * 285), Math.round(Math.sin(a) * 205)];
    }).map(([name, fn, color, dx, dy], i) => {
      const g = s("g", { class:`dc-card${i ? " hidden" : ""}`, style:"transform:translate(0px,0px)" },
        s("rect", { x:cx - 86, y:cy - 54, width:172, height:108, rx:14, fill:"#fff", stroke:color, "stroke-width":i ? 3 : 5 }),
        s("text", { x:cx, y:cy + 4, "text-anchor":"middle", "font-size":44, "font-weight":700, "font-style":"italic", fill:"var(--ink)" }, name),
        s("text", { x:cx, y:cy + 38, "text-anchor":"middle", "font-size":21, fill:color, "font-weight":700 }, fn === "?" ? "function varies" : fn),
        s("path", { class:"x", d:`M${cx - 76} ${cy + 46}L${cx + 76} ${cy - 46}`, stroke:"var(--verm)", "stroke-width":4, "stroke-linecap":"round" }),
        s("g", { class:"q" }, s("circle", { cx:cx + 80, cy:cy - 48, r:22, fill:"#fff", stroke:"var(--muted)", "stroke-width":3 }),
          s("text", { x:cx + 80, y:cy - 38, "text-anchor":"middle", "font-size":28, "font-weight":700, fill:"var(--ink)" }, "?")));
      return { g, name, dx, dy, i };
    });
    const hub = s("g", { class:"dc-card hidden" },
      s("circle", { cx, cy, r:70, fill:"#fff", stroke:"var(--verm)", "stroke-width":5 }),
      s("text", { x:cx, y:cy - 6, "text-anchor":"middle", "font-size":24, "font-weight":700, fill:"var(--ink)", "font-family":"ui-monospace,Menlo,monospace" }, "g.100C>T"),
      s("text", { x:cx, y:cy + 24, "text-anchor":"middle", "font-size":19, fill:"var(--muted)" }, "on all seven"));
    const spokes = s("g", { class:"dc-card hidden" }, ...cards.map(c =>
      s("path", { d:`M${cx} ${cy}l${c.dx} ${c.dy}`, stroke:"var(--verm)", "stroke-width":3, "stroke-dasharray":"6 8" })));
    const fan = h("div", { class:"dc-fan" }, s("svg", { viewBox:"0 0 760 600", role:"img",
      "aria-label":"The probe g.100C>T at the hub, with seven alleles that all carry it around it: *10, *4, *36, *47, *100, *49 and *37. Their function ranges from none to decreased to uncertain." },
      spokes, hub, ...cards.slice().reverse().map(c => c.g)));
    const call = h("p", { class:"call" }), fn = h("p", { class:"fn" }), why = h("p", { class:"why" });
    const report = h("div", { class:"dc-report", role:"status" }, h("p", { class:"lab" }, "Report says"), call, fn, why);
    const paint = i => {
      [p100, p1847, pMore].forEach(p => p.classList.remove("tested", "hit", "miss"));
      p100.classList.add("tested", "hit");
      cards.forEach(c => {
        const out = i >= 1;
        c.g.classList.toggle("hidden", c.i > 0 && !out);
        c.g.style.transform = out ? `translate(${c.dx}px,${c.dy}px)` : "translate(0px,0px)";
        c.g.classList.toggle("dim", i >= 2 && c.name !== "*4");
        c.g.classList.toggle("struck", i >= 2 && c.name === "*10");
      });
      spokes.classList.toggle("hidden", i < 1);
      hub.classList.toggle("hidden", i < 1);
      const prev = call.textContent;
      if (i >= 2) {
        p1847.classList.add("tested", "hit");
        call.textContent = "*4"; call.style.color = "var(--verm-ink)";
        fn.textContent = "No function · value 0";
        why.textContent = "The extra probe found the *4 splice defect: *10 is out. Faded alleles were never tested, only outranked.";
      } else {
        call.textContent = "*10"; call.style.color = "var(--orange-ink)";
        fn.textContent = "Decreased function · value 0.25";
        why.textContent = i ? "…but all seven alleles around the probe carry g.100C>T." : "Only g.100C>T was tested, so the call is made by default.";
      }
      if (prev && prev !== call.textContent) { call.classList.remove("dc-flip"); void call.offsetWidth; call.classList.add("dc-flip"); }
    };
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Figure 2 · default assignment", "A one-probe *10 call can hide a no-function *4.",
        "Many panels test a few common SNVs. When g.100C>T is the only hit, the call defaults to *10."),
      h("div", { class:"dc-body" },
        h("div", { class:"dc-panel" }, h("p", { class:"lab" }, "Fictional panel · probes"), p100, p1847, pMore),
        fan, report),
      cypFoot(h, "Function labels from the review; “Function varies”: none, decreased, uncertain or awaiting curation · Figure 2"));
    return { group:"calling", el,
      ...stepper(2, { el, onStep:paint,
        describe:[
          "The probe becomes the hub: *10 moves out to join six more alleles that all carry g.100C>T.",
          "A second probe lights up g.1847G>A. *10 is struck out, untested alleles fade with a question mark, and the report flips from *10, decreased, to *4, no function.",
        ] }),
      notes:"What: A fictional panel tests g.100C>T and finds it. With nothing else tested, the allele is assigned *10 by default.\nWhy: Figure 2 shows that g.100C>T sits on many alleles, including *36, *37, *47, *49 and *100, and the review notes that the vast majority of *4 alleles carry it. Only testing their other defining SNVs rules them out. Likewise, finding no SNVs leads to a default *1 call.\nWhen: Before the fan, ask: how sure is this *10?",
    };
  },
});
