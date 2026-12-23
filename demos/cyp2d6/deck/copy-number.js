window.CracktroDeck.slide({
  id:"copy-number",
  experience:{ soundtrack:{
    partials:{ instrument:"pad", notes:[62, 69], gain:.006, cutoff:1400 },
    copies:{ instrument:"glass", notes:[74, 81], gain:.007, cutoff:2400, cue:{ step:2 } },
  } },
  scope:true,
  css:`
    .cn-body { align-self:center; display:grid; justify-items:center; }
    .cn-body svg { width:1400px; max-width:100%; height:auto; overflow:visible; }

    .cn-gene { transition:transform .7s cubic-bezier(.3,1.2,.5,1), opacity .45s; transform-box:fill-box; transform-origin:center; }
    .cn-gene.gone { opacity:0; transform:translateY(-120px) rotate(-8deg); animation:cn-lift .75s ease-in both; }
    @keyframes cn-lift { from { opacity:1; transform:none; } 40% { opacity:1; transform:translateY(-30px) rotate(-4deg); } to { opacity:0; transform:translateY(-120px) rotate(-8deg); } }
    .cn-gene.extra { opacity:0; transform:translateX(-150px); }
    .cn-gene.extra.on { opacity:1; transform:none; animation:cn-copy .8s cubic-bezier(.3,1.3,.5,1) both; }
    @keyframes cn-copy { from { opacity:0; transform:translateX(200px); } 30% { opacity:1; } to { opacity:1; transform:none; } }
  `,
  build({ h, s, stepper, cypHead, cypFoot, cypGlide }) {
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
    const AX = v => 180 + v * 260;
    const units = [0, 1, 2].map(k => s("g", { style:"transform:scale(1, 1)" },
      s("rect", { x:AX(k) + 3, y:410, width:254, height:44, rx:6, fill:"#d6e8f5", stroke:"var(--blue-ink)", "stroke-width":3 }),
      s("text", { x:AX(k) + 130, y:440, "text-anchor":"middle", "font-size":22, "font-weight":700, fill:"var(--blue-ink)" }, ["+1 · chrom 1", "+1 · chrom 2", "+1 · duplicate"][k])));
    const readout = s("text", { x:AX(2) + 18, y:446, "font-size":34, "font-weight":700, fill:"var(--ink)", "font-family":"ui-monospace,Menlo,monospace" });
    const meter = s("g", {},
      s("text", { x:0, y:440, "font-size":24, "font-weight":700, fill:"var(--muted)", "font-family":"ui-monospace,Menlo,monospace" }, "AS"),
      ...units, readout,
      s("rect", { x:AX(0), y:462, width:AX(1.25) - AX(0), height:16, fill:"var(--orange)" }),
      s("rect", { x:AX(1.25), y:462, width:AX(2.25) - AX(1.25), height:16, fill:"var(--blue)" }),
      s("rect", { x:AX(2.25), y:462, width:AX(3.2) - AX(2.25), height:16, fill:"var(--purple)" }),
      ...[0, 1, 2, 3].map(v => s("text", { x:AX(v), y:506, "text-anchor":"middle", "font-size":22, fill:"var(--muted)", "font-family":"ui-monospace,Menlo,monospace" }, String(v))),
      ...[[0.62, "IM", "var(--orange-ink)"], [1.75, "NM", "var(--blue-ink)"], [2.72, "UM", "var(--purple-ink)"]].map(([v, t, c]) =>
        s("text", { x:AX(v), y:540, "text-anchor":"middle", "font-size":26, "font-weight":700, fill:c }, t)));
    const svg = s("svg", { viewBox:"0 0 1400 560", role:"img",
      "aria-label":"Two chromosome tracks of the CYP2D locus with CYP2D6, the look-alike CYP2D7 and the CYP2D8 pseudogene. Copy-number changes delete or duplicate the CYP2D6 box. Below, each working CYP2D6 copy adds one labelled activity-score unit; the units stack onto a ruler with intermediate, normal and ultrarapid zones, and the call is written at the end of the stack." },
      track(100, "Chrom 1"), track(290, "Chrom 2"),
      ...[dupA, keepA, gene(700, 100, "d7"), gene(940, 100, "d8"), keepB, gene(700, 290, "d7"), gene(940, 290, "d8")].map(g => g.wrap),
      s("text", { x:700, y:200, "font-size":22, fill:"var(--verm-ink)", "font-family":"ui-monospace,Menlo,monospace" }, "look-alike neighbour"),
      meter);
    const states = [
      [2, "*1/*1", "1 + 1 = 2", "nm", "Normal"],
      [1, "*1/*5", "1 + 0 = 1", "im", "Intermediate"],
      [3, "*1×2/*1", "2 + 1 = 3", "um", "Ultrarapid"],
    ];
    const paint = k => {
      const [n, g, , code] = states[k];
      keepB.classList.toggle("gone", n === 1);
      units.forEach((u, j) => {
        u.style.transformOrigin = `${AX(j)}px 0px`;
        cypGlide(u, `scale(${j < n ? 1 : 0.0001}, 1)`, 700, "cubic-bezier(.4,0,.2,1)");
      });
      dupA.classList.toggle("on", n === 3);
      readout.textContent = `${g} · AS ${n} → ${code.toUpperCase()}`;
      readout.setAttribute("fill", `var(--${{ im:"orange", nm:"blue", um:"purple" }[code]}-ink)`);
      cypGlide(readout, `translate(${AX(n) - AX(2)}px, 0px)`, 700, "cubic-bezier(.4,0,.2,1)");
      if (!el.closest(".cr-still, .motion-off") && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        readout.animate([{ opacity:0 }, { opacity:0, offset:.8 }, { opacity:1 }], { duration:900 });
        if (n === 3) [dupA.wrap, units[2]].forEach(g => g.animate([{ opacity:1 }, { opacity:.35 }, { opacity:1 }, { opacity:.35 }, { opacity:1 }], { duration:1200, delay:700 }));
      }
    };
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Figure 1 · structural variants", "Count the copies, or the score is wrong.",
        "An SNV test reads *1/*1. A copy-number test decides what that really means."),
      h("div", { class:"cn-body" }, svg),
      cypFoot(h, "Schematic, not to scale · redrawn from Figures 1 and 5A"));
    const nav = stepper(2, { el, onStep(i) { paint(i); },
      describe:[
        "One copy: chromosome 2's CYP2D6 lifts away, a *5 deletion; its “+1 · chrom 2” unit collapses, the stack shrinks to one unit and the end label reads *1/*5 · AS 1 → IM.",
        "Three copies: a duplicate CYP2D6 slides onto chromosome 1 and pulses together with a third “+1 · duplicate” unit; the stack grows to three units and the end label reads *1×2/*1 · AS 3 → UM.",
      ] });
    return { group:"score", el, ...nav,
      notes:"What: The SNV result is *1/*1 in every case; only the copy-number test changes. One copy means a *5 deletion (AS 1); three copies mean a *1 duplication (AS 3).\nWhy: Figure 1 shows deletions, duplications and CYP2D6–CYP2D7 hybrids. The look-alike CYP2D7 gene sits next door, so tests must avoid amplifying it by mistake, and hybrids can't be listed as simple SNVs.\nWhen: Step through and watch the stack, and the call written at its end, swing from intermediate to ultrarapid.",
    };
  },
});
