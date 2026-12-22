window.CracktroDeck.slide({
  id:"activity-score",
  scope:true,
  css:`
    .as-body { display:grid; grid-template-rows:auto minmax(0,1fr); gap:18px; min-height:0; }
    .as-pick { display:grid; grid-template-columns:1fr 1fr auto; gap:26px; align-items:center; }
    .as-chrom { display:grid; grid-template-columns:auto minmax(0,1fr); align-items:center; gap:14px; }
    .as-chrom label { font:700 21px/1.2 ui-monospace,Menlo,monospace; color:var(--muted); text-transform:uppercase; letter-spacing:.06em; }
    .as-chrom select { min-width:0; width:100%; font:700 25px/1.2 ui-monospace,Menlo,monospace; padding:6px 10px; border:2px solid var(--blue); border-radius:8px; background:#fff; color:var(--ink); }
    .as-drug { display:flex; align-items:center; gap:12px; font-size:26px; }
    .as-drug input { width:30px; height:30px; accent-color:var(--verm); }
    .as-ruler { min-height:0; }
    .as-ruler svg { display:block; width:100%; height:100%; max-height:560px; overflow:visible; }
    .as-note { font-size:27px; color:var(--ink); min-height:38px; }
    .as-note b { color:var(--verm-ink); }
  `,
  build({ h, s, stepper, cypHead, cypFoot, cypGlide }) {
    const alleles = [
      ["*1", 1, "normal"], ["*2", 1, "normal"], ["*1×2", 2, "duplicated normal"],
      ["*41", 0.5, "decreased"], ["*10", 0.25, "decreased"], ["*4", 0, "no function"], ["*5", 0, "deleted"],
    ];
    const valueOf = name => alleles.find(a => a[0] === name)[1];
    const phenotype = v => v === 0 ? ["PM", "Poor"] : v < 1.25 ? ["IM", "Intermediate"] : v <= 2.25 ? ["NM", "Normal"] : ["UM", "Ultrarapid"];
    const fmt = v => (Math.round(v * 100) / 100).toString();
    const U = 470, X = v => 70 + v * U;
    const chrom = (label, id) => {
      const select = h("select", { id }, ...alleles.map(([name, , fn]) => h("option", { value:name }, `${name} · ${fn}`)));
      return { select, el:h("div", { class:"as-chrom" }, h("label", { for:id }, label), select) };
    };
    const c1 = chrom("Allele 1", "as-a"), c2 = chrom("Allele 2", "as-b");
    const drug = h("input", { type:"checkbox", id:"as-drug" });
    const note = h("p", { class:"as-note", role:"status" });
    const block = (fill, labelY) => {
      const bar = s("rect", { x:0, y:0, width:U, height:84, fill });
      const outline = s("rect", { x:0, y:0, width:U, height:84, fill:"none", stroke:"var(--ink)", "stroke-width":3, "stroke-dasharray":"8 6", "vector-effect":"non-scaling-stroke", opacity:0 });
      const fillBox = s("g", {}, bar), outlineBox = s("g", {}, outline);
      const text = s("text", { x:0, y:labelY, "text-anchor":"middle", "font-size":30, "font-weight":700, fill:"var(--ink)", stroke:"#fff", "stroke-width":10, "paint-order":"stroke", "stroke-linejoin":"round", "font-family":"ui-monospace,Menlo,monospace" });
      const label = s("g", {}, text);
      return { fillBox, outlineBox, outline, text, label, nodes:[s("g", { transform:"translate(0 120)" }, outlineBox, fillBox), label] };
    };
    const A = block("var(--blue)", 102), B = block("var(--sky)", 250);
    const zones = [[0, .03, "var(--verm)"], [.03, 1.25, "var(--orange)"], [1.25, 2.25, "var(--blue)"], [2.25, 3.3, "var(--purple)"]];
    const names = [[.02, "PM", "var(--verm-ink)", "start"], [.62, "IM", "var(--orange-ink)", "middle"], [1.75, "NM", "var(--blue-ink)", "middle"], [2.78, "UM", "var(--purple-ink)", "middle"]];
    const pinText = s("text", { x:0, y:58, "text-anchor":"middle", "font-size":40, "font-weight":700, fill:"var(--ink)" }, "AS 1");
    const pinLine = s("path", { d:"M0 70V346", stroke:"var(--ink)", "stroke-width":6 });
    const pin = s("g", { "data-cr-chart-mark":"" }, pinLine, s("path", { d:"M-16 346h32l-16 22z", fill:"var(--ink)" }), pinText);
    const clampLabel = s("text", { x:174, y:173, "font-size":28, "font-weight":700, fill:"var(--verm-ink)", stroke:"#fff", "stroke-width":8, "paint-order":"stroke" }, "fluoxetine");
    const clamp = s("g", { opacity:0 },
      s("rect", { x:0, y:136, width:150, height:52, rx:26, fill:"#fff", stroke:"var(--verm-ink)", "stroke-width":4 }),
      s("path", { d:"M75 138H124a24 24 0 0 1 0 48H75z", fill:"var(--verm)" }), clampLabel);
    const verdict = s("text", { x:X(0), y:520, "font-size":46, "font-weight":700, fill:"var(--ink)" }, "");
    const ruler = h("div", { class:"as-ruler", "data-cr-chart":"" },
      s("svg", { viewBox:"0 0 1712 540", role:"img", "aria-label":"Two allele bars whose lengths are their activity values stack end to end above an activity-score ruler with poor, intermediate, normal and ultrarapid zones; a pin marks the sum." },
        ...zones.map(([lo, hi, c]) => s("rect", { x:X(lo), y:290, width:X(hi) - X(lo), height:50, fill:c })),
        ...[0, 0.5, 1, 1.25, 1.5, 2, 2.25, 2.5, 3].map(v => s("g", {},
          s("path", { d:`M${X(v)} 340v14`, stroke:"var(--sci-axis,#333)", "stroke-width":2 }),
          s("text", { x:X(v), y:384, "text-anchor":"middle", "font-size":v % 0.5 ? 21 : 27, fill:"var(--muted)", "font-family":"ui-monospace,Menlo,monospace" }, String(v)))),
        ...names.map(([v, t, c, anchor]) => s("text", { x:X(v), y:436, "text-anchor":anchor, "font-size":32, "font-weight":700, fill:c }, t)),
        pin, ...A.nodes, ...B.nodes, clamp, verdict));
    let downgraded = true;
    const place = (blk, start, v, inhibited, name) => {
      const x = X(start), w = Math.max(v, 0.0001);
      cypGlide(blk.fillBox, `translate(${x}px, 0px) scale(${inhibited ? 0.0001 : w}, 1)`);
      cypGlide(blk.outlineBox, `translate(${x}px, 0px) scale(${w}, 1)`);
      blk.outline.setAttribute("opacity", inhibited ? 1 : 0);
      cypGlide(blk.label, `translate(${v ? x + v * U / 2 : x + 6}px, 0px)`);
      blk.text.setAttribute("text-anchor", v ? "middle" : "start");
      blk.text.textContent = `${name} = ${fmt(v)}`;
    };
    const render = () => {
      const [a, b] = [c1.select.value, c2.select.value];
      const va = a === "*10" && !downgraded ? 0.5 : valueOf(a), vb = b === "*10" && !downgraded ? 0.5 : valueOf(b);
      const sum = va + vb, inhibited = drug.checked && sum > 0;
      sync();
      place(A, 0, va, inhibited, a); place(B, va, vb, inhibited, b);
      const [code, name] = phenotype(sum);
      pinText.textContent = inhibited ? "acts like PM" : `AS ${fmt(sum)}`;
      pinLine.setAttribute("stroke-dasharray", inhibited ? "10 8" : "none");
      cypGlide(pin, `translate(${X(inhibited ? 0 : Math.min(sum, 3.2))}px, 0px)`);
      pinText.setAttribute("text-anchor", inhibited ? "start" : "middle");
      clampLabel.setAttribute("opacity", inhibited ? 1 : 0);
      cypGlide(clamp, `translate(${X(inhibited ? 0 : Math.min(sum, 3.2)) + (inhibited ? 10 : 30)}px, 0px)`, 900, "cubic-bezier(.5,0,.3,1.2)");
      clamp.setAttribute("opacity", inhibited ? 1 : 0);
      verdict.textContent = inhibited ? `${a}/${b} + inhibitor → acts like a poor metabolizer` : `${a}/${b} → ${name} metabolizer (${code})`;
      note.replaceChildren(...(inhibited
        ? [h("b", {}, "Genotype unchanged: "), "the dashed bars keep their values; the drug blocks the enzyme."]
        : a === "*10" || b === "*10"
          ? [h("b", {}, downgraded ? "*10 shrank from 0.5 to 0.25: " : "*10 used to count 0.5: "), "the consensus downgraded its value."]
          : ["Bar length = allele value. The stack's end is the score."]));
    };
    const sync = () => {
      [c1.select, c2.select].forEach(sel => [...sel.options].forEach(o => o.toggleAttribute("selected", o.value === sel.value)));
      drug.toggleAttribute("checked", drug.checked);
    };
    const set = (a, b, d, down = true) => { c1.select.value = a; c2.select.value = b; drug.checked = d; downgraded = down; render(); };
    [c1.select, c2.select, drug].forEach(el => el.addEventListener("change", () => { downgraded = true; render(); }));
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Genotype → activity score → phenotype", "Alleles add up. A drug can override the sum.",
        "Normal counts 1, decreased 0.25 or 0.5, none 0."),
      h("div", { class:"as-body" },
        h("div", { class:"as-pick" }, c1.el, c2.el, h("label", { class:"as-drug", for:"as-drug" }, drug, "+ inhibitor (fluoxetine)")),
        ruler, note),
      cypFoot(h, "Zones: PM AS = 0 · IM 0 < AS < 1.25 · NM 1.25 ≤ AS ≤ 2.25 · UM AS > 2.25 · CPIC–DPWG consensus"));
    const nav = stepper(3, { el,
      onStep(i) {
        if (i === 0) set("*1", "*5", false);
        if (i === 1) set("*1×2", "*5", false);
        if (i === 2) { set("*1", "*10", false, false); downgraded = true; render(); }
        if (i === 3) set("*1", "*2", true);
      },
      describe:[
        "*1×2/*5: the duplicated normal gene's bar is twice as long, so the stack ends at 2, normal metabolizer.",
        "*1/*10: the *10 bar shrinks from 0.5 to 0.25, and the stack's end slides from 1.5 to 1.25, the lower edge of normal.",
        "*1/*2 is a normal genotype, AS 2. Adding fluoxetine, drawn as a capsule, crushes both bars to dashed outlines: genotype unchanged, but the person acts like a poor metabolizer.",
      ] });
    return { group:"score", el, ...nav,
      notes:"What: Each chromosome's allele has a value: 1 for normal function, 0.25 or 0.5 for decreased, 0 for none. Lay the two bars end to end; where the stack ends is the activity score, and fixed cut-offs turn it into a phenotype.\nWhy: *1/*5 sums to 1 (IM); *1×2/*5 sums to 2 because the duplicated gene doubles its value. The consensus downgraded *10 from 0.5 to 0.25. Fluoxetine inhibits CYP2D6 and converts most people to PM status even though the genotype is unchanged.\nWhen: Let someone pick their own pair from the menus, and ask what the score can't see.",
    };
  },
});
