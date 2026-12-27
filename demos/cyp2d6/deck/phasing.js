window.CracktroDeck.slide({
  id:"phasing",
  graph:{ soundtrack:{
    bed:{ instrument:"pad", notes:[50, 57], gain:.01, cutoff:760 },
    copyA:{ instrument:"glass", motif:"footnote", everyBars:2, pan:-.5, gain:.009, cutoff:2200 },
    copyB:{ instrument:"glass", motif:"cis", everyBars:3, transpose:-12, pan:.5, gain:.009, cutoff:2200 },
  } },
  scope:true,
  css:`
    .ph-body { align-self:center; }
    .ph-body svg { width:100%; height:auto; max-height:520px; overflow:visible; }
    .ph-res { --cr-tween:opacity .5s .9s; }
    .ph-res.off { opacity:0; transition-delay:0s; }
    .ph-q { --cr-tween:opacity .35s; }
    .ph-q.off { opacity:0; }
    .ph-hit { transform-box:fill-box; transform-origin:center; animation: ph-hit .45s cubic-bezier(.3,1.6,.5,1) backwards paused; }
    @keyframes ph-hit { from { transform:scale(0); } }
    .cr-still .ph-hit, .motion-off .ph-hit { animation:none; }
  `,
  build({ h, s, stepper, preview, cypHead, cypFoot, cypGlide, sample }) {
    const L = 120, R = 800, YA = 130, YB = 270, NX = 690;
    const marks = [240, 380, 530];
    const mono = { "font-family":"ui-monospace,Menlo,monospace", "font-weight":700 };
    const still = () => el.closest(".cr-still, .motion-off") || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const panel = (dx, place, title, geno, line) => {
      const y = place === "cis" ? YA : YB;
      const bar = (yy, label) => s("g", {},
        s("text", { x:0, y:yy + 8, "font-size":24, fill:"var(--muted)", ...mono }, label),
        s("rect", { x:L, y:yy - 26, width:R - L, height:52, rx:26, fill:"var(--gene)", stroke:"var(--sci-axis,#333)", "stroke-width":2 }));
      const read = s("path", { d:`M${L + 8} ${y}H${R - 8}`, stroke:"var(--blue)", "stroke-opacity":.45, "stroke-width":32, "stroke-linecap":"round", pathLength:1, "stroke-dasharray":"1 1", "stroke-dashoffset":1 });
      const novel = s("g", {},
        s("rect", { x:-11, y:-48, width:22, height:96, rx:6, fill:"var(--purple)", stroke:"var(--purple-ink)", "stroke-width":3 }),
        s("text", { x:18, y:-34, "font-size":22, fill:"var(--purple-ink)", "font-weight":700 }, "new"));
      const q = s("text", { class:"ph-q", x:NX + 60, y:(YA + YB) / 2 + 22, "font-size":64, fill:"var(--purple-ink)", ...mono }, "?");
      const hits = s("g", { "aria-hidden":"true" });
      const res = s("g", { class:"ph-res off" },
        s("text", { x:L, y:y + 64, "font-size":22, "font-weight":700, fill:"var(--blue-ink)" }, place === "cis" ? "one long read carries all four SNVs" : "one long read: the novel SNV alone"),
        s("text", { x:L, y:410, "font-size":52, fill:"var(--ink)", ...mono }, geno),
        s("text", { x:L, y:456, "font-size":26, fill:"var(--muted)" }, line));
      const g = s("g", { transform:`translate(${dx} 0)` },
        s("text", { x:L, y:24, "font-size":32, "font-weight":700, fill:"var(--ink)" }, title),
        bar(YA, "Copy A"), bar(YB, "Copy B"),
        s("text", { x:385, y:YA - 56, "text-anchor":"middle", "font-size":22, fill:"var(--verm-ink)", "font-weight":700 }, "the three *4 SNVs"),
        ...marks.map(x => s("rect", { x:x - 9, y:YA - 44, width:18, height:88, rx:5, fill:"var(--verm)" })),
        read, novel, hits, q, res);
      const show = on => {
        cypGlide(novel, `translate(${NX}px, ${on ? y : (YA + YB) / 2}px)`, 850, "cubic-bezier(.4,1.35,.5,1)");
        q.classList.toggle("off", on);
        res.classList.toggle("off", !on);
        read.setAttribute("stroke-dashoffset", on ? 0 : 1);
        hits.replaceChildren(...(on ? (place === "cis" ? [...marks, NX] : [NX]) : []).map((x, n) =>
          s("circle", { class:"ph-hit", cx:x, cy:y, r:16, fill:"#fff", stroke:"var(--blue-ink)", "stroke-width":5, style:`animation-delay:${700 + n * 220}ms` })));
        if (on && !still()) sample(read, [{ strokeDashoffset:1 }, { strokeDashoffset:0 }], { duration:1100, delay:400, easing:"cubic-bezier(.5,0,.3,1)", fill:"backwards" });
      };
      return { g, show };
    };
    const cis = panel(0, "cis", "If it sits in cis", "*4.x / *1", "a *4 suballele · AS 0 + 1 = 1");
    const trans = panel(920, "trans", "If it sits in trans", "*4 / new", "a new haplotype · AS 0 + ?");
    const svg = s("svg", { viewBox:"0 0 1720 470", role:"img",
      "aria-label":"Two side-by-side scenarios for the same sample. Copy A carries the three SNVs that define *4; a purple novel SNV sits either on copy A (cis, a *4 suballele, activity score 1) or on copy B (trans, a new haplotype of unknown function). In each, one long read spans the copy that carries it." },
      s("text", { x:880, y:(YA + YB) / 2 + 8, "text-anchor":"middle", "font-size":28, fill:"var(--muted)", "font-weight":700 }, "or"),
      cis.g, trans.g);
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Figure 5 · phasing", "Only phasing tells *4 from a new allele.",
        "Short reads see four heterozygous SNVs, but not which copy holds the new one."),
      h("div", { class:"ph-body" }, preview(svg, "visual")),
      cypFoot(h, "Illustrative sample · the review requires experimental phasing for new allele definitions · Figure 5C"));
    const nav = stepper(2, { el,
      onStep(i) { cis.show(i >= 1); trans.show(i >= 2); },
      describe:[
        "Left scenario: the purple SNV drops onto copy A, and a broad long read sweeps along it, ringing all four SNVs it carries: in cis, a *4 suballele, activity score 1.",
        "Right scenario, kept beside it: the SNV drops onto copy B, and the long read rings the novel SNV alone: in trans, a new haplotype of unknown function.",
      ] });
    return { group:"naming", el, ...nav,
      notes:"What: An illustrative sample is heterozygous for the three SNVs that define *4 and for one novel SNV. Short-read genotypes can't say whether the novel SNV is in cis (same copy) or in trans (other copy), so the slide shows both outcomes side by side.\nWhy: In cis, PharmVar's rules make it a *4 suballele with no function, because anything carrying *4's splice defect stays *4. In trans, it is a new haplotype on the other copy, and its function is unknown. Figure 5 shows inheritance, allele-specific long-range PCR and single-molecule sequencing as ways to decide.\nWhen: Pause on the two outcomes and ask what the report would say in each case.",
    };
  },
});
