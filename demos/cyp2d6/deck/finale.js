window.CracktroDeck.slide({
  id:"finale",
  graph:{ soundtrack:{
    bed:{ instrument:"pad", notes:[50, 57], gain:.01, cutoff:640 },
    recall:{ instrument:"glass", motif:"recall", everyBars:3, gain:.008, cutoff:1700 },
  } },
  scope:true,
  css:`
    .fn-stage { grid-row:1/3; display:grid; grid-template-rows:auto minmax(0,1fr) auto; gap:20px; }
    .fn-report { display:flex; align-items:center; gap:36px; padding:12px 30px 14px; border:3px solid var(--ink); border-radius:14px; background:#fff; justify-self:start; }
    .fn-report .lab { font:700 28px/1.15 ui-monospace,Menlo,monospace; color:var(--ink); letter-spacing:.04em; text-transform:uppercase; }
    .fn-report .lab span { display:block; margin-top:5px; font-size:22px; color:var(--muted); }
    .fn-geno { font:700 78px/1 ui-monospace,Menlo,monospace; letter-spacing:-.04em; }
    .fn-geno .ast { color:var(--verm); }
    .cyp .fn-pheno { font-size:30px; padding:8px 18px; border:4px solid var(--blue-ink); --cr-tween:border-color .7s; }
    .cyp .fn-pheno[data-n="1"], .cyp .fn-pheno[data-n="2"], .cyp .fn-pheno[data-n="3"] { background:#fff; color:var(--blue-ink); }
    .cyp .fn-pheno[data-n="2"] { border-style:dashed; }
    .cyp .fn-pheno[data-n="3"] { border-style:dashed; border-color:var(--verm); color:var(--verm-ink); }
    .fn-stars { margin-left:6px; color:inherit; letter-spacing:.06em; }
    .fn-mid { display:grid; align-items:center; min-height:0; }
    .fn-mid > svg { width:100%; height:auto; max-height:520px; overflow:visible; }
    .fn-note { visibility:hidden; }
    .fn-note.on { visibility:visible; animation: fn-rise .6s .5s cubic-bezier(.3,1.3,.5,1) backwards paused; }
    .fn-tip { opacity:0; }
    .fn-tip.on { opacity:1; animation: fn-pop .5s .6s cubic-bezier(.3,1.6,.5,1) backwards paused; transform-box:fill-box; transform-origin:center; }
    .fn-end { display:grid; min-height:110px; align-items:end; }
    .fn-end > * { grid-area:1/1; }
    .cyp .fn-punch { visibility:hidden; transform-origin:left bottom; }
    .cyp .fn-punch.on { visibility:visible; animation: fn-land .7s cubic-bezier(.3,1.5,.5,1) paused; }
    .cyp .fn-punch h2 { font:700 76px/1 Helvetica,Arial,sans-serif; letter-spacing:-.035em; }
    .cyp .fn-punch span { color:var(--verm); }
    .fn-punch p { margin-top:8px; font:500 42px/1.15 Helvetica,Arial,sans-serif; letter-spacing:0; }
    .fn-prompt { font-size:48px; color:var(--muted); }
    .fn-prompt.off { visibility:hidden; }
    @keyframes fn-pop { from { transform:scale(0); } }
    @keyframes fn-rise { from { opacity:0; transform:translateX(30px); } to { opacity:1; transform:none; } }
    @keyframes fn-land { from { opacity:0; transform:scale(.8); } to { opacity:1; transform:none; } }
    :is(.cr-still, .motion-off) :is(.fn-note, .fn-tip, .fn-punch).on { animation:none; }
    :is(.cr-still, .motion-off) .fn-pheno { --cr-tween:none; }
    @media (prefers-reduced-motion: reduce) {
      :is(.fn-note, .fn-tip, .fn-punch).on { animation:none; }
      .cyp .fn-pheno { --cr-tween:none; }
    }
  `,
  build({ h, s, stepper, preview, cypFoot, sample }) {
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
    const scores = thumb("Older activity score: 1.5. Revised activity score: 1.25.",
      ...[[23, "Older", "1.5"], [56, "Revised", "1.25"]].map(([y, label, value]) => s("g", {},
        s("rect", { x:2, y, width:210, height:31, rx:6, fill:"#fff", stroke:"var(--ink)", "stroke-width":2 }),
        s("text", { x:13, y:y + 22, "font-size":20, fill:"var(--ink)", ...mono }, label),
        s("text", { x:201, y:y + 22, "text-anchor":"end", "font-size":22, fill:"var(--ink)", ...mono }, value))));
    const note = (n, art, title, detail) => {
      art.setAttribute("x", RX); art.setAttribute("y", rowY[n - 1] - 64);
      art.setAttribute("width", 280); art.setAttribute("height", 128);
      return s("g", { class:"fn-note" }, art,
        s("text", { x:RX + 310, y:rowY[n - 1] - 8, "font-size":42, "font-weight":700, fill:"var(--verm-ink)" }, title),
        s("text", { x:RX + 310, y:rowY[n - 1] + 33, "font-size":34, fill:"var(--ink)" }, detail));
    };
    const notes = [
      note(1, fan, "Which variants were tested?", "One variant alone can't distinguish these alleles."),
      note(2, copies, "Was copy number measured?", "No count: deletions or extra copies may be missed."),
      note(3, scores, "Activity score (unitless)", "Revised *10 value: 0.25. Normal starts at 1.25."),
    ];
    const star = s("svg", { viewBox:"0 0 1720 480", role:"img", "aria-label":"A giant asterisk drawn one stroke per report footnote. Each numbered stroke leads to its own footnote." },
      ...ghost, ...strokes, ...leaders, ...tips, ...notes);
    const punch = h("div", { class:"fn-punch" },
      h("h2", {}, "Every ", h("span", {}, "*"), " has a footnote."),
      h("p", {}, "Check what was tested, measured and assumed before trusting the label."));
    const prompt = h("p", { class:"fn-prompt" }, "What would you need to know before trusting this?");
    const el = h("section", { class:"slide cyp" },
      h("div", { class:"fn-stage" },
        preview(h("div", { class:"fn-report" }, h("p", { class:"lab" }, "Fictional report", h("span", {}, "CYP2D6")), geno, pheno), "title"),
        h("div", { class:"fn-mid" }, preview(star, "visual", undefined, [0, 0, .36, 1])),
        h("div", { class:"fn-end" }, prompt, punch)),
      cypFoot(h, "Figures 2, 1 and 5A · CPIC–DPWG genotype-to-phenotype consensus", "Nofziger et al. (2020)"));
    let shown = 0;
    return { group:"finale", el,
      ...stepper(3, { el,
        onStep(i) {
          const still = el.closest(".cr-still, .motion-off") || matchMedia("(prefers-reduced-motion: reduce)").matches;
          notes.forEach((c, k) => c.classList.toggle("on", k < i));
          tips.forEach((t, k) => t.classList.toggle("on", k < i));
          [strokes, leaders].forEach((set, j) => set.forEach((p, k) => {
            p.setAttribute("stroke-dashoffset", k < i ? 0 : 1);
            if (k < i && k >= shown && !still) sample(p, [{ strokeDashoffset:1 }, { strokeDashoffset:0 }], { duration:700, delay:j * 450, easing:"cubic-bezier(.5,0,.3,1)", fill:"backwards" });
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
          "Footnote 3 completes the asterisk: with *10 revised from 0.5 to 0.25, the unitless activity score goes from 1.5 to 1.25, the lower end of normal. Check what was tested, measured and assumed before trusting the label.",
        ] }),
      notes:"What: A fictional report reads CYP2D6 *1/*10, normal metabolizer. Each footnote adds one stroke to the asterisk: variants tested, copy number measured and activity values assumed.\nWhy: The review shows that test design limits allele calls and that translation rules determine how those calls become a phenotype label.\nWhen: Leave the checklist up. Ask the room what they would check before trusting the label.",
    };
  },
});
