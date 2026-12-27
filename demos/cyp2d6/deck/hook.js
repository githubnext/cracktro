window.CracktroDeck.slide({
  id:"hook",
  graph:{ soundtrack:{
    bed:{ instrument:"pad", notes:[50, 57], gain:.012, cutoff:760 },
    labA:{ instrument:"glass", motif:"footnote", everyBars:2, pan:-.45, gain:.009, cutoff:2200 },
    labB:{ instrument:"glass", motif:"echo", everyBars:2, transpose:-12, pan:.45, gain:.008, cutoff:2200 },
  } },
  scope:true,
  css:`
    .hook-stage { width:100%; height:100%; min-height:0; }
    .hook-nm, .hook-im { opacity:0; --cr-tween:transform .42s ease-out, opacity .28s; }
    .hook-nm { transform:translateX(70px); }
    .hook-im { transform:translateX(-70px); }
    .hook-stage:is([data-step="1"], [data-step="2"]) :is(.hook-nm, .hook-im) { opacity:1; transform:none; }
    .hook-stage[data-step="2"] .hook-im { transform:translate(-52px, 110px); transition-delay:.3s; }
    .hook-stage[data-step="2"] .hook-nm { transform:translateX(-148px); transition-delay:.3s; }
    .hook-pin { --cr-tween:transform .52s cubic-bezier(.5,0,.75,.45); }
    .hook-stage[data-step="2"] .hook-pin { transform:translateY(302px); transition-delay:.2s; }
    .hook-ruler { opacity:0; transform:translateY(44px); --cr-tween:transform .42s ease-out, opacity .28s; }
    .hook-stage[data-step="2"] .hook-ruler { opacity:1; transform:none; }
    .hook-bit { --cr-tween:transform .38s ease, opacity .38s; transform-box:fill-box; transform-origin:center; }
    .hook-stage[data-step="2"] .hook-bit { transition-delay:.74s; opacity:.78; }
    .hook-stage[data-step="2"] .hook-left { transform:translate(-2px, 112px) rotate(-9deg); }
    .hook-stage[data-step="2"] .hook-right { transform:translate(22px, 132px) rotate(13deg); }
    .hook-ghost, .hook-fork { --cr-tween:opacity .28s; }
    .hook-fork { opacity:0; }
    .hook-stage[data-step="1"] .hook-fork { opacity:1; transition-delay:.3s; }
    .hook-stage[data-step="2"] .hook-ghost { opacity:0; }
    .hook-result { opacity:0; transform:translateY(28px); --cr-tween:transform .34s ease-out, opacity .3s; }
    .hook-stage[data-step="2"] .hook-result { opacity:1; transform:none; transition-delay:.9s; }
  `,
  build({ h, s, uid, url, stepper, preview, cypHead, cypFoot }) {
    const left = uid("hook-left"), right = uid("hook-right");
    const text = (x, y, value, attrs) => s("text", { x, y, fill:"var(--ink)", ...attrs }, value);
    const zone = (x, width, color, label) => s("g", {},
      s("rect", { x, y:400, width, height:110, fill:color, opacity:".19" }),
      s("path", { d:`M${x} 400h${width}`, stroke:color, "stroke-width":8 }),
      label ? text(x + width / 2, 467, label, { "text-anchor":"middle", "font-size":38, "font-weight":700 }) : null);
    const stamp = [0, 1].map(i => s("g", { class:`hook-bit hook-${i ? "right" : "left"}` },
      s("g", { "clip-path":url(i ? "hook-right" : "hook-left") },
        s("rect", { x:945, y:150, width:494, height:105, rx:13, fill:"var(--paper)", stroke:"var(--verm-ink)", "stroke-width":6 }),
        text(i ? 1318 : 1070, i ? 212 : 219, i ? "EARLIER LABEL" : "NORMAL", {
          "text-anchor":"middle", "font-size":i ? 28 : 43, "font-weight":800, fill:"var(--verm-ink)",
        }))));
    const stage = s("svg", { class:"hook-stage", viewBox:"0 0 1700 680", role:"img" },
      s("defs", {},
        s("clipPath", { id:left }, s("path", { d:"M875 85H1190l13 86 -23 28 31 25 -15 25 4 88H875Z" })),
        s("clipPath", { id:right }, s("path", { d:"M1190 85H1510V337H1200l-4 -88 15 -25 -31 -25 23 -28Z" }))),
      text(76, 60, "CYP2D6 DIPLOTYPE", { "font-size":27, "font-weight":700, fill:"var(--muted)" }),
      text(76, 111, "*1/*5", { "font-size":54, "font-weight":800 }),
      s("g", { class:"hook-fork" },
        s("path", { d:"M640 106L340 164M640 106L1110 144", fill:"none", stroke:"var(--ink)", "stroke-width":4, "stroke-linecap":"round" }),
        s("circle", { cx:640, cy:106, r:8, fill:"var(--ink)" })),
      s("g", { class:"hook-ghost" },
        s("path", { d:"M262 96C390 96 440 52 548 52m-17 -13 17 13 -17 13", fill:"none", stroke:"var(--blue-ink)", "stroke-width":4, "stroke-linecap":"round", "stroke-linejoin":"round" }),
        s("path", { d:"M80 400H1620M80 382v36", stroke:"var(--muted)", "stroke-width":5, "stroke-linecap":"round" }),
        text(80, 456, "0", { "text-anchor":"middle", "font-size":34 }),
        s("circle", { cx:640, cy:400, r:10, fill:"var(--blue-ink)" }),
        text(640, 456, "1", { "text-anchor":"middle", "font-size":34, "font-weight":800, fill:"var(--blue-ink)" }),
        s("path", { d:"M640 116V392", stroke:"var(--blue-ink)", "stroke-width":4, "stroke-dasharray":"4 14", "stroke-linecap":"round" }),
        text(1620, 378, "ACTIVITY SCORE · WHICH LABEL?", { "text-anchor":"end", "font-size":28, "font-weight":700, fill:"var(--muted)" })),
      s("g", { class:"hook-ruler" },
        zone(95, 685, "var(--blue)", "INTERMEDIATE"),
        zone(780, 560, "var(--muted)", "NORMAL"),
        s("path", { d:"M1340 455h158m-18 -14 18 14 -18 14", stroke:"var(--ink)", "stroke-width":4, fill:"none" }),
        s("path", { d:"M80 419v111m1260 -130v130", stroke:"var(--ink)", "stroke-width":4, fill:"none" }),
        s("path", { d:"M780 130V532", stroke:"var(--ink)", "stroke-width":8, "stroke-linecap":"round" }),
        s("circle", { cx:80, cy:400, r:9, fill:"var(--ink)" }),
        text(80, 568, "0 = poor", { "font-size":34 }),
        text(780, 572, "1.25", { "text-anchor":"middle", "font-size":46, "font-weight":850 }),
        text(1340, 568, "2.25", { "text-anchor":"middle", "font-size":34 }),
        text(1505, 520, "ULTRARAPID", { "text-anchor":"middle", "font-size":28, "font-weight":700 }),
        text(1620, 602, "CPIC–DPWG CONSENSUS ACTIVITY SCORE", { "text-anchor":"end", "font-size":28, "font-weight":700, fill:"var(--muted)" })),
      s("g", { class:"hook-im" },
        s("rect", { x:80, y:150, width:505, height:105, rx:13, fill:"var(--paper)", stroke:"var(--blue-ink)", "stroke-width":6 }),
        text(332, 195, "INTERMEDIATE", { "text-anchor":"middle", "font-size":42, "font-weight":850, fill:"var(--blue-ink)" }),
        text(332, 233, "EARLIER LABEL", { "text-anchor":"middle", "font-size":26, "font-weight":700, fill:"var(--blue-ink)" })),
      s("g", { class:"hook-nm" }, ...stamp),
      s("g", { class:"hook-pin" },
        s("path", { d:"M564 20h152v56l-76 22 -76 -22Z", fill:"var(--paper)", stroke:"var(--blue-ink)", "stroke-width":6 }),
        text(640, 63, "AS 1", { "text-anchor":"middle", "font-size":42, "font-weight":800, fill:"var(--blue-ink)" })),
      text(850, 660, "CONSENSUS: AS 1 IS INTERMEDIATE", { class:"hook-result", "text-anchor":"middle", "font-size":46, "font-weight":850, fill:"var(--blue-ink)" }));
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Genotype-to-phenotype translation", "One score, two labels, until consensus drew the line."),
      preview(stage, "visual"), cypFoot(h, "Genotype-to-phenotype translation · stamps illustrate pre-consensus labels"));
    const labels = [
      "*1/*5 gives activity score 1. The pin waits above the space where the consensus ruler will appear.",
      "Before consensus, the same activity score of 1 could be labelled either intermediate or normal.",
      "The CPIC–DPWG consensus settles it: activity score 1 is intermediate. The pin lands below the 1.25 line, the intermediate label settles into its band, and the normal label cracks against 1.25; the genotype did not change.",
    ];
    return {
      group:"hook", el,
      ...stepper(2, { el, describe:labels.slice(1), onStep(i) {
        stage.dataset.step = i;
        stage.setAttribute("aria-label", labels[i]);
      } }),
      notes:"What: One CYP2D6 *1/*5 diplotype and score produced two historical labels. The consensus puts activity score 1 below the normal boundary.\nWhy: The translation rule changed, not the underlying genotype. A phenotype label without the rule behind it can be ambiguous.\nWhen: Ask what could differ between the reports if the genotype and score already agree.",
    };
  },
});
