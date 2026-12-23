window.CracktroDeck.slide({
  id:"copy-number",
  experience:{ soundtrack:{
    partials:{ instrument:"pad", notes:[62, 69], gain:.006, cutoff:1400 },
    copies:{ instrument:"glass", notes:[74, 81], gain:.007, cutoff:2400, cue:{ step:2 } },
  } },
  scope:true,
  css:`
    .cn-body { display:grid; min-height:0; align-items:center; }
    .cn-body svg { display:block; width:100%; height:100%; max-height:660px; overflow:visible; }
    .cn-body text { font-family:Helvetica,Arial,sans-serif; }
    .cn-body .mono { font-family:ui-monospace,Menlo,monospace; }
    .cn-fade, .cn-wait, .cn-lift, .cn-ghost, .cn-dup, .cn-unit { transform-box:fill-box; }
    .cn-fade { opacity:0; transform:translateY(14px); transition:opacity .45s ease, transform .55s cubic-bezier(.3,1.2,.5,1); }
    .cn-wait { opacity:1; transition:opacity .3s ease; }
    .cn-lift { transition:opacity .5s ease .25s, transform .7s cubic-bezier(.4,0,.2,1) .25s; }
    .cn-ghost { opacity:0; transition:opacity .4s ease .6s; }
    .cn-dup { opacity:0; transform:translateX(160px); transition:opacity .4s ease .35s, transform .75s cubic-bezier(.3,1.3,.5,1) .35s; }
    .cn-unit { transform-origin:left center; transform:scaleX(.0001); transition:transform .6s cubic-bezier(.4,0,.2,1); }
    .cn-s1 .cn-row-b .cn-fade, .cn-s2 .cn-row-c .cn-fade, .cn-s3 .cn-row-d .cn-fade { opacity:1; transform:none; }
    .cn-s1 .cn-row-b .cn-wait, .cn-s2 .cn-row-c .cn-wait { opacity:0; }
    .cn-s1 .cn-lift { opacity:0; transform:translateY(-46px) rotate(-6deg); }
    .cn-s1 .cn-ghost { opacity:1; }
    .cn-s1 .cn-dup { opacity:1; transform:none; }
    .cn-s2 .cn-unit { transform:none; }
    .cn-row-c .cn-fade { transition-delay:.35s; }
    .cn-row-c .cn-unit.u1 { transition-delay:.15s; } .cn-row-c .cn-unit.u2 { transition-delay:.3s; }
  `,
  build({ h, s, stepper, cypHead, cypFoot }) {
    const W = 430, COLS = [330, 800, 1270];
    const cases = [
      { title:"Sample A", copies:1, count:"1 copy · *5 deletion", geno:"*1/*5", code:"im", name:"Intermediate" },
      { title:"Sample B", copies:2, count:"2 copies", geno:"*1/*1", code:"nm", name:"Normal" },
      { title:"Sample C", copies:3, count:"3 copies · duplication", geno:"*1×2/*1", code:"um", name:"Ultrarapid" },
    ];
    const t = (x, y, text, a = {}) => s("text", { x, y, "font-size":24, fill:"var(--ink)", ...a }, text);
    const band = (y, hgt, tint) => s("rect", { x:0, y, width:1712, height:hgt, rx:10, fill:tint ? "var(--tint)" : "none" });
    const rowLabel = (y, n, title, sub) => s("g", {},
      s("circle", { cx:22, cy:y - 9, r:20, fill:"var(--ink)" }),
      t(22, y - 1, n, { "text-anchor":"middle", "font-size":24, "font-weight":700, fill:"#fff" }),
      t(54, y, title, { "font-size":27, "font-weight":700 }),
      t(54, y + 30, sub, { "font-size":21, fill:"var(--muted)" }));
    const d6 = (x, y, cls = "") => s("g", { class:cls },
      s("rect", { x, y:y - 22, width:92, height:44, rx:6, fill:"var(--blue)", stroke:"var(--blue-ink)", "stroke-width":3 }),
      t(x + 46, y + 8, "2D6", { "text-anchor":"middle", "font-size":22, "font-weight":700, fill:"#fff" }));
    const d7 = (x, y) => s("g", {},
      s("rect", { x, y:y - 22, width:92, height:44, rx:6, fill:"var(--paper)", stroke:"var(--muted)", "stroke-width":3, "stroke-dasharray":"7 5" }),
      t(x + 46, y + 8, "2D7", { "text-anchor":"middle", "font-size":22, "font-weight":700, fill:"var(--muted)" }));
    const track = (x, y, label) => s("g", {},
      t(x, y + 8, label, { class:"mono", "font-size":20, fill:"var(--muted)" }),
      s("path", { d:`M${x + 62} ${y}H${x + W - 8}`, stroke:"var(--ink)", "stroke-width":3 }));

    const column = ({ title, copies, count, geno, code, name }, x) => {
      const ink = `var(--${{ im:"orange", nm:"blue", um:"purple" }[code]}-ink)`;
      const genes = [d6(x + 190, 214), d7(x + 316, 214), d7(x + 316, 292)];
      if (copies === 1) genes.push(d6(x + 190, 292, "cn-lift"), s("g", { class:"cn-ghost" },
        s("rect", { x:x + 190, y:270, width:92, height:44, rx:6, fill:"var(--paper)", stroke:"var(--orange-ink)", "stroke-width":3, "stroke-dasharray":"6 6" }),
        t(x + 236, 300, "*5", { "text-anchor":"middle", "font-size":22, "font-weight":700, fill:"var(--orange-ink)" }),
        t(x + 126, 282, "deleted", { "text-anchor":"middle", "font-size":20, "font-weight":700, fill:"var(--orange-ink)" })));
      else genes.push(d6(x + 190, 292));
      if (copies === 3) genes.push(s("g", { class:"cn-dup" }, d6(x + 86, 214),
        s("rect", { x:x + 80, y:186, width:104, height:56, rx:9, fill:"none", stroke:"var(--purple-ink)", "stroke-width":4 }),
        t(x + 132, 178, "extra copy", { "text-anchor":"middle", "font-size":20, "font-weight":700, fill:"var(--purple-ink)" })));
      const units = [0, 1, 2].slice(0, copies).map(j => s("g", { class:`cn-unit u${j}` },
        s("rect", { x:x + j * 104, y:446, width:98, height:44, rx:6, fill:"#d6e8f5", stroke:"var(--blue-ink)", "stroke-width":3 }),
        t(x + j * 104 + 49, 476, "+1", { "text-anchor":"middle", "font-size":24, "font-weight":700, fill:"var(--blue-ink)" })));
      if (copies === 1) units.push(s("g", { class:"cn-unit u1" },
        s("rect", { x:x + 104, y:446, width:98, height:44, rx:6, fill:"none", stroke:"var(--orange-ink)", "stroke-width":3, "stroke-dasharray":"6 6" }),
        t(x + 153, 476, "*5", { "text-anchor":"middle", "font-size":22, "font-weight":700, fill:"var(--orange-ink)" })));
      const pending = (y, text) => s("g", { class:"cn-wait" },
        s("rect", { x, y:y - 34, width:W - 20, height:50, rx:8, fill:"none", stroke:"var(--rule)", "stroke-width":3, "stroke-dasharray":"8 7" }),
        t(x + (W - 20) / 2, y, text, { "text-anchor":"middle", "font-size":22, fill:"var(--muted)" }));
      return {
        head:s("g", {},
          t(x, 40, title, { "font-size":30, "font-weight":700 })),
        a:t(x, 128, "*1/*1", { class:"mono", "font-size":40, "font-weight":700, fill:"var(--muted)" }),
        b:[pending(262, "copies not yet counted"), s("g", { class:"cn-fade" },
          track(x, 214, "chr 1"), track(x, 292, "chr 2"), ...genes,
          t(x, 350, count, { "font-size":26, "font-weight":700, fill:copies === 2 ? "var(--ink)" : ink }))],
        c:[pending(470, "call waits for the count"), s("g", {},
          s("g", { class:"cn-fade" }, t(x, 424, geno, { class:"mono", "font-size":32, "font-weight":700 }),
            t(x + Math.max(copies, 2) * 104 + 6, 478, `AS ${copies}`, { class:"mono", "font-size":30, "font-weight":700 }),
            s("rect", { x:x + W - 190, y:394, width:170, height:40, rx:6, fill:ink }),
            t(x + W - 105, 422, name, { "text-anchor":"middle", "font-size":24, "font-weight":700, fill:"#fff" })),
          ...units)],
      };
    };
    const cols = cases.map((c, i) => column(c, COLS[i]));
    const limits = [
      ["SNV test alone", "can’t see deletions or duplications"],
      ["CYP2D7 look-alike", "similar enough to be co-amplified"],
      ["Hybrids such as *13", "can’t be listed as simple SNVs"],
    ];
    const svg = s("svg", { viewBox:"0 0 1712 650", role:"img",
      "aria-label":"Three samples side by side, each with the same SNV result *1/*1. Row 1, the SNV test, reads *1/*1 in all three. Row 2, the copy-number test, counts CYP2D6 genes on two chromosome tracks next to the look-alike CYP2D7: sample A has one copy because chromosome 2's gene is a *5 deletion, sample B has two copies, sample C has three because of an extra copy. Row 3, the combined call, stacks one +1 activity-score unit per working *1 copy: *1/*5, AS 1, intermediate; *1/*1, AS 2, normal; *1×2/*1, AS 3, ultrarapid. A limits box, applying to every sample, notes that an SNV test alone can't see deletions or duplications, CYP2D7 is similar enough to be co-amplified, and hybrids such as *13 can't be listed as simple SNVs." },
      band(66, 88, true), band(162, 204, false), band(374, 136, true),
      ...cols.map(c => c.head),
      s("g", { class:"cn-row-a" }, rowLabel(108, "1", "SNV test", "reads the sequence"), ...cols.map(c => c.a)),
      s("g", { class:"cn-row-b" }, rowLabel(226, "2", "Copy-number test", "counts CYP2D6 genes"), ...cols.flatMap(c => c.b)),
      s("g", { class:"cn-row-c" }, rowLabel(424, "3", "Combined call", "+1 per working *1 copy"), ...cols.flatMap(c => c.c)),
      s("g", { class:"cn-row-d" },
        s("g", { class:"cn-fade" },
          s("path", { d:"M0 538H1712", stroke:"var(--rule)", "stroke-width":2 }),
          t(0, 590, "Limits", { "font-size":27, "font-weight":700, fill:"var(--verm-ink)" }),
          t(0, 620, "apply to every sample", { "font-size":21, fill:"var(--muted)" }),
          s("rect", { x:COLS[0], y:554, width:COLS[2] + W - 20 - COLS[0], height:88, rx:8, fill:"none", stroke:"var(--verm-ink)", "stroke-width":2.5, "stroke-dasharray":"8 6" }),
          ...[1, 2].map(i => s("path", { d:`M${COLS[i] - 25} 570V626`, stroke:"var(--rule)", "stroke-width":2 })),
          ...limits.map(([head, body], i) => s("g", {},
            t(COLS[i] + 18, 590, head, { "font-size":24, "font-weight":700, fill:"var(--verm-ink)" }),
            t(COLS[i] + 18, 624, body, { "font-size":22 }))))));
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Figures 1 and 5A · structural variants", "Same SNV result, three different calls.",
        "Each numbered row is one test’s contribution. Read each sample top to bottom."),
      h("div", { class:"cn-body" }, svg),
      cypFoot(h, "Schematic, not to scale · redrawn from Figures 1 and 5A"));
    const nav = stepper(3, { el, onStep(i) { [1, 2, 3].forEach(k => svg.classList.toggle(`cn-s${k}`, i >= k)); },
      describe:[
        "Row 2 fills in: the copy-number test counts CYP2D6 genes. In sample A chromosome 2's gene lifts away and a dashed *5 outline reads “deleted” (1 copy); sample B keeps 2 copies; in sample C an outlined “extra copy” slides onto chromosome 1 (3 copies).",
        "Row 3 fills in: one +1 activity-score unit grows per working *1 copy (sample A shows an empty dashed slot for the deleted copy), and each column is labelled *1/*5 · AS 1 · Intermediate, *1/*1 · AS 2 · Normal and *1×2/*1 · AS 3 · Ultrarapid.",
        "A limits box spanning all three samples appears: SNV test alone can’t see deletions or duplications; CYP2D7 look-alike, similar enough to be co-amplified; hybrids such as *13 can’t be listed as simple SNVs.",
      ] });
    return { group:"score", el, ...nav,
      notes:"What: Three samples share one SNV result, *1/*1. Only the copy-number test separates them: one copy is a *5 deletion (AS 1, intermediate), two is normal (AS 2), three is a duplication (AS 3, ultrarapid).\nWhy: Figure 1 shows deletions, duplications and CYP2D6–CYP2D7 hybrids. CYP2D7 sits next door and looks alike, so it can be co-amplified by mistake, and hybrids such as *13 can't be listed as simple SNVs.\nWhen: Step down the rows: SNV test, copy count, combined call, then the limits.",
    };
  },
});
