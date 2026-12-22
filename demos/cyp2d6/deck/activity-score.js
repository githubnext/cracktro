window.CracktroDeck.slide({
  id:"activity-score",
  scope:true,
  css:`
    .as-body { align-self:center; display:grid; grid-template-columns:640px 1fr; gap:56px; align-items:center; }
    .as-pick { display:grid; gap:18px; min-width:0; }
    .as-chrom { display:grid; grid-template-columns:120px minmax(0,1fr) 90px; align-items:center; gap:16px;
      padding:16px 22px; border:2px solid var(--rule); border-radius:12px; background:var(--tint); }
    .as-chrom label { font:700 21px/1.2 ui-monospace,Menlo,monospace; color:var(--muted); text-transform:uppercase; letter-spacing:.06em; }
    .as-chrom select { min-width:0; width:100%; font:700 25px/1.2 ui-monospace,Menlo,monospace; padding:6px 10px; border:2px solid var(--blue); border-radius:8px; background:#fff; color:var(--ink); }
    .as-chrom output { font:700 44px/1 ui-monospace,Menlo,monospace; text-align:right; transition:color .3s; }
    .as-chrom output.changed { color:var(--verm-ink); }
    .as-sum { display:flex; align-items:baseline; justify-content:space-between; padding:6px 22px 0; border-top:4px solid var(--ink); }
    .as-sum b { font:700 78px/1 ui-monospace,Menlo,monospace; }
    .as-drug { display:flex; align-items:center; gap:14px; font-size:27px; padding:8px 4px; }
    .as-drug input { width:30px; height:30px; accent-color:var(--verm); }
    .as-note { min-height:84px; font-size:27px; color:var(--ink); }
    .as-note b { color:var(--verm-ink); }
    .as-ruler svg { width:100%; height:440px; overflow:visible; }
    .as-pin { transition:transform .8s cubic-bezier(.3,1.3,.5,1); }
    .as-ghost { transition:transform .9s cubic-bezier(.5,0,.3,1), opacity .4s; opacity:0; }
    .as-ghost.on { opacity:1; }
    .as-verdict { transition:opacity .3s; }
  `,
  build({ h, s, stepper, cypHead, cypFoot }) {
    const alleles = [
      ["*1", 1, "normal function"], ["*2", 1, "normal function"], ["*1×2", 2, "duplicated normal gene"],
      ["*41", 0.5, "decreased function"], ["*10", 0.25, "decreased (downgraded from 0.5)"],
      ["*4", 0, "no function"], ["*5", 0, "gene deletion"],
    ];
    const valueOf = name => alleles.find(a => a[0] === name)[1];
    const phenotype = v => v === 0 ? ["PM", "Poor"] : v < 1.25 ? ["IM", "Intermediate"] : v <= 2.25 ? ["NM", "Normal"] : ["UM", "Ultrarapid"];
    const fmt = v => (Math.round(v * 100) / 100).toString();
    const chrom = (label, id) => {
      const select = h("select", { id },
        ...alleles.map(([name, v, fn]) => h("option", { value:name }, `${name} · ${fn.replace(" (downgraded from 0.5)", "")}`)));
      const out = h("output", { for:id });
      return { select, out, el:h("div", { class:"as-chrom" }, h("label", { for:id }, label), select, out) };
    };
    const c1 = chrom("Allele 1", "as-a"), c2 = chrom("Allele 2", "as-b");
    const total = h("b", {}, "1");
    const drug = h("input", { type:"checkbox", id:"as-drug" });
    const note = h("p", { class:"as-note", role:"status" });
    const X = v => 60 + v * 380;
    const zones = [[0, .03, "var(--verm)"], [.03, 1.25, "var(--orange)"], [1.25, 2.25, "var(--blue)"], [2.25, 3.3, "var(--purple)"]];
    const labels = [[0, "PM", "var(--verm-ink)"], [.62, "IM", "var(--orange-ink)"], [1.75, "NM", "var(--blue-ink)"], [2.75, "UM", "var(--purple-ink)"]];
    const pinText = s("text", { x:0, y:-130, "text-anchor":"middle", "font-size":40, "font-weight":700, fill:"var(--ink)" }, "AS 1");
    const pin = s("g", { class:"as-pin", "data-cr-chart-mark":"" },
      s("path", { d:"M0 168 L-22 96 H22 Z", fill:"var(--ink)" }), s("rect", { x:-3, y:-110, width:6, height:206, fill:"var(--ink)" }), pinText);
    const ghost = s("g", { class:"as-ghost", "data-cr-chart-mark":"" },
      s("path", { d:"M0 168 L-22 96 H22 Z", fill:"none", stroke:"var(--verm-ink)", "stroke-width":4, "stroke-dasharray":"6 5" }),
      s("text", { x:6, y:340, "font-size":28, "font-weight":700, fill:"var(--verm-ink)" }, "with inhibitor → acts like PM"));
    const verdict = s("text", { class:"as-verdict", x:X(0), y:420, "font-size":44, "font-weight":700, fill:"var(--ink)" }, "");
    const ruler = h("div", { class:"as-ruler", "data-cr-chart":"" },
      s("svg", { viewBox:"0 0 1340 440", role:"img", "aria-label":"Activity score ruler from 0 to 3 with poor, intermediate, normal and ultrarapid zones. A pin marks the current diplotype's activity score." },
        ...zones.map(([lo, hi, c]) => s("rect", { x:X(lo), y:170, width:X(hi) - X(lo), height:56, fill:c })),
        ...[0, 0.5, 1, 1.25, 1.5, 2, 2.25, 2.5, 3].map(v => s("g", {},
          s("path", { d:`M${X(v)} 226v14`, stroke:"var(--sci-axis,#333)", "stroke-width":2 }),
          s("text", { x:X(v), y:268, "text-anchor":"middle", "font-size":v % 0.5 ? 20 : 26, fill:"var(--muted)", "font-family":"ui-monospace,Menlo,monospace" }, String(v)))),
        ...labels.map(([v, t, c]) => s("text", { x:X(v) + (v ? 0 : 4), y:156, "text-anchor":v ? "middle" : "start", "font-size":30, "font-weight":700, fill:c }, t)),
        s("g", { transform:"translate(0 0)" }, pin), ghost, verdict));
    let downgraded = true;
    const render = () => {
      const [a, b] = [c1.select.value, c2.select.value];
      const va = a === "*10" && !downgraded ? 0.5 : valueOf(a), vb = b === "*10" && !downgraded ? 0.5 : valueOf(b);
      const sum = va + vb;
      c1.out.value = fmt(va); c2.out.value = fmt(vb);
      c1.out.classList.toggle("changed", a === "*10" && downgraded); c2.out.classList.toggle("changed", b === "*10" && downgraded);
      total.textContent = fmt(sum);
      pinText.textContent = `AS ${fmt(sum)}`;
      pin.style.transform = `translate(${X(Math.min(sum, 3.2))}px, 0)`;
      const [code, name] = phenotype(sum);
      const inhibited = drug.checked && sum > 0;
      ghost.style.transform = `translate(${X(inhibited ? 0 : Math.min(sum, 3.2))}px, 0)`;
      ghost.classList.toggle("on", inhibited);
      verdict.textContent = `${a}/${b} → ${name} metabolizer (${code})`;
      note.replaceChildren(...(inhibited
        ? [h("b", {}, "Genotype unchanged. "), "A CYP2D6 inhibitor such as fluoxetine converts most people to poor-metabolizer status."]
        : a === "*10" || b === "*10"
          ? [h("b", {}, downgraded ? "*10 now counts 0.25. " : "*10 used to count 0.5. "), "The consensus downgraded it to reflect substantially decreased function."]
          : [`Each allele carries a value; the sum is the activity score (AS).`]));
    };
    const set = (a, b, d, down = true) => { c1.select.value = a; c2.select.value = b; drug.checked = d; downgraded = down; render(); };
    [c1.select, c2.select, drug].forEach(el => el.addEventListener("change", () => { downgraded = true; render(); }));
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Genotype → activity score → phenotype", "Add two allele values. Read the zone.",
        "Pick one allele per chromosome. Values: normal 1, decreased 0.25 or 0.5, none 0."),
      h("div", { class:"as-body" },
        h("div", { class:"as-pick" }, c1.el, c2.el,
          h("div", { class:"as-sum" }, h("span", {}, "Activity score"), total),
          h("label", { class:"as-drug", for:"as-drug" }, drug, "Add a strong CYP2D6 inhibitor (e.g. fluoxetine)"),
          note),
        ruler),
      cypFoot(h, "Zones: PM AS = 0 · IM 0 < AS < 1.25 · NM 1.25 ≤ AS ≤ 2.25 · UM AS > 2.25 · CPIC–DPWG consensus"));
    const nav = stepper(3, { el,
      onStep(i) {
        if (i === 0) set("*1", "*5", false);
        if (i === 1) set("*1×2", "*5", false);
        if (i === 2) { set("*1", "*10", false, false); setTimeout(() => { if (nav.current() === 2) { downgraded = true; render(); } }, 700); }
        if (i === 3) set("*1", "*2", true);
      },
      describe:[
        "*1×2/*5: the duplicated normal gene counts 2, so the activity score is 2, normal metabolizer.",
        "*1/*10: *10 drops from 0.5 to 0.25, and the activity score slides from 1.5 to 1.25, the lower edge of normal.",
        "*1/*2 is a normal genotype, AS 2. Adding fluoxetine leaves the genotype unchanged, but the dashed marker drops to poor metabolizer.",
      ] });
    return { group:"score", el, ...nav,
      notes:"What: Each chromosome's allele has a value: 1 for normal function, 0.25 or 0.5 for decreased, 0 for none. The sum is the activity score, and fixed cut-offs turn it into a phenotype.\nWhy: *1/*5 sums to 1 (IM); *1×2/*5 sums to 2 because the duplicated gene doubles its value. The consensus downgraded *10 from 0.5 to 0.25. Fluoxetine inhibits CYP2D6 and converts most people to PM status even though the genotype is unchanged.\nWhen: Let someone pick their own pair from the menus, and ask what the score can't see.",
    };
  },
});
