window.CracktroDeck.slide({
  id:"phasing",
  scope:true,
  css:`
    .ph-body { align-self:center; display:grid; grid-template-columns:1fr 470px; gap:48px; align-items:center; }
    .ph-body svg { width:100%; height:590px; overflow:visible; }
    .ph-chrom { transition:opacity .4s; }
    .ph-q { transition:opacity .35s; }
    .ph-q.off, .ph-chrom.off { opacity:0; }
    .ph-method { transition:opacity .4s, transform .5s cubic-bezier(.3,1.4,.5,1); }
    .ph-method.off { opacity:0; transform:translateY(30px); }
    .ph-method:not(.off) { animation:ph-rise .6s cubic-bezier(.3,1.4,.5,1) both; }
    @keyframes ph-rise { from { opacity:0; transform:translateY(30px); } to { opacity:1; transform:none; } }
    .ph-side { display:grid; gap:16px; }
    .ph-side .lab { font:700 21px/1.2 ui-monospace,Menlo,monospace; color:var(--muted); letter-spacing:.06em; text-transform:uppercase; }
    .ph-geno { font:700 54px/1 ui-monospace,Menlo,monospace; }
    .ph-as { font-size:30px; }
    .ph-why { font-size:25px; color:var(--muted); min-height:100px; }
    .ph-toggle { display:flex; gap:12px; }
    .ph-read-label { transition:opacity .4s; }
    .ph-read-label.off { opacity:0; }
  `,
  build({ h, s, stepper, cypHead, cypFoot, cypGlide }) {
    const L = 140, R = 1060, YA = 150, YB = 330;
    const marks = [300, 520, 760];
    const chrom = (y, label) => s("g", {},
      s("text", { x:0, y:y + 9, "font-size":24, "font-weight":700, fill:"var(--muted)", "font-family":"ui-monospace,Menlo,monospace" }, label),
      s("rect", { x:L, y:y - 20, width:R - L, height:40, rx:20, fill:"var(--gene)", stroke:"var(--sci-axis,#333)", "stroke-width":2 }));
    const snv = (x, y, color) => s("rect", { x:x - 7, y:y - 34, width:14, height:68, rx:4, fill:color });
    const novel = s("g", { class:"ph-novel" },
      s("rect", { x:-9, y:-40, width:18, height:80, rx:5, fill:"var(--purple)", stroke:"var(--purple-ink)", "stroke-width":3 }),
      s("text", { x:0, y:-52, "text-anchor":"middle", "font-size":24, "font-weight":700, fill:"var(--purple-ink)" }, "novel SNV"));
    const q = s("g", { class:"ph-q" },
      s("text", { x:1010, y:YA + (YB - YA) / 2 + 34, "text-anchor":"middle", "font-size":96, "font-weight":700, fill:"var(--purple-ink)" }, "?"));
    const method = (x, title, sub, icon) => s("g", { class:"ph-method off", style:`animation-delay:${((x - 100) / 325 * .12).toFixed(2)}s` },
      s("rect", { x, y:458, width:310, height:120, rx:14, fill:"#fff", stroke:"var(--blue)", "stroke-width":3 }),
      s("g", { transform:`translate(${x + 20} 480)` }, icon),
      s("text", { x:x + 104, y:508, "font-size":23, "font-weight":700, fill:"var(--ink)" }, title),
      s("text", { x:x + 104, y:540, "font-size":20, fill:"var(--muted)" }, sub));
    const icons = {
      ped:s("g", { stroke:"var(--blue-ink)", "stroke-width":3, fill:"none" },
        s("rect", { x:0, y:0, width:24, height:24 }), s("circle", { cx:56, cy:12, r:12 }), s("path", { d:"M24 12h20M34 12v30" }), s("circle", { cx:34, cy:58, r:12, fill:"var(--purple)" })),
      pcr:s("g", { stroke:"var(--blue-ink)", "stroke-width":3, fill:"none" },
        s("path", { d:"M0 20h66M0 50h66" }), s("path", { d:"M0 14l14 6-14 6", fill:"var(--blue-ink)" }), s("path", { d:"M66 14l-14 6 14 6", fill:"var(--blue-ink)" }), s("path", { d:"M0 50h66", stroke:"#c8c8c8" })),
      lr:s("g", { stroke:"var(--blue-ink)", "stroke-width":6, fill:"none", "stroke-linecap":"round" },
        s("path", { d:"M0 18h70" }), s("path", { d:"M0 44h70", stroke:"var(--purple)" })),
    };
    const methods = [
      method(100, "Pedigree", "parents show it", icons.ped),
      method(425, "Long-range PCR", "one copy at a time", icons.pcr),
      method(750, "Long reads", "SMRT, Nanopore", icons.lr),
    ];
    const chroms = s("g", { class:"ph-chrom" }, chrom(YA, "Copy A"), chrom(YB, "Copy B"),
      ...marks.map(x => snv(x, YA, "var(--verm)")),
      s("text", { x:530, y:YA - 50, "text-anchor":"middle", "font-size":22, fill:"var(--verm-ink)", "font-weight":700 }, "the three SNVs that define *4"));
    const read = s("path", { d:`M${L + 10} ${YB + 46}H${R - 10}`, stroke:"var(--blue-ink)", "stroke-width":10, "stroke-linecap":"round", pathLength:1, "stroke-dasharray":"1 1", "stroke-dashoffset":1 });
    const readLabel = s("text", { class:"ph-read-label off", x:L + 10, y:YB + 88, "font-size":23, "font-weight":700, fill:"var(--blue-ink)" }, "one long read: novel SNV, none of the *4 SNVs → trans");
    const drawRead = on => {
      const to = on ? 0 : 1, from = read.getAttribute("stroke-dashoffset");
      read.setAttribute("stroke-dashoffset", to);
      readLabel.classList.toggle("off", !on);
      if (String(from) === String(to) || el.closest(".cr-still, .motion-off") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      read.animate([{ strokeDashoffset:from }, { strokeDashoffset:to }], { duration:on ? 1100 : 300, easing:"cubic-bezier(.5,0,.3,1)" });
    };
    const svg = s("svg", { viewBox:"0 0 1080 590", role:"img",
      "aria-label":"Two copies of CYP2D6. Copy A carries the three SNVs that define *4. A purple novel SNV could sit on copy A (cis) or copy B (trans). Below, three ways to tell: pedigree, allele-specific PCR and long-read sequencing." },
      chroms, read, readLabel, s("g", { class:"ph-novel-wrap" }, novel), q, ...methods);
    const geno = h("p", { class:"ph-geno" }), as = h("p", { class:"ph-as" }), why = h("p", { class:"ph-why" });
    const btns = ["In cis (copy A)", "In trans (copy B)"].map(t => h("button", { type:"button", class:"cyp-btn", "aria-pressed":"false" }, t));
    const place = p => {
      const y = p === "cis" ? YA : p === "trans" ? YB : (YA + YB) / 2;
      cypGlide(novel, `translate(930px, ${y}px)`, 850, "cubic-bezier(.4,1.35,.5,1)");
      q.classList.toggle("off", !!p);
      btns.forEach((b, j) => b.setAttribute("aria-pressed", String((j ? "trans" : "cis") === p)));
      if (!p) { geno.textContent = "*4 / ?"; as.textContent = "Activity score: unknown"; why.textContent = "Short reads say each SNV is heterozygous. They don't say which copy carries the novel one."; }
      if (p === "cis") { geno.textContent = "*4.x / *1"; as.textContent = "Activity score 0 + 1 = 1"; why.textContent = "Same copy as the *4 splice defect: a new *4 suballele. Still no function."; }
      if (p === "trans") { geno.textContent = "*4 / new"; as.textContent = "Activity score 0 + ?"; why.textContent = "On the other copy: a new haplotype. Its function is unknown until someone measures it."; }
    };
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Figure 5 · phasing", "Same four SNVs: still *4, or a brand-new allele.",
        "Short reads see four heterozygous SNVs. Which copy holds the new one decides the call."),
      h("div", { class:"ph-body" }, svg,
        h("div", { class:"ph-side" }, h("p", { class:"lab" }, "Try both placements"),
          h("div", { class:"ph-toggle", role:"group", "aria-label":"Novel SNV placement" }, ...btns),
          h("div", { role:"status" }, geno, as), why)),
      cypFoot(h, "Illustrative sample · the review requires experimental phasing for new allele definitions · Figure 5C"));
    const nav = stepper(3, { el,
      onStep(i) {
        place(i === 0 ? null : i === 1 ? "cis" : "trans");
        methods.forEach(m => m.classList.toggle("off", i < 3));
        drawRead(i === 3);
      },
      describe:[
        "The purple SNV drops onto copy A beside the *4 SNVs: a *4 suballele, activity score 1.",
        "The purple SNV moves to copy B: a new haplotype of unknown function, so the score can't be completed.",
        "A long read draws along copy B: it carries the novel SNV but none of the *4 SNVs, so the variant is in trans. Pedigree, long-range PCR and long reads can each settle it.",
      ] });
    btns.forEach((b, j) => b.addEventListener("click", () => place(j ? "trans" : "cis")));
    return { group:"naming", el, ...nav,
      notes:"What: An illustrative sample is heterozygous for the three SNVs that define *4 and for one novel SNV. Short-read genotypes can't say whether the novel SNV is in cis (same copy) or in trans (other copy).\nWhy: In cis, PharmVar's rules make it a *4 suballele with no function, because anything carrying *4's splice defect stays *4. In trans, it is a new haplotype on the other copy, and its function is unknown. Figure 5 shows inheritance, allele-specific long-range PCR and single-molecule sequencing as ways to decide.\nWhen: Toggle cis and trans, and ask what the report would say in each case.",
    };
  },
});
