window.CracktroDeck.slide({
  id:"finale",
  experience:{ soundtrack:{
    bed:{ instrument:"pad", notes:[50, 57], gain:.01, cutoff:640 },
    recall:{ instrument:"glass", motif:"recall", everyBars:6, gain:.008, cutoff:1700 },
  } },
  scope:true,
  css:`
    .fn-stage { grid-row:1/3; display:grid; grid-template-rows:auto minmax(0,1fr) auto; gap:20px; }
    .fn-report { display:flex; align-items:center; gap:36px; padding:12px 30px 14px; border:3px solid var(--ink); border-radius:14px; background:#fff; justify-self:start; }
    .fn-report .lab { font:700 24px/1.2 ui-monospace,Menlo,monospace; color:var(--muted); letter-spacing:.08em; text-transform:uppercase; }
    .fn-geno { font:700 78px/1 ui-monospace,Menlo,monospace; letter-spacing:-.04em; }
    .fn-geno .ast { color:var(--verm); }
    .cyp .fn-pheno { font-size:30px; padding:8px 18px; border:4px solid var(--blue-ink); transition:border-color .7s; }
    .cyp .fn-pheno[data-n="1"], .cyp .fn-pheno[data-n="2"], .cyp .fn-pheno[data-n="3"] { background:#fff; color:var(--blue-ink); }
    .cyp .fn-pheno[data-n="2"] { border-style:dashed; }
    .cyp .fn-pheno[data-n="3"] { border-style:dashed; border-color:var(--verm); color:var(--verm-ink); }
    .fn-stars { margin-left:6px; color:inherit; letter-spacing:.06em; }
    .fn-mid { display:grid; align-items:center; min-height:0; }
    .fn-mid > svg { width:100%; height:auto; max-height:520px; overflow:visible; }
    .fn-note { opacity:0; }
    .fn-note.on { opacity:1; animation:fn-rise .6s .5s cubic-bezier(.3,1.3,.5,1) backwards; }
    .fn-tip { opacity:0; }
    .fn-tip.on { opacity:1; animation:fn-pop .5s .6s cubic-bezier(.3,1.6,.5,1) backwards; transform-box:fill-box; transform-origin:center; }
    .fn-end { display:grid; min-height:110px; align-items:end; }
    .fn-end > * { grid-area:1/1; }
    .cyp .fn-punch { font:700 96px/1 Helvetica,Arial,sans-serif; letter-spacing:-.035em; opacity:0; transform-origin:left bottom; }
    .cyp .fn-punch.on { opacity:1; animation:fn-land .7s cubic-bezier(.3,1.5,.5,1); }
    .cyp .fn-punch span { color:var(--verm); }
    .fn-prompt { font-size:48px; color:var(--muted); }
    .fn-prompt.off { opacity:0; }
    @keyframes fn-pop { from { transform:scale(0); } }
    @keyframes fn-rise { from { opacity:0; transform:translateX(30px); } to { opacity:1; transform:none; } }
    .cr-still .fn-note.on, .motion-off .fn-note.on { animation:none; }
    @keyframes fn-land { from { opacity:0; transform:scale(.8); } to { opacity:1; transform:none; } }
  `,
  build({ h, s, stepper, cypFoot }) {
    const ast = () => h("span", { class:"ast", "aria-hidden":"true" }, "*");
    const geno = h("p", { class:"fn-geno", "aria-label":"CYP2D6 star 1 slash star 10" }, ast(), "1/", ast(), "10");
    const stars = h("b", { class:"fn-stars", "aria-label":"footnote marks" });
    const pheno = h("span", { class:"pheno pheno-nm fn-pheno" }, "Normal metabolizer", stars);
    const C = 240, R = 205, RX = 580, rowY = [];
    const ends = [60, 0, -60].map(a => [C + R * Math.cos(a * Math.PI / 180), C - R * Math.sin(a * Math.PI / 180)]);
    ends.forEach(([, y]) => rowY.push(y));
    const strokeD = ([x, y]) => `M${2 * C - x} ${2 * C - y}L${x} ${y}`;
    const leaders = ends.map(([x, y]) => s("path", { d:`M${x + 30} ${y}H${RX - 16}`, stroke:"var(--verm)", "stroke-width":4, "stroke-dasharray":"1 1", "stroke-dashoffset":1, pathLength:1 }));
    const ghost = ends.map(e => s("path", { d:strokeD(e), stroke:"#e7eaee", "stroke-width":72, "stroke-linecap":"round" }));
    const strokes = ends.map(e => s("path", { d:strokeD(e), stroke:"var(--verm)", "stroke-width":72, "stroke-linecap":"round", pathLength:1, "stroke-dasharray":"1 1", "stroke-dashoffset":1 }));
    const tips = ends.map(([x, y], n) => s("g", { class:"fn-tip" },
      s("circle", { cx:x, cy:y, r:30, fill:"#fff", stroke:"var(--verm-ink)", "stroke-width":4 }),
      s("text", { x, y:y + 11, "text-anchor":"middle", "font-size":32, "font-weight":700, fill:"var(--verm-ink)", "font-family":"ui-monospace,Menlo,monospace" }, String(n + 1))));

    const mono = { "font-family":"ui-monospace,Menlo,monospace", "font-weight":700 };
    const thumb = (label, ...kids) => s("svg", { viewBox:"0 0 220 100", width:220, height:100, overflow:"visible", "aria-label":label }, ...kids);
    const fan = thumb("A *10 call with untested spokes to *4, *36 and *49.",
      ...[[18, "*4"], [50, "*36"], [82, "*49"]].map(([y, t]) => s("g", {},
        s("path", { d:`M80 50L150 ${y}`, stroke:"var(--muted)", "stroke-width":3 }),
        s("text", { x:158, y:y + 8, "font-size":24, fill:"var(--ink)", "font-style":"italic", ...mono }, t))),
      s("rect", { x:2, y:28, width:78, height:44, rx:8, fill:"#fff", stroke:"var(--ink)", "stroke-width":3 }),
      s("text", { x:41, y:59, "text-anchor":"middle", "font-size":24, fill:"var(--ink)", "font-style":"italic", ...mono }, "*10"));
    const copies = thumb("Two CYP2D6 copies and a dashed slot for a missing or extra copy.",
      s("path", { d:"M0 50H220", stroke:"var(--ink)", "stroke-width":3 }),
      ...[6, 78].map(x => s("rect", { x, y:28, width:62, height:44, rx:7, fill:"var(--gene)", stroke:"var(--ink)", "stroke-width":3 })),
      s("rect", { x:150, y:28, width:62, height:44, rx:7, fill:"#fff", stroke:"var(--verm)", "stroke-width":3, "stroke-dasharray":"7 6" }),
      s("text", { x:181, y:60, "text-anchor":"middle", "font-size":26, fill:"var(--verm-ink)", ...mono }, "±1"));
    const X = v => 10 + (v - 0.6) * 140;
    const ruler = thumb("An activity-score bar where *1/*10 drops from 1.5 to 1.25, the lower edge of normal.",
      s("rect", { x:X(0.6), y:50, width:X(1.25) - X(0.6), height:24, fill:"var(--orange)" }),
      s("rect", { x:X(1.25), y:50, width:X(2) - X(1.25), height:24, fill:"var(--blue)" }),
      s("path", { d:`M${X(1.5)} 38V80`, stroke:"var(--muted)", "stroke-width":3, "stroke-dasharray":"4 4" }),
      s("path", { d:`M${X(1.25)} 30V86`, stroke:"var(--ink)", "stroke-width":5 }),
      s("text", { x:X(1.25), y:22, "text-anchor":"middle", "font-size":22, fill:"var(--ink)", ...mono }, "1.25"),
      s("text", { x:X(1.5) + 6, y:98, "font-size":18, fill:"var(--muted)", ...mono }, "was 1.5"));
    const tsp = (t, attrs = {}) => s("tspan", attrs, t);
    const note = (n, art, ...text) => {
      art.setAttribute("x", RX); art.setAttribute("y", rowY[n - 1] - 64);
      art.setAttribute("width", 280); art.setAttribute("height", 128);
      return s("g", { class:"fn-note" }, art,
        s("text", { x:RX + 310, y:rowY[n - 1] + 13, "font-size":40, fill:"var(--ink)" }, ...text));
    };
    const notes = [
      note(1, fan, tsp("Which SNVs? ", { "font-weight":700, fill:"var(--verm-ink)" }), tsp("*4", { "font-style":"italic" }), tsp(" not ruled out.")),
      note(2, copies, tsp("How many copies? ", { "font-weight":700, fill:"var(--verm-ink)" }), tsp("Not counted.")),
      note(3, ruler, tsp("Which values? ", { "font-weight":700, fill:"var(--verm-ink)" }), tsp("*10", { "font-style":"italic" }), tsp(" = 0.25.")),
    ];
    const zx = 322, zy = -138, zr = 30, ZR = R + 46;
    const tan = sgn => {
      const dx = C - zx, dy = C - zy, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + sgn * Math.asin((ZR - zr) / d) + sgn * Math.PI / 2;
      return [[zx + zr * Math.cos(a), zy + zr * Math.sin(a)], [C + ZR * Math.cos(a), C + ZR * Math.sin(a)]];
    };
    const zoom = s("g", { "aria-hidden":"true", stroke:"var(--muted)", "stroke-width":3, fill:"none", "stroke-dasharray":"10 8" },
      s("circle", { cx:zx, cy:zy, r:zr }), s("circle", { cx:C, cy:C, r:ZR }),
      ...[1, -1].map(g => { const [[x1, y1], [x2, y2]] = tan(g); return s("path", { d:`M${x1} ${y1}L${x2} ${y2}` }); }));
    const star = s("svg", { viewBox:"0 0 1720 480", role:"img", "aria-label":"The asterisk of *10 on the report, zoomed into a giant asterisk drawn one stroke per footnote. Each stroke's numbered tip points along a leader line to its footnote: which SNVs were tested, how many copies were counted, and which activity values were used." },
      zoom, ...ghost, ...strokes, ...leaders, ...tips, ...notes);
    const punch = h("h2", { class:"fn-punch" }, "Every ", h("span", {}, "*"), " has a footnote.");
    const prompt = h("p", { class:"fn-prompt" }, "What would you need to know before trusting this?");
    const el = h("section", { class:"slide cyp" },
      h("div", { class:"fn-stage" },
        h("div", { class:"fn-report" }, h("p", { class:"lab" }, "CYP2D6"), h("span", {}, geno), pheno),
        h("div", { class:"fn-mid" }, star),
        h("div", { class:"fn-end" }, prompt, punch)),
      cypFoot(h, "Fictional report · footnotes recall Figure 2, Figures 1 and 5A, and the CPIC–DPWG activity values"));
    let shown = 0;
    return { group:"finale", el,
      ...stepper(3, { el,
        onStep(i) {
          const still = el.closest(".cr-still, .motion-off") || matchMedia("(prefers-reduced-motion: reduce)").matches;
          notes.forEach((c, k) => c.classList.toggle("on", k < i));
          tips.forEach((t, k) => t.classList.toggle("on", k < i));
          [strokes, leaders].forEach((set, j) => set.forEach((p, k) => {
            p.setAttribute("stroke-dashoffset", k < i ? 0 : 1);
            if (k < i && k >= shown && !still) p.animate([{ strokeDashoffset:1 }, { strokeDashoffset:0 }], { duration:700, delay:j * 450, easing:"cubic-bezier(.5,0,.3,1)", fill:"backwards" });
          }));
          shown = i;
          stars.textContent = "*".repeat(i);
          pheno.dataset.n = String(i);
          prompt.classList.toggle("off", i > 0);
          punch.classList.toggle("on", i >= 3);
        },
        describe:[
          "Footnote 1 draws the first stroke of a giant asterisk, and a leader runs from its numbered tip to the first footnote: if only g.100C>T was tested, *4, *36 and *49 were never ruled out. The verdict badge loses its solid fill.",
          "Footnote 2 draws the second stroke: without a copy-number test, a *5 deletion or an extra copy stays hidden. The badge outline turns dashed.",
          "Footnote 3 completes the asterisk: *10 now counts 0.25, so AS 1.25 sits on the edge of normal. The badge becomes a vermilion dashed outline carrying three asterisks, and the punchline lands: every asterisk has a footnote.",
        ] }),
      notes:"What: A report reads CYP2D6 *1/*10, normal metabolizer. Each footnote draws one stroke of a giant asterisk and weakens the verdict badge: which SNVs were tested, whether copy number was tested, and which activity values were used.\nWhy: The review shows that star-allele calls depend on default assignments, copy-number testing and the genotype-to-phenotype rules. PharmVar standardizes the names; reports still have to say what was checked.\nWhen: Leave the final line up: every star has a footnote. Ask the room to read one on their next report.",
    };
  },
});
