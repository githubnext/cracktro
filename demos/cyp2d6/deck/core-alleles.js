window.CracktroDeck.slide({
  id:"core-alleles",
  scope:true,
  css:`
    .ca-body { align-self:center; }
    .ca-body svg { width:100%; height:600px; overflow:visible; }
    .ca-mask { opacity:0; }
    .ca-mask.on { opacity:1; animation:ca-shut .7s cubic-bezier(.5,0,.3,1); }
    .ca-mask.on.open { opacity:0; animation:ca-open .8s cubic-bezier(.5,0,.3,1); }
    @keyframes ca-shut { from { opacity:0; } to { opacity:1; } }
    @keyframes ca-open { from { opacity:1; transform:scaleY(1); } to { opacity:0; transform:scaleY(0); } }
    .ca-pane { transform-box:fill-box; transform-origin:center; }
    .ca-row { transition:opacity .4s; }
    .ca-row.off { opacity:0; }
    .ca-pop { transition:transform .6s cubic-bezier(.3,1.5,.5,1), opacity .35s; transform-box:fill-box; transform-origin:bottom; }
    .ca-pop.off { opacity:0; transform:translateY(-60px) scale(.4); }
    .ca-row:not(.off) .ca-pop:not(.off) { animation:ca-drop .65s cubic-bezier(.3,1.5,.5,1) both; }
    .ca-row:not(.off) .ca-pop:nth-of-type(2) { animation-delay:.1s; } .ca-row:not(.off) .ca-pop:nth-of-type(3) { animation-delay:.2s; } .ca-row:not(.off) .ca-pop:nth-of-type(4) { animation-delay:.3s; }
    .ca-fog.off { animation:ca-clear .9s ease-out .45s both; }
    .ca-scan { opacity:0; }
    @keyframes ca-drop { from { opacity:0; transform:translateY(-60px) scale(.4); } to { opacity:1; transform:none; } }
    @keyframes ca-clear { from { opacity:1; transform:none; } to { opacity:0; transform:translateY(-24px); } }
    .ca-fog { transition:opacity .7s; }
    .ca-fog.off { opacity:0; }
    .ca-col { transition:opacity .35s; opacity:0; }
    .ca-col.on { opacity:1; }
    .ca-col.alt { opacity:1; stroke:var(--blue-ink); fill:#0072b214; }
    .ca-alt-label { opacity:0; transition:opacity .4s .5s; }
    .ca-alt-label.on { opacity:1; }
    .ca-aa { transition:opacity .4s; } .ca-aa.off { opacity:0; }
  `,
  build({ h, s, stepper, cypHead, cypFoot }) {
    const exonX = [60, 150, 240, 330, 410, 500, 640, 760, 860];
    const exonW = 52;
    const snvs = [
      { id:"2851", label:"g.2851C>T", aa:"R296C", x:exonX[5] + 26, color:"var(--blue)", core:true },
      { id:"2989", label:"g.2989G>A", aa:"splice defect", x:575, color:"var(--verm)", core:true, fn:true },
      { id:"3854", label:"g.3854G>A", aa:"E410K", x:exonX[7] + 26, color:"var(--blue)", core:true },
      { id:"4181", label:"g.4181G>C", aa:"S486T", x:exonX[8] + 26, color:"var(--blue)", core:true },
    ];
    const rows = [
      { name:"*2", fn:"normal", y:130, has:["2851", "4181"] },
      { name:"*41", fn:"decreased", y:300, has:["2851", "2989", "4181"] },
      { name:"*32", fn:"uncertain", y:470, has:["2851", "2989", "3854", "4181"], late:"2989" },
    ];
    const pops = {};
    const OX = 170;
    const row = r => {
      const items = r.has.map(id => {
        const v = snvs.find(x => x.id === id);
        const g = s("g", { class:"ca-pop" },
          s("path", { d:`M${OX + v.x} ${r.y - 22}v-46`, stroke:v.color, "stroke-width":4 }),
          s("circle", { cx:OX + v.x, cy:r.y - 78, r:14, fill:v.color }),
          v.fn ? s("path", { d:`M${OX + v.x} ${r.y - 87}v10m0 5v2`, stroke:"#fff", "stroke-width":4, "stroke-linecap":"round" }) : null);
        pops[`${r.name}:${id}`] = g;
        return g;
      });
      const fog = r.late ? s("g", { class:"ca-fog" },
        ...[[exonX[0] + exonW, exonX[1]], [exonX[1] + exonW, exonX[2]], [exonX[2] + exonW, exonX[3]], [exonX[3] + exonW, exonX[4]],
          [exonX[4] + exonW, exonX[5]], [exonX[5] + exonW, exonX[6]], [exonX[6] + exonW, exonX[7]], [exonX[7] + exonW, exonX[8]]]
          .map(([a, b]) => s("rect", { x:OX + a + 3, y:r.y - 104, width:b - a - 6, height:132, fill:"url(#ca-hatch)" }))) : null;
      const g = s("g", { class:"ca-row" },
        s("text", { x:0, y:r.y + 4, "font-size":50, "font-weight":700, "font-style":"italic", fill:"var(--ink)" }, r.name),
        s("text", { x:0, y:r.y + 40, "font-size":22, fill:"var(--muted)" }, r.fn),
        s("path", { d:`M${OX} ${r.y}H${OX + 920}`, stroke:"var(--ink)", "stroke-width":3 }),
        ...exonX.map(x => s("rect", { x:OX + x, y:r.y - 20, width:exonW, height:40, rx:4, fill:"var(--gene)", stroke:"var(--sci-axis,#333)", "stroke-width":2 })),
        ...items, fog);
      return { ...r, g, fog };
    };
    const built = rows.map(row);
    const cols = Object.fromEntries(snvs.map(v => [v.id,
      s("rect", { class:"ca-col", x:OX + v.x - 26, y:20, width:52, height:520, rx:26, fill:"#d55e0018", stroke:"var(--verm)", "stroke-width":3, "stroke-dasharray":"8 6" })]));
    const scan = s("g", { class:"ca-scan" },
      s("rect", { x:OX - 8, y:rows[2].y - 112, width:16, height:150, rx:8, fill:"var(--blue)" }),
      s("text", { x:OX, y:rows[2].y - 122, "text-anchor":"middle", "font-size":21, "font-weight":700, fill:"var(--blue-ink)" }, "full-length read"));
    const sweep = () => {
      if (el.closest(".cr-still, .motion-off") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      scan.animate([{ transform:"translateX(0px)", opacity:1 }, { transform:"translateX(920px)", opacity:1, offset:.88 }, { transform:"translateX(920px)", opacity:0 }],
        { duration:1500, easing:"cubic-bezier(.45,0,.4,1)" });
    };
    const sx = OX + snvs[1].x, ex = OX + snvs[2].x, top = 26, bot = 540;
    const pane = (x0, x1, extra = "") => s("rect", { class:`ca-mask ca-pane ${extra}`, x:x0, y:top, width:x1 - x0, height:bot - top, fill:"#d0d7de", "fill-opacity":1, stroke:"var(--muted)", "stroke-width":2 });
    const panes = [pane(OX - 10, sx - 28), pane(sx + 28, ex - 28), pane(ex + 28, OX + 930)];
    const e410 = pane(ex - 29, ex + 29, "ca-e410");
    const covered = s("text", { class:"ca-alt-label", x:OX + 300, y:200, "text-anchor":"middle", "font-size":26, "font-weight":700, fill:"var(--ink)", "letter-spacing":".04em" }, "NOT READ BY THIS TEST");
    const winLabel = s("text", { class:"ca-alt-label", x:sx, y:14, "text-anchor":"middle", "font-size":21, "font-weight":700, fill:"var(--verm-ink)" }, "a test that reads only this SNV");
    const same = s("g", { class:"ca-alt-label" },
      s("rect", { x:OX + 180, y:350, width:240, height:64, rx:32, fill:"#fff", stroke:"var(--verm)", "stroke-width":3 }),
      s("text", { class:"ca-same-text", x:OX + 300, y:396, "text-anchor":"middle", "font-size":40, "font-weight":700, fill:"var(--verm-ink)" }, "*41 = *32 ?"));
    const kin = s("g", { class:"ca-alt-label ca-kin" },
      s("text", { x:OX + 300, y:470, "text-anchor":"middle", "font-size":22, fill:"var(--ink)" }, "the same SNV is also core in"),
      s("text", { x:OX + 300, y:504, "text-anchor":"middle", "font-size":24, "font-weight":700, "font-style":"italic", fill:"var(--verm-ink)", "font-family":"ui-monospace,Menlo,monospace" }, "*69 *91 *119 *123 *132 *138"));
    const pvid = s("text", { class:"ca-alt-label", x:0, y:rows[2].y + 68, "font-size":18, fill:"var(--muted)", "font-family":"ui-monospace,Menlo,monospace" },
      s("tspan", { x:0 }, "PV00141 →"), s("tspan", { x:0, dy:22 }, "PV00456"));
    const altLabel = s("text", { class:"ca-alt-label", x:OX + snvs[2].x, y:14, "text-anchor":"middle", "font-size":21, "font-weight":700, fill:"var(--blue-ink)" }, "only E410K tells them apart");
    const svg = s("svg", { viewBox:"0 0 1240 600", role:"img",
      "aria-label":"Three CYP2D6 core alleles drawn as nine exons with SNV lollipops. *2 carries g.2851C>T and g.4181G>C. *41 adds g.2989G>A, a splice defect in intron 6. *32 carries all four including g.3854G>A, E410K." },
      s("defs", {}, s("pattern", { id:"ca-hatch", width:14, height:14, patternUnits:"userSpaceOnUse", patternTransform:"rotate(45)" },
        s("rect", { width:14, height:14, fill:"#ffffffe0" }), s("path", { d:"M0 0v14", stroke:"#9aa4ad", "stroke-width":5 }))),
      ...Object.values(cols), altLabel,
      ...snvs.map((v, k) => s("text", { class:`ca-aa${k === 0 || k === 3 ? " ca-hide" : ""}`, x:OX + v.x + (k === 1 ? 40 : 0), y:k === 1 ? 600 : 578, "text-anchor":"middle", "font-size":19, fill:"var(--muted)", "font-family":"ui-monospace,Menlo,monospace" }, v.aa)),
      ...built.map(b => b.g), pvid, scan, ...panes, e410, covered, same, kin, winLabel);
    const select = id => Object.entries(cols).forEach(([k, c]) => c.classList.toggle("on", k === id));
    let last = -1;
    const paint = i => {
      if (i === 3 && last === 2) sweep();
      last = i;
      built.forEach((b, k) => b.g.classList.toggle("off", k > i && !(i >= 2 && k <= 2)));
      const r32 = built[2];
      r32.fog.classList.toggle("off", i !== 2);
      pops["*32:2989"].classList.toggle("off", i < 3);
      select(i === 0 ? "2851" : i === 2 ? null : "2989");
      panes.forEach(p => p.classList.toggle("on", i >= 4));
      e410.classList.toggle("on", i >= 4);
      e410.classList.toggle("open", i >= 5);
      winLabel.classList.toggle("on", i === 4);
      same.classList.toggle("on", i >= 4);
      svg.querySelectorAll(".ca-hide").forEach(t => t.classList.toggle("off", i >= 4));
      covered.classList.toggle("on", i >= 4);
      kin.classList.toggle("on", i >= 5);
      pvid.classList.toggle("on", i >= 3);
      cols["3854"].classList.toggle("alt", i >= 5);
      altLabel.classList.toggle("on", i >= 5);
    };
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Figure 4 · core alleles", "Read one SNV and *32 passes for *41.",
        "Look through the splice SNV's window alone and the two alleles match."),
      h("div", { class:"ca-body" }, svg),
      cypFoot(h, "Schematic exons, not to scale · Figure 4B–C · core-allele text"));
    return { group:"calling", el,
      ...stepper(5, { el, onStep:paint,
        describe:[
          "*41 appears with the same two SNVs plus a vermillion splice-defect lollipop in intron 6.",
          "*32 appears with hatched, unread introns; it shows g.2851, g.3854 and g.4181 only.",
          "A full-length read sweeps along *32; the hatching clears, g.2989G>A drops onto *32 too, its PharmVar ID changes from PV00141 to PV00456, and the g.2989 column highlights both *41 and *32.",
          "An opaque grey cover marked “not read by this test” shuts over the alleles, leaving one window on the splice SNV: through it, *41 and *32 look identical.",
          "A second window opens in the cover on E410K, marked in blue: the only SNV that tells *41 from *32, which this test never reads. Inside the cover, six more alleles that share the splice SNV as a core SNV appear: *69, *91, *119, *123, *132 and *138.",
        ] }),
      notes:"What: Three core alleles share SNVs. *2 has R296C and S486T; *41 adds the intron-6 splice defect g.2989G>A; *32 also carries E410K.\nWhy: *32 was first defined from exon sequencing only. A full-length submission found g.2989G>A on it too, so a test that reads g.2989G>A without g.3854G>A could call *41 when the allele is *32. Whether E410K changes function further is unknown.\nWhen: Pause on the single window and ask the room which allele they are looking at.",
    };
  },
});
