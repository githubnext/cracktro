window.CracktroDeck.slide({
  id:"hook",
  experience:{ soundtrack:{
    bed:{ instrument:"pad", notes:[50, 57], gain:.012, cutoff:760 },
    labA:{ instrument:"glass", motif:"footnote", everyBars:2, pan:-.45, gain:.009, cutoff:2200 },
    labB:{ instrument:"glass", motif:"echo", everyBars:2, transpose:-12, pan:.45, gain:.008, cutoff:2200 },
  } },
  scope:true,
  css:`
    .hook-stage { width:100%; height:100%; min-height:0; }
    .hook-nm, .hook-im { opacity:0; transition:transform .42s ease-out, opacity .28s; }
    .hook-nm { transform:translateX(70px); }
    .hook-im { transform:translateX(-70px); }
    .hook-stage[data-step="1"] :is(.hook-nm, .hook-im), .hook-stage[data-step="2"] .hook-nm { opacity:1; transform:none; }
    .hook-stage[data-step="2"] .hook-im { transform:translateY(50px); }
    .hook-pin { transition:transform .52s cubic-bezier(.5,0,.75,.45); }
    .hook-stage[data-step="2"] .hook-pin { transform:translateY(209px); }
    .hook-ruler { opacity:0; transform:translateY(44px); transition:transform .42s ease-out, opacity .28s; }
    .hook-stage[data-step="2"] .hook-ruler { opacity:1; transform:none; }
    .hook-bit { transition:transform .38s ease; transform-box:fill-box; transform-origin:center; }
    .hook-stage[data-step="2"] .hook-bit { transition-delay:.50s; }
    .hook-stage[data-step="2"] .hook-left { transform:translate(-12px, 13px) rotate(-8deg); }
    .hook-stage[data-step="2"] .hook-right { transform:translate(18px, 13px) rotate(12deg); }
    .hook-result { opacity:0; transform:translateY(-28px); transition:transform .34s ease-out, opacity .3s; }
    .hook-stage[data-step="2"] .hook-result { opacity:1; transform:none; transition-delay:.51s; }
  `,
  build({ h, s, uid, url, stepper, cypHead, cypFoot }) {
    const left = uid("hook-left"), right = uid("hook-right");
    const text = (x, y, value, attrs) => s("text", { x, y, fill:"var(--ink)", ...attrs }, value);
    const zone = (x, width, color, label) => s("g", {},
      s("rect", { x, y:350, width, height:96, fill:color, opacity:".19" }),
      s("path", { d:`M${x} 350h${width}`, stroke:color, "stroke-width":8 }),
      text(x + width / 2, 410, label, { "text-anchor":"middle", "font-size":35, "font-weight":700 }));
    const stamp = [0, 1].map(i => s("g", { class:`hook-bit hook-${i ? "right" : "left"}` },
      s("g", { "clip-path":url(i ? "hook-right" : "hook-left") },
        s("rect", { x:945, y:170, width:494, height:105, rx:13, fill:"var(--paper)", stroke:"var(--verm-ink)", "stroke-width":6 }),
        text(i ? 1318 : 1070, i ? 232 : 239, i ? "EARLIER LABEL" : "NORMAL", {
          "text-anchor":"middle", "font-size":i ? 24 : 43, "font-weight":800, fill:"var(--verm-ink)",
        }))));
    const stage = s("svg", { class:"hook-stage", viewBox:"0 0 1700 610", role:"img" },
      s("defs", {},
        s("clipPath", { id:left }, s("path", { d:"M875 105H1190l13 86 -23 28 31 25 -15 25 4 88H875Z" })),
        s("clipPath", { id:right }, s("path", { d:"M1190 105H1510V357H1200l-4 -88 15 -25 -31 -25 23 -28Z" }))),
      text(76, 80, "CYP2D6 DIPLOTYPE", { "font-size":27, "font-weight":700, fill:"var(--muted)" }),
      text(76, 131, "*1/*5", { "font-size":54, "font-weight":800 }),
      s("g", { class:"hook-im" },
        s("rect", { x:80, y:170, width:505, height:105, rx:13, fill:"var(--paper)", stroke:"var(--blue-ink)", "stroke-width":6 }),
        text(332, 215, "INTERMEDIATE", { "text-anchor":"middle", "font-size":42, "font-weight":850, fill:"var(--blue-ink)" }),
        text(332, 251, "EARLIER LABEL", { "text-anchor":"middle", "font-size":22, "font-weight":700, fill:"var(--blue-ink)" })),
      s("g", { class:"hook-nm" }, ...stamp),
      s("g", { class:"hook-ruler" },
        zone(95, 685, "var(--blue)", "INTERMEDIATE"),
        zone(780, 560, "var(--muted)", "NORMAL"),
        s("path", { d:"M1340 395h158m-18 -14 18 14 -18 14", stroke:"var(--ink)", "stroke-width":4, fill:"none" }),
        s("path", { d:"M80 369v92m700 -126v126m560 -126v126", stroke:"var(--ink)", "stroke-width":4, fill:"none" }),
        s("circle", { cx:80, cy:350, r:9, fill:"var(--ink)" }),
        text(80, 498, "0 = poor", { "font-size":30 }),
        text(780, 498, "1.25", { "text-anchor":"middle", "font-size":30 }),
        text(1340, 498, "2.25", { "text-anchor":"middle", "font-size":30 }),
        text(1505, 463, "ULTRARAPID", { "text-anchor":"middle", "font-size":24, "font-weight":700 }),
        text(850, 565, "CPIC–DPWG CONSENSUS ACTIVITY SCORE", { "text-anchor":"middle", "font-size":27, "font-weight":700, fill:"var(--muted)" })),
      s("g", { class:"hook-pin" },
        s("path", { d:"M564 59h152v59l-76 23 -76 -23Z", fill:"var(--paper)", stroke:"var(--blue-ink)", "stroke-width":6 }),
        text(640, 105, "AS 1", { "text-anchor":"middle", "font-size":42, "font-weight":800, fill:"var(--blue-ink)" })),
      text(1192, 134, "SUPERSEDED AT AS 1", { class:"hook-result", "text-anchor":"middle", "font-size":30, "font-weight":800, fill:"var(--verm-ink)" }));
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Genotype-to-phenotype translation", "The same score once produced two labels."),
      stage, cypFoot(h, "Genotype-to-phenotype translation · stamps illustrate pre-consensus labels"));
    const labels = [
      "*1/*5 gives activity score 1. The pin waits above the space where the consensus ruler will appear.",
      "Before consensus, the same activity score of 1 could be labelled either intermediate or normal.",
      "The activity score 1 pin lands below the 1.25 boundary, inside intermediate. The old normal stamp cracks; the genotype did not change.",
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
