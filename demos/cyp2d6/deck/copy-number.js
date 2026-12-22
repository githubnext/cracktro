window.CracktroDeck.slide({
  id:"copy-number",
  scope:true,
  css:`
    .cn-body { align-self:center; display:grid; grid-template-columns:1140px 1fr; gap:48px; align-items:center; }
    .cn-body svg { width:100%; height:560px; overflow:visible; }
    .cn-gene { transition:transform .7s cubic-bezier(.3,1.2,.5,1), opacity .45s; transform-box:fill-box; transform-origin:center; }
    .cn-gene.gone { opacity:0; transform:translateY(-120px) rotate(-8deg); animation:cn-lift .75s ease-in both; }
    @keyframes cn-lift { from { opacity:1; transform:none; } 40% { opacity:1; transform:translateY(-30px) rotate(-4deg); } to { opacity:0; transform:translateY(-120px) rotate(-8deg); } }
    .cn-gene.extra { opacity:0; transform:translateX(-150px); }
    .cn-gene.extra.on { opacity:1; transform:none; animation:cn-copy .8s cubic-bezier(.3,1.3,.5,1) both; }
    @keyframes cn-copy { from { opacity:0; transform:translateX(200px); } 30% { opacity:1; } to { opacity:1; transform:none; } }
    .cn-hybrid { transition:opacity .5s, transform .7s cubic-bezier(.3,1.2,.5,1); opacity:0; transform:translateY(40px); }
    .cn-hybrid.on { opacity:1; transform:none; animation:cn-rise .7s cubic-bezier(.3,1.3,.5,1) both; }
    @keyframes cn-rise { from { opacity:0; transform:translateY(40px); } to { opacity:1; transform:none; } }
    .cn-panel { display:grid; gap:22px; }
    .cn-panel .lab { font:700 21px/1.2 ui-monospace,Menlo,monospace; color:var(--muted); letter-spacing:.06em; text-transform:uppercase; }
    .cn-buttons { display:flex; gap:12px; }
    .cn-read { padding:22px 26px; border-left:8px solid var(--blue); background:var(--tint); display:grid; gap:10px; }
    .cn-read .geno { font:700 58px/1 ui-monospace,Menlo,monospace; }
    .cn-read .as { font-size:32px; }
  `,
  build({ h, s, stepper, cypHead, cypFoot }) {
    const gene = (x, y, kind, extra = "") => {
      const fills = { d6:["#ffffff", "var(--blue)", "2D6"], d7:["#fde8da", "var(--verm)", "2D7"], d8:["#eeeeee", "#9a9a9a", "2D8"] };
      const [fill, stroke, name] = fills[kind];
      const inner = s("g", { class:`cn-gene ${extra}` },
          s("rect", { x:0, y:-34, width:170, height:68, rx:8, fill, stroke, "stroke-width":4 }),
          ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => s("rect", { x:12 + i * 17.5, y:-18, width:9, height:36, fill:stroke, opacity:kind === "d8" ? .5 : .85 })),
          s("text", { x:85, y:66, "text-anchor":"middle", "font-size":26, "font-weight":700, fill:kind === "d7" ? "var(--verm-ink)" : "var(--ink)" }, `CYP${name}`));
      inner.wrap = s("g", { transform:`translate(${x} ${y})` }, inner);
      return inner;
    };
    const track = (y, label) => s("g", {},
      s("text", { x:0, y:y + 9, "font-size":24, "font-weight":700, fill:"var(--muted)", "font-family":"ui-monospace,Menlo,monospace" }, label),
      s("path", { d:`M180 ${y}H1130`, stroke:"var(--ink)", "stroke-width":4 }));
    const dupA = gene(230, 100, "d6", "extra");
    const keepA = gene(430, 100, "d6");
    const keepB = gene(430, 290, "d6");
    const hybrid = s("g", { class:"cn-hybrid" },
      s("text", { x:0, y:470, "font-size":24, "font-weight":700, fill:"var(--muted)", "font-family":"ui-monospace,Menlo,monospace" }, "e.g. *13"),
      s("path", { d:"M180 461H1130", stroke:"var(--ink)", "stroke-width":4 }),
      s("g", { transform:"translate(430 461)" },
        s("rect", { x:0, y:-34, width:85, height:68, rx:8, fill:"#fde8da", stroke:"var(--verm)", "stroke-width":4 }),
        s("rect", { x:85, y:-34, width:85, height:68, rx:8, fill:"#fff", stroke:"var(--blue)", "stroke-width":4 }),
        s("text", { x:85, y:66, "text-anchor":"middle", "font-size":24, "font-weight":700, fill:"var(--ink)" }, "2D7–2D6 hybrid")),
      s("text", { x:640, y:452, "font-size":26, fill:"var(--verm-ink)", "font-weight":700 }, "Part CYP2D7, part CYP2D6:"),
      s("text", { x:640, y:486, "font-size":26, fill:"var(--ink)" }, "it can't be written as a list of SNVs."));
    const svg = s("svg", { viewBox:"0 0 1140 560", role:"img",
      "aria-label":"Two chromosome tracks of the CYP2D locus with CYP2D6, the look-alike CYP2D7 and the CYP2D8 pseudogene. Copy-number changes delete or duplicate the CYP2D6 box. A third track shows a hybrid gene made from CYP2D7 and CYP2D6 sequence." },
      track(100, "Chrom 1"), track(290, "Chrom 2"),
      ...[dupA, keepA, gene(700, 100, "d7"), gene(940, 100, "d8"), keepB, gene(700, 290, "d7"), gene(940, 290, "d8")].map(g => g.wrap),
      s("text", { x:700, y:200, "font-size":22, fill:"var(--verm-ink)", "font-family":"ui-monospace,Menlo,monospace" }, "look-alike neighbour"),
      hybrid);
    const geno = h("p", { class:"geno" }), as = h("p", { class:"as" }), pheno = h("span", { class:"pheno" });
    const states = [
      [2, "*1/*1", "1 + 1 = 2", "nm", "Normal"],
      [1, "*1/*5", "1 + 0 = 1", "im", "Intermediate"],
      [3, "*1×2/*1", "2 + 1 = 3", "um", "Ultrarapid"],
    ];
    const buttons = states.map(([n]) => h("button", { type:"button", class:"cyp-btn", "aria-pressed":"false" }, `${n} ${n === 1 ? "copy" : "copies"}`));
    const paint = (k, hyb) => {
      const [n, g, sum, code, name] = states[k];
      buttons.forEach((b, j) => b.setAttribute("aria-pressed", String(j === k)));
      keepB.classList.toggle("gone", n === 1);
      dupA.classList.toggle("on", n === 3);
      geno.textContent = g; as.textContent = `Activity score ${sum}`;
      pheno.className = `pheno pheno-${code}`; pheno.textContent = `${name} metabolizer`;
      hybrid.classList.toggle("on", hyb);
    };
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Figure 1 · structural variants", "Count the copies, or the score is wrong.",
        "An SNV test reads *1/*1. A copy-number test decides what that really means."),
      h("div", { class:"cn-body" }, svg,
        h("div", { class:"cn-panel" },
          h("p", { class:"lab" }, "Same SNV result · copy-number test says"),
          h("div", { class:"cn-buttons", role:"group", "aria-label":"CYP2D6 copy number" }, ...buttons),
          h("div", { class:"cn-read", role:"status" }, geno, as, h("p", {}, pheno)))),
      cypFoot(h, "Schematic, not to scale · redrawn from Figures 1 and 5A"));
    const order = [0, 1, 2, 2];
    const nav = stepper(3, { el, onStep(i) { paint(order[i], i === 3); },
      describe:[
        "One copy: chromosome 2's CYP2D6 lifts away, a *5 deletion. *1/*5, activity score 1, intermediate.",
        "Three copies: a duplicate CYP2D6 slides onto chromosome 1. *1×2/*1, activity score 3, ultrarapid.",
        "A third track shows a hybrid gene, half CYP2D7 and half CYP2D6, like *13.",
      ] });
    buttons.forEach((b, k) => b.addEventListener("click", () => paint(k, nav.current() === 3)));
    return { group:"score", el, ...nav,
      notes:"What: The SNV result is *1/*1 in every case; only the copy-number test changes. One copy means a *5 deletion (AS 1); three copies mean a *1 duplication (AS 3).\nWhy: Figure 1 shows deletions, duplications and CYP2D6–CYP2D7 hybrids. The look-alike CYP2D7 gene sits next door, so tests must avoid amplifying it by mistake, and hybrids can't be listed as simple SNVs.\nWhen: Press the copy buttons and watch the phenotype swing from intermediate to ultrarapid.",
    };
  },
});
