window.CracktroDeck.slide({
  id:"activity-score",
  scope:true,
  css:`
    .as-body { display:grid; grid-template-rows:auto minmax(0,1fr); gap:18px; min-height:0; }
    .as-pick { display:grid; grid-template-columns:1fr 1fr; gap:26px; align-items:center; }
    .as-chrom { display:grid; grid-template-columns:auto minmax(0,1fr); align-items:center; gap:14px; }
    .as-chrom label { font:700 21px/1.2 ui-monospace,Menlo,monospace; color:var(--muted); text-transform:uppercase; letter-spacing:.06em; }
    .as-chrom select { min-width:0; width:100%; font:700 25px/1.2 ui-monospace,Menlo,monospace; padding:6px 10px; border:2px solid var(--blue); border-radius:8px; background:#fff; color:var(--ink); }
    .as-ruler { min-height:0; }
    .as-ruler svg { display:block; width:100%; height:100%; max-height:560px; overflow:visible; }
    .as-note { font-size:27px; color:var(--ink); min-height:38px; }
    .as-note b { color:var(--verm-ink); }
    .as-live { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
  `,
  build({ h, s, stepper, preview, cypHead, cypFoot, cypGlide }) {
    const alleles = [
      ["*1", 1, "normal"], ["*2", 1, "normal"], ["*1×2", 2, "duplicated normal"],
      ["*41", 0.5, "decreased"], ["*10", 0.25, "decreased"], ["*4", 0, "no function"], ["*5", 0, "deleted"],
    ];
    const valueOf = name => alleles.find(a => a[0] === name)[1];
    const phenotype = v => v === 0 ? ["PM", "Poor"] : v < 1.25 ? ["IM", "Intermediate"] : v <= 2.25 ? ["NM", "Normal"] : ["UM", "Ultrarapid"];
    const fmt = v => (Math.round(v * 100) / 100).toString();
    const U = 375, X = v => 70 + v * U;
    const chrom = (label, id) => {
      const select = h("select", { id }, ...alleles.map(([name, , fn]) => h("option", { value:name }, `${name} · ${fn}`)));
      return { select, el:h("div", { class:"as-chrom" }, h("label", { for:id }, label), select) };
    };
    const c1 = chrom("Allele 1", "as-a"), c2 = chrom("Allele 2", "as-b");
    const note = h("p", { class:"as-note" });
    const status = h("p", { class:"as-live", role:"status" });
    const block = (fill, labelY) => {
      const bar = s("rect", { x:0, y:0, width:U, height:84, fill });
      const fillBox = s("g", {}, bar);
      const text = s("text", { x:0, y:labelY, "text-anchor":"middle", "font-size":30, "font-weight":700, fill:"var(--ink)", stroke:"#fff", "stroke-width":10, "paint-order":"stroke", "stroke-linejoin":"round", "font-family":"ui-monospace,Menlo,monospace" });
      const label = s("g", {}, text);
      return { fillBox, text, label, nodes:[s("g", { transform:"translate(0 120)" }, fillBox), label] };
    };
    const A = block("var(--blue)", 102), B = block("var(--sky)", 250);
    const zones = [[0, .04, "var(--verm)", 290], [.04, 1.25, "var(--orange)", 290], [1.25, 2.25, "var(--blue)", 290], [2.25, 4, "var(--purple)", 290]];
    const names = [[.02, "PM", "var(--verm-ink)", "start"], [.62, "IM", "var(--orange-ink)", "middle"], [1.75, "NM", "var(--blue-ink)", "middle"], [3.125, "UM", "var(--purple-ink)", "middle"]];
    const pinText = s("text", { x:0, y:58, "text-anchor":"middle", "font-size":40, "font-weight":700, fill:"var(--ink)" }, "AS 1");
    const pinLine = s("path", { d:"M0 70V346", stroke:"var(--ink)", "stroke-width":6 });
    const pin = s("g", { "data-cr-chart-mark":"" }, pinLine, s("path", { d:"M-16 346h32l-16 22z", fill:"var(--ink)" }), pinText);
    const ghostBox = s("rect", { x:0, y:120, width:0, height:84, fill:"none", stroke:"var(--verm-ink)", "stroke-width":3, "stroke-dasharray":"8 6" });
    const ghostText = s("text", { x:0, y:226, "text-anchor":"middle", "font-size":24, "font-weight":700, fill:"var(--verm-ink)", stroke:"#fff", "stroke-width":8, "paint-order":"stroke" }, "was 0.5");
    const ghost = s("g", { visibility:"hidden" }, ghostBox, ghostText);
    const verdict = s("text", { x:X(0), y:520, "font-size":46, "font-weight":700, fill:"var(--ink)" }, "");
    const chart = s("svg", { viewBox:"0 0 1712 540", role:"img" },
        ...zones.map(([lo, hi, c, top]) => s("rect", { x:X(lo), y:top, width:X(hi) - X(lo), height:340 - top, fill:c })),
        ...[0, 0.5, 1, 1.25, 1.5, 2, 2.25, 2.5, 3, 3.5, 4].map(v => s("g", {},
          s("path", { d:`M${X(v)} 340v14`, stroke:"var(--sci-axis,#333)", "stroke-width":2 }),
          s("text", { x:X(v), y:384, "text-anchor":"middle", "font-size":v % 0.5 ? 21 : 27, fill:"var(--muted)", "font-family":"ui-monospace,Menlo,monospace" }, String(v)))),
        ...names.map(([v, t, c, anchor]) => s("text", { x:X(v), y:436, "text-anchor":anchor, "font-size":32, "font-weight":700, fill:c }, t)),
        ghost, pin, ...A.nodes, ...B.nodes, verdict);
    const ruler = h("div", { class:"as-ruler", "data-cr-chart":"" }, chart);
    let downgraded = true;
    const sync = () => [c1.select, c2.select].forEach(sel => [...sel.options].forEach(o => o.toggleAttribute("selected", o.value === sel.value)));
    const place = (blk, start, v, name) => {
      const x = X(start);
      cypGlide(blk.fillBox, `translate(${x}px, 0px) scale(${Math.max(v, 0.0001)}, 1)`);
      cypGlide(blk.label, `translate(${v ? x + v * U / 2 : x + 6}px, 0px)`);
      const narrow = v && v < 0.5;
      if (narrow) cypGlide(blk.label, `translate(${x + v * U - 16}px, 0px)`);
      blk.text.setAttribute("text-anchor", narrow ? "end" : v ? "middle" : "start");
      blk.text.textContent = `${name} = ${fmt(v)}`;
    };
    const render = () => {
      const [a, b] = [c1.select.value, c2.select.value];
      const va = a === "*10" && !downgraded ? 0.5 : valueOf(a), vb = b === "*10" && !downgraded ? 0.5 : valueOf(b);
      const sum = va + vb;
      sync();
      place(A, 0, va, a); place(B, va, vb, b);
      const [code, name] = phenotype(sum);
      const result = `${a}/${b}: activity score ${fmt(sum)}, ${name} metabolizer (${code}).`;
      pinText.textContent = `AS ${fmt(sum)}`;
      cypGlide(pin, `translate(${X(sum)}px, 0px)`);
      verdict.textContent = `${a}/${b} → ${name} metabolizer (${code})`;
      chart.setAttribute("aria-label", `Two allele bars stack above an activity-score ruler. ${result}`);
      status.textContent = result;
      const cut = b === "*10" && downgraded;
      ghost.setAttribute("visibility", cut ? "visible" : "hidden");
      ghostBox.setAttribute("x", X(sum)); ghostBox.setAttribute("width", X(sum + 0.25) - X(sum));
      ghostText.setAttribute("x", X(sum + 0.125) + 70);
      note.replaceChildren(...(a === "*10" || b === "*10"
        ? [h("b", {}, downgraded ? "*10 shrank from 0.5 to 0.25: " : "*10 used to count 0.5: "), downgraded ? "the consensus downgraded its value." : "watch the next step."]
        : ["Bar length = allele value. The stack's end is the score."]));
    };
    const set = (a, b, down = true) => { c1.select.value = a; c2.select.value = b; downgraded = down; render(); };
    [c1.select, c2.select].forEach(el => el.addEventListener("change", () => { downgraded = true; render(); }));
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Genotype → activity score → phenotype", "Halving *10 put *1/*10 on the edge of normal.",
        "Add the allele values; the sum picks the zone. Normal 1, decreased 0.25 or 0.5, none 0."),
      h("div", { class:"as-body" },
        h("div", { class:"as-pick" }, c1.el, c2.el),
        preview(ruler, "visual"), note, status),
      cypFoot(h, "Zones: PM AS = 0 · IM 0 < AS < 1.25 · NM 1.25 ≤ AS ≤ 2.25 · UM AS > 2.25 · CPIC–DPWG consensus"));
    const nav = stepper(1, { el,
      onStep(i) {
        if (i === 0) set("*1", "*10", false);
        if (i === 1) set("*1", "*10", true);
      },
      describe:[
        "The consensus downgrade: the *10 bar shrinks to 0.25, and the stack's end slides to 1.25, the lower edge of normal.",
      ] });
    return { group:"score", el, ...nav,
      notes:"What: Each chromosome's allele has a value: 1 for normal function, 0.25 or 0.5 for decreased, 0 for none. Lay the two bars end to end; where the stack ends is the activity score, and fixed cut-offs turn it into a phenotype. Two duplicated normal-function alleles give the maximum shown, 4.\nWhy: *1/*5 sums to 1 (IM). The consensus downgraded *10 from 0.5 to 0.25, so *1/*10 slides from 1.5 to 1.25, the very edge of normal. The review also notes that drugs such as fluoxetine can make a normal genotype act like a poor metabolizer.\nWhen: Let someone pick their own pair from the menus, and ask what the score can't see.",
    };
  },
});
