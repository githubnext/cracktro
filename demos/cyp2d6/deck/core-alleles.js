window.CracktroDeck.slide({
  id:"core-alleles",
  scope:true,
  css:`
    .ca-body { align-self:center; display:grid; grid-template-columns:1fr 380px; gap:44px; align-items:center; }
    .ca-body svg { width:100%; height:600px; overflow:visible; }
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
    .ca-badge { transition:stroke .4s; }
    .ca-side { display:grid; gap:14px; }
    .ca-side .lab { font:700 21px/1.2 ui-monospace,Menlo,monospace; color:var(--muted); letter-spacing:.06em; text-transform:uppercase; }
    .ca-snvs { display:grid; gap:8px; }
    .ca-snvs button { text-align:left; font-family:ui-monospace,Menlo,monospace; font-size:23px; }
    .ca-out { min-height:150px; padding:16px 20px; border-left:8px solid var(--verm); background:var(--tint); font-size:26px; }
    .ca-out b { font-style:italic; }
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
      const badge = s("rect", { class:"ca-badge", x:OX + 940, y:r.y - 24, width:86, height:48, rx:8, fill:"#fff", stroke:"var(--blue-ink)", "stroke-width":3 });
      const badgeText = s("text", { x:OX + 983, y:r.y + 9, "text-anchor":"middle", "font-size":24, "font-weight":700, fill:"var(--blue-ink)" }, "Def");
      const g = s("g", { class:"ca-row" },
        s("text", { x:0, y:r.y + 4, "font-size":50, "font-weight":700, "font-style":"italic", fill:"var(--ink)" }, r.name),
        s("text", { x:0, y:r.y + 40, "font-size":22, fill:"var(--muted)" }, r.fn),
        s("path", { d:`M${OX} ${r.y}H${OX + 920}`, stroke:"var(--ink)", "stroke-width":3 }),
        ...exonX.map(x => s("rect", { x:OX + x, y:r.y - 20, width:exonW, height:40, rx:4, fill:"var(--gene)", stroke:"var(--sci-axis,#333)", "stroke-width":2 })),
        ...items, fog, badge, badgeText);
      return { ...r, g, fog, badge, badgeText };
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
    const altLabel = s("text", { class:"ca-alt-label", x:OX + snvs[2].x, y:14, "text-anchor":"middle", "font-size":21, "font-weight":700, fill:"var(--blue-ink)" }, "only E410K tells them apart");
    const svg = s("svg", { viewBox:"0 0 1240 600", role:"img",
      "aria-label":"Three CYP2D6 core alleles drawn as nine exons with SNV lollipops. *2 carries g.2851C>T and g.4181G>C. *41 adds g.2989G>A, a splice defect in intron 6. *32 carries all four including g.3854G>A, E410K." },
      s("defs", {}, s("pattern", { id:"ca-hatch", width:14, height:14, patternUnits:"userSpaceOnUse", patternTransform:"rotate(45)" },
        s("rect", { width:14, height:14, fill:"#ffffffe0" }), s("path", { d:"M0 0v14", stroke:"#9aa4ad", "stroke-width":5 }))),
      ...Object.values(cols), altLabel,
      ...snvs.map((v, k) => s("text", { x:OX + v.x + (k === 1 ? 40 : 0), y:k === 1 ? 600 : 578, "text-anchor":"middle", "font-size":19, fill:"var(--muted)", "font-family":"ui-monospace,Menlo,monospace" }, v.aa)),
      ...built.map(b => b.g), scan);
    const out = h("p", { class:"ca-out", role:"status" });
    const btns = snvs.map(v => h("button", { type:"button", class:"cyp-btn", "aria-pressed":"false" }, `${v.label} · ${v.aa}`));
    let fogged = false;
    const select = id => {
      btns.forEach((b, j) => b.setAttribute("aria-pressed", String(snvs[j].id === id)));
      Object.entries(cols).forEach(([k, c]) => c.classList.toggle("on", k === id));
      if (!id) return;
      const carriers = built.filter(b => b.has.includes(id) && !(fogged && b.late === id)).map(b => b.name);
      out.replaceChildren(`${snvs.find(v => v.id === id).label} is on `, ...carriers.flatMap((n, i) => [i ? (i === carriers.length - 1 ? " and " : ", ") : "", h("b", {}, n)]), ".");
    };
    let last = -1;
    const paint = i => {
      if (i === 3 && last === 2) sweep();
      last = i;
      built.forEach((b, k) => b.g.classList.toggle("off", k > i && !(i >= 2 && k <= 2)));
      fogged = i === 2;
      const r32 = built[2];
      r32.fog.classList.toggle("off", i !== 2);
      pops["*32:2989"].classList.toggle("off", i < 3);
      r32.badge.style.stroke = r32.badgeText.style.fill = i >= 3 ? "var(--blue-ink)" : "var(--orange-ink)";
      r32.badgeText.textContent = i >= 3 ? "Def" : "Lim";
      if (i === 0) { select("2851"); out.replaceChildren("Core *2 = two amino-acid changes, shared by every *2 suballele."); }
      if (i === 1) { select("2989"); out.replaceChildren("*41 adds an intron-6 splice defect, g.2989G>A. That SNV is what lowers function."); }
      if (i === 2) { select(null); out.replaceChildren("*32 was first defined from exons only. The introns were never read, so its evidence level is Lim(ited)."); }
      cols["3854"].classList.toggle("alt", i === 3);
      altLabel.classList.toggle("on", i === 3);
      if (i === 3) { select("2989"); out.replaceChildren("A full-length sequence found g.2989G>A on *32 as well. A test that reads only this SNV can't tell ", h("b", {}, "*41"), " from ", h("b", {}, "*32"), " unless it also tests g.3854G>A."); }
    };
    btns.forEach((b, j) => b.addEventListener("click", () => select(snvs[j].id)));
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Figure 4 · core alleles", "One splice SNV can’t tell *41 from *32.",
        "A test that reads only the splice SNV sees the same thing on both."),
      h("div", { class:"ca-body" }, svg,
        h("div", { class:"ca-side" }, h("p", { class:"lab" }, "Compare view · pick an SNV"),
          h("div", { class:"ca-snvs", role:"group", "aria-label":"Core SNVs" }, ...btns), out)),
      cypFoot(h, "Schematic exons, not to scale · Lim / Def = PharmVar evidence level · Figure 4B–C"));
    return { group:"calling", el,
      ...stepper(3, { el, onStep:paint,
        describe:[
          "*41 appears with the same two SNVs plus a vermillion splice-defect lollipop in intron 6.",
          "*32 appears with hatched, unread introns and a Lim badge; it shows g.2851, g.3854 and g.4181 only.",
          "A full-length read sweeps along *32; the hatching clears, g.2989G>A drops onto *32 too, the badge turns Def, and the g.2989 column highlights both *41 and *32, while a blue column marks E410K as the only SNV that tells them apart.",
        ] }),
      notes:"What: Three core alleles share SNVs. *2 has R296C and S486T; *41 adds the intron-6 splice defect g.2989G>A; *32 also carries E410K.\nWhy: *32 was first defined from exon sequencing only. A full-length submission found g.2989G>A on it too, so a test that reads g.2989G>A without g.3854G>A could call *41 when the allele is *32. Whether E410K changes function further is unknown.\nWhen: Use the compare buttons to ask which alleles carry each SNV.",
    };
  },
});
