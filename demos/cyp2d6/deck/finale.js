window.CracktroDeck.slide({
  id:"finale",
  scope:true,
  css:`
    .fn-stage { position:relative; grid-row:1/3; display:grid; grid-template-rows:auto minmax(0,1fr) auto; gap:30px; }
    .fn-report { display:flex; align-items:center; gap:40px; padding:22px 40px 26px; border:4px solid var(--ink); border-radius:16px; background:#fff; box-shadow:0 18px 40px #0000001c; justify-self:start; }
    .fn-report .lab { font:700 24px/1.2 ui-monospace,Menlo,monospace; color:var(--muted); letter-spacing:.08em; text-transform:uppercase; }
    .fn-geno { font:700 116px/1 ui-monospace,Menlo,monospace; letter-spacing:-.04em; }
    .fn-geno .ast { color:var(--verm); display:inline-block; animation:fn-pulse 1.6s ease-in-out infinite; }
    .cyp .fn-pheno { font-size:38px; padding:8px 18px; border:4px solid var(--blue-ink); transition:background-color .7s, color .7s, border-color .7s; }
    .cyp .fn-pheno[data-n="1"], .cyp .fn-pheno[data-n="2"], .cyp .fn-pheno[data-n="3"] { background:#fff; color:var(--blue-ink); }
    .cyp .fn-pheno[data-n="2"] { border-style:dashed; }
    .cyp .fn-pheno[data-n="3"] { border-style:dashed; border-color:var(--verm); color:var(--verm-ink); }
    .cyp .fn-pheno .fn-stars { color:inherit; }
    .fn-stars { margin-left:6px; color:#fff; letter-spacing:.06em; }
    .fn-mk { display:inline-grid; place-items:center; width:52px; height:52px; margin-left:12px; border:3px solid var(--verm); border-radius:50%; background:#fff;
      color:var(--verm-ink); font:700 30px/1 ui-monospace,Menlo,monospace; letter-spacing:0; vertical-align:middle; opacity:0; transform:scale(.3); }
    .fn-mk.on { opacity:1; transform:none; animation:fn-pop .6s cubic-bezier(.3,1.6,.5,1); }
    .fn-cols { display:grid; grid-template-columns:repeat(3,1fr); gap:40px; min-height:0; }
    .fn-col { display:grid; grid-template-rows:auto 170px auto; gap:14px; align-content:start; padding-top:14px; border-top:4px solid var(--verm); opacity:0; transform:translateY(30px); }
    .fn-col.on { opacity:1; transform:none; animation:fn-rise .6s cubic-bezier(.3,1.3,.5,1); }
    .fn-col .fn-ttl { display:flex; align-items:center; gap:14px; font:700 34px/1.1 Helvetica,Arial,sans-serif; }
    .fn-col .fn-ttl .fn-mk { margin:0; opacity:1; transform:none; width:46px; height:46px; font-size:26px; }
    .fn-col svg { width:100%; height:170px; overflow:visible; }
    .fn-col > p:last-child { font-size:32px; line-height:1.2; font-weight:600; }
    .fn-col.on .fn-draw { animation:fn-draw 1s .25s ease-out both; }
    .fn-col.on .fn-slide { animation:fn-slide 1.2s .35s cubic-bezier(.4,0,.2,1) both; }
    .fn-col.on .fn-ghost { animation:fn-blink 1.4s .3s ease-in-out 2; }
    .fn-lines { position:absolute; inset:0; width:100%; height:100%; overflow:visible; pointer-events:none; }
    .fn-end { display:grid; min-height:150px; align-items:end; }
    .fn-end > * { grid-area:1/1; }
    .cyp .fn-punch { font:700 128px/1 Helvetica,Arial,sans-serif; letter-spacing:-.035em; opacity:0; transform-origin:left bottom; }
    .cyp .fn-punch.on { opacity:1; animation:fn-land .7s cubic-bezier(.3,1.5,.5,1); }
    .cyp .fn-punch span { color:var(--verm); display:inline-block; }
    .cyp .fn-punch.on span { animation:fn-pulse 1.6s .7s ease-in-out infinite; }
    .fn-prompt { font-size:52px; color:var(--muted); }
    .fn-prompt.off { opacity:0; }
    @keyframes fn-pulse { 0%,100% { transform:scale(1) rotate(0); } 50% { transform:scale(1.18) rotate(30deg); } }
    @keyframes fn-pop { from { transform:scale(2.2); } to { transform:none; } }
    @keyframes fn-rise { from { opacity:0; transform:translateY(30px); } to { opacity:1; transform:none; } }
    @keyframes fn-land { from { opacity:0; transform:scale(.8); } to { opacity:1; transform:none; } }
    @keyframes fn-draw { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    @keyframes fn-slide { from { transform:translateX(57.5px); } to { transform:none; } }
    @keyframes fn-blink { 50% { opacity:.6; } }
    @media (prefers-reduced-motion:reduce) { .fn-geno .ast { animation:none; } }
  `,
  build({ h, s, stepper, cypFoot }) {
    const mark = n => h("span", { class:"fn-mk", "aria-label":`footnote ${n}` }, String(n));
    const marks = [1, 2, 3].map(mark);
    const ast = () => h("span", { class:"ast", "aria-hidden":"true" }, "*");
    const geno = h("p", { class:"fn-geno", "aria-label":"CYP2D6 star 1 slash star 10" }, ast(), "1/", ast(), "10");
    const mono = { "font-family":"ui-monospace,Menlo,monospace", "font-weight":700 };
    const fan = s("svg", { viewBox:"0 0 460 160", role:"img", "aria-label":"A *10 call with untested spokes to *4, *36 and *49." },
      ...[[30, "*4"], [80, "*36"], [130, "*49"]].map(([y, t]) => s("g", {},
        s("path", { class:"fn-draw", d:`M150 80L330 ${y}`, pathLength:1, "stroke-dasharray":"1", stroke:"var(--muted)", "stroke-width":3 }),
        s("text", { x:342, y:y + 11, "font-size":32, fill:"var(--ink)", "font-style":"italic", ...mono }, t))),
      s("rect", { x:20, y:50, width:130, height:60, rx:10, fill:"#fff", stroke:"var(--ink)", "stroke-width":3 }),
      s("text", { x:85, y:91, "text-anchor":"middle", "font-size":34, fill:"var(--ink)", "font-style":"italic", ...mono }, "*10"),
      s("text", { x:440, y:91, "font-size":40, fill:"var(--verm-ink)", ...mono }, "?"));
    const copies = s("svg", { viewBox:"0 0 460 160", role:"img", "aria-label":"Two CYP2D6 gene copies and a dashed third slot that a copy-number test would have to check." },
      s("path", { d:"M10 80H450", stroke:"var(--ink)", "stroke-width":3 }),
      ...[30, 160].map(x => s("g", {}, s("rect", { x, y:50, width:110, height:60, rx:8, fill:"var(--gene)", stroke:"var(--ink)", "stroke-width":3 }),
        s("text", { x:x + 55, y:89, "text-anchor":"middle", "font-size":24, fill:"var(--ink)", ...mono }, "2D6"))),
      s("g", { class:"fn-ghost" }, s("rect", { x:290, y:50, width:110, height:60, rx:8, fill:"#fff", stroke:"var(--verm)", "stroke-width":3, "stroke-dasharray":"9 7" }),
        s("text", { x:345, y:92, "text-anchor":"middle", "font-size":34, fill:"var(--verm-ink)", ...mono }, "±1")),
      s("text", { x:230, y:150, "text-anchor":"middle", "font-size":22, fill:"var(--muted)" }, "deletion or duplicate: unseen by SNV tests"));
    const X = v => 20 + (v - 0.5) * 230;
    const ruler = s("svg", { viewBox:"0 0 460 160", role:"img", "aria-label":"An activity-score ruler where the *1/*10 pin slides from 1.5 to 1.25, the lower edge of normal." },
      s("rect", { x:X(0.6), y:84, width:X(1.25) - X(0.6), height:30, fill:"var(--orange)" }),
      s("rect", { x:X(1.25), y:84, width:X(2.25) - X(1.25), height:30, fill:"var(--blue)" }),
      s("text", { x:X(0.92), y:146, "text-anchor":"middle", "font-size":24, fill:"var(--orange-ink)", "font-weight":700 }, "IM"),
      s("text", { x:X(2), y:146, "text-anchor":"middle", "font-size":24, fill:"var(--blue-ink)", "font-weight":700 }, "NM"),
      s("path", { d:`M${X(1.5)} 66V118`, stroke:"var(--muted)", "stroke-width":3, "stroke-dasharray":"5 5" }),
      s("text", { x:X(1.5) + 8, y:66, "font-size":20, fill:"var(--muted)", ...mono }, "1.5 (old *10)"),
      s("g", { transform:`translate(${X(1.25)} 0)` }, s("g", { class:"fn-slide" },
        s("path", { d:"M0 36V118", stroke:"var(--ink)", "stroke-width":5 }),
        s("text", { x:0, y:28, "text-anchor":"middle", "font-size":30, fill:"var(--ink)", ...mono }, "1.25"))));
    const col = (n, title, art, ...text) => h("div", { class:"fn-col" },
      h("p", { class:"fn-ttl" }, h("span", { class:"fn-mk", "aria-hidden":"true" }, String(n)), title), art, h("p", {}, ...text));
    const cols = [
      col(1, "Which SNVs?", fan, h("i", {}, "*4"), " never ruled out."),
      col(2, "How many copies?", copies, "Copy number never tested."),
      col(3, "Which values?", ruler, h("i", {}, "*10"), " at 0.25: edge of normal."),
    ];
    const leaders = [0, 1, 2].map(() => s("path", { d:"M0 0", fill:"none", stroke:"var(--verm)", "stroke-width":3, "stroke-dasharray":"1", "stroke-dashoffset":1, pathLength:1 }));
    const lines = s("svg", { class:"fn-lines", "aria-hidden":"true" }, ...leaders);
    let shown = 0, frame = 0;
    const drawLeaders = i => {
      const stage = lines.parentNode;
      if (!stage || !stage.offsetWidth) return;
      const r = stage.getBoundingClientRect(), k = r.width / stage.offsetWidth;
      if (!r.width) return;
      lines.setAttribute("viewBox", `0 0 ${stage.offsetWidth} ${stage.offsetHeight}`);
      const still = el.closest(".cr-still, .motion-off") || matchMedia("(prefers-reduced-motion: reduce)").matches;
      leaders.forEach((path, n) => {
        const a = marks[n].getBoundingClientRect(), b = cols[n].querySelector(".fn-mk").getBoundingClientRect();
        const x1 = (a.left + a.width / 2 - r.left) / k, y1 = (a.top + a.height / 2 - r.top) / k + 30;
        const x2 = (b.left + b.width / 2 - r.left) / k, y2 = (b.top - r.top) / k - 4;
        path.setAttribute("d", `M${x1} ${y1}C${x1} ${y1 + 50} ${x2} ${y2 - 60} ${x2} ${y2}`);
        const on = n < i;
        path.setAttribute("stroke-dashoffset", on ? 0 : 1);
        if (on && n >= shown && !still) path.animate([{ strokeDashoffset:1 }, { strokeDashoffset:0 }], { duration:700, easing:"ease-out" });
      });
      shown = i;
    };
    const stars = h("b", { class:"fn-stars", "aria-label":"footnote marks" });
    const pheno = h("span", { class:"pheno pheno-nm fn-pheno" }, "Normal metabolizer", stars);
    const punch = h("h2", { class:"fn-punch" }, "Every ", h("span", {}, "*"), " has a footnote.");
    const prompt = h("p", { class:"fn-prompt" }, "What would you need to know before trusting this?");
    const el = h("section", { class:"slide cyp" },
      h("div", { class:"fn-stage" },
        h("div", { class:"fn-report" }, h("p", { class:"lab" }, "CYP2D6"), h("span", {}, geno), marks[0], marks[1], pheno, marks[2]),
        h("div", { class:"fn-cols", "aria-label":"Footnotes" }, ...cols),
        h("div", { class:"fn-end" }, prompt, punch), lines),
      cypFoot(h, "Read the footnotes: tested variants · copy number · activity values"));
    return { group:"finale", el,
      ...stepper(3, { el,
        onStep(i) {
          cols.forEach((c, k) => c.classList.toggle("on", k < i));
          marks.forEach((m, k) => m.classList.toggle("on", k < i));
          stars.textContent = "*".repeat(i);
          pheno.dataset.n = String(i);
          prompt.classList.toggle("off", i > 0);
          punch.classList.toggle("on", i >= 3);
          drawLeaders(i);
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(() => drawLeaders(i));
        },
        describe:[
          "A leader line runs from mark 1 on the report to footnote 1: a *10 call fans out to untested *4, *36 and *49, which were never ruled out if only g.100C>T was tested.",
          "Footnote 2: two gene boxes and a blinking dashed slot; without a copy-number test, a *5 deletion or an extra copy stays invisible.",
          "Footnote 3: the activity-score pin slides from the old 1.5 to 1.25, the edge of normal. With each footnote the solid verdict badge loses its fill, then turns dashed, and now it is a vermilion dashed outline carrying three asterisks. The punchline lands with a spinning asterisk: every asterisk has a footnote.",
        ] }),
      notes:"What: A report reads CYP2D6 *1/*10, normal metabolizer. Three numbered marks open three footnotes, each recalling an earlier slide: which SNVs were tested, whether copy number was tested, and which activity values were used.\nWhy: The review shows that star-allele calls depend on default assignments, copy-number testing and the genotype-to-phenotype rules. PharmVar standardizes the names; reports still have to say what was checked.\nWhen: Leave the final line up: every star has a footnote. Ask the room to read one on their next report.",
    };
  },
});
