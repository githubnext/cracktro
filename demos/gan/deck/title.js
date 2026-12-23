window.CracktroDeck.slide({
  id: "title",
  scope: true,
  css: `
    .slide.gan.gan-cover {
      display:grid; grid-template:1fr / minmax(0,.92fr) minmax(0,1.08fr); gap:54px;
      align-items:center; box-sizing:border-box; padding:84px 104px;
    }
    .gan-cover .cover-copy { display:grid; gap:40px; }
    .gan-cover .cover-copy p { margin:0; }
    .gan-cover .cover-edition { color:var(--gan-gold); font:700 24px/1.2 var(--mono); letter-spacing:.13em; }
    .gan-cover .cover-copy h1 { margin:0; color:var(--gan-ink); font:850 120px/.89 var(--display);
      letter-spacing:-.065em; }
    .gan-cover h1 span { display:block; }
    .gan-cover .cover-hook { color:var(--gan-gold); font:780 59px/1.02 var(--sans); max-width:680px; }
    .gan-cover .cover-source { color:var(--gan-muted); font:500 24px/1.35 var(--mono); }
    .gan-cover .cover-art { display:block; width:100%; height:auto; }
    .gan-cover.active .cover-reticle { animation:cover-calibrate 960ms .18s cubic-bezier(.2,.75,.28,1) both; }
    @keyframes cover-calibrate { from { transform:translate(-53px,25px) rotate(-13deg); } }
    .cr-still .cover-reticle, html.motion-off .cover-reticle { animation:none !important; }
    @media (prefers-reduced-motion:reduce) { .gan-cover.active .cover-reticle { animation:none; } }
  `,
  build: ({ h, s, stepper, uid, url, press }) => {
    const stock = "var(--gan-panel)", dark = "var(--gan-bg)", outline = "var(--gan-rule)";
    const mint = "var(--gan-data)", coral = "var(--gan-model)", gold = "var(--gan-gold)";
    const vent = uid("vent");
    const text = (x, y, value, fill, size) => s("text", {
      x, y, fill, "font-size":size, "font-weight":750, "letter-spacing":2,
    }, value);
    const stamps = [
      "M42 25 L63 62 H21 Z",
      "M42 25 L63 46 L42 67 L21 46 Z",
      "M42 26 A20 20 0 1 1 41.99 26 Z",
    ];
    const ticket = (x, y, stamp) => s("g", { transform:`translate(${x} ${y})` },
      s("path", {
        d:"M0 0 H98 V29 Q81 29 81 46 T98 63 V92 H0 V63 Q17 63 17 46 T0 29 Z",
        fill:stock, stroke:outline, "stroke-width":3,
      }),
      s("path", { d:"M70 12 V80", stroke:outline, "stroke-width":2, "stroke-dasharray":"3 6" }),
      s("path", { d:stamp, fill:gold }));
    const art = s("svg", {
      class:"cover-art gan-mono", viewBox:"0 0 940 810", role:"img",
      "aria-label":"Real tickets carry three different stamps. Generated tickets repeat just the diamond, missing the triangle and circle. Both feed an inspection press that sends a training signal back to the generator.",
    },
      s("defs", {}, s("pattern", { id:vent, width:12, height:12, patternUnits:"userSpaceOnUse" },
        s("path", { d:"M-3 3 L3 -3 M0 12 L12 0 M9 15 L15 9", stroke:"#7d633d", "stroke-width":2 })),
        s("marker", { id:uid("feedback-tip"), refX:10, refY:6, viewBox:"0 0 12 12", markerWidth:5, markerHeight:5, orient:"auto" },
          s("path", { d:"M0 0 L12 6 0 12Z", fill:gold }))),
      s("path", { d:"M22 124 H182 M22 124 V155 M22 646 V678 H182 M758 749 H907 V623 M758 59 H907 V185",
        fill:"none", stroke:outline, "stroke-width":2 }),
      s("path", { d:"M24 233 H401 M24 496 H401", fill:"none", stroke:outline, "stroke-width":104 }),
      s("path", { d:"M24 233 H401 M24 496 H401", fill:"none", stroke:dark, "stroke-width":97 }),
      text(35, 162, "REAL DATA VARIES", mint, 25),
      text(35, 425, "GENERATOR REPEATS", coral, 25),
      ...[35, 144, 253].map((x, i) => ticket(x, 187, stamps[i])),
      ...[35, 144, 253].map(x => ticket(x, 450, stamps[1])),
      text(35, 607, "MISSING", coral, 23),
      ...[stamps[0], stamps[2]].map((d, i) => s("path", {
        d, transform:`translate(${158+i*50} 570) scale(.65)`, fill:"none", stroke:coral, "stroke-width":4,
      })),
      s("path", { d:"M422 104 H746 L832 176 V666 L760 725 H422 L354 653 V172 Z",
        fill:"#362333", stroke:"#8a6855", "stroke-width":3 }),
      s("path", { d:"M401 89 H728 L807 157 V641 L734 707 H401 L329 638 V156 Z",
        fill:stock, stroke:gold, "stroke-width":5, "stroke-linejoin":"round" }),
      s("path", { d:"M402 112 H717 L779 164 V213 H354 V161 Z",
        fill:dark, stroke:outline, "stroke-width":2 }),
      text(403, 181, "LEARNING JUDGE", gold, 33),
      s("rect", { x:352, y:238, width:42, height:265, rx:20, fill:dark, stroke:outline, "stroke-width":3 }),
      s("path", { d:"M350 248 H397 M350 491 H397", stroke:gold, "stroke-width":7 }),
      s("path", { d:"M394 246 L447 303 M394 491 L447 435", stroke:gold, "stroke-width":3, fill:"none" }),
      s("circle", { cx:560, cy:370, r:143, fill:"#2b1d34", stroke:"#8a6855", "stroke-width":2 }),
      s("circle", { cx:560, cy:370, r:127, fill:dark, stroke:gold, "stroke-width":9 }),
      s("circle", { cx:560, cy:370, r:101, fill:"#281a32", stroke:"#997b56", "stroke-width":2 }),
      s("circle", { cx:560, cy:370, r:82, fill:"none", stroke:gold, "stroke-width":2, "stroke-dasharray":"2 8" }),
      s("circle", { cx:560, cy:370, r:44, fill:"none", stroke:"#a28765", "stroke-width":4 }),
      s("path", { d:"M570 352 L588 370 L570 388 L552 370 Z", fill:gold }),
      s("g", { transform:"translate(570 370)" }, s("g", { class:"cover-reticle" },
        s("path", { d:"M-84 0 H-29 M29 0 H84 M0 -84 V-29 M0 29 V84",
          fill:"none", stroke:gold, "stroke-width":5 }),
        s("circle", { r:25, fill:"none", stroke:gold, "stroke-width":4 }))),
      s("path", { d:"M701 370 H755", stroke:gold, "stroke-width":3, "stroke-dasharray":"5 7" }),
      s("path", { d:"M753 321 H928 L917 340 L928 359 L917 378 L928 397 L917 419 H753 Z",
        fill:stock, stroke:outline, "stroke-width":3 }),
      text(773, 381, "REAL?", gold, 38),
      s("path", { d:"M410 553 H724 L767 597 V628 L725 666 H413 L368 625 V597 Z",
        fill:`url(#${vent})`, stroke:"#8a6855", "stroke-width":2 }),
      s("rect", { x:479, y:582, width:162, height:57, rx:5, fill:dark, stroke:gold, "stroke-width":2 }),
      text(499, 620, "JUDGE D", gold, 26),
      s("path", { d:"M377 654 H345 Q315 654 315 624 V567", stroke:gold, fill:"none", "stroke-width":4,
        "marker-end":url("feedback-tip") }),
      text(150, 710, "TRAINING SIGNAL", gold, 22));

    const el = h("section", { class:"slide gan gan-cover" },
      h("div", { class:"cover-copy" },
        h("p", { class:"cover-edition" }, "THE PRINT LAB / PAPER STUDY"),
        h("h1", {}, h("span", {}, "Generative"), " ", h("span", {}, "Adversarial"), " ", h("span", {}, "Nets")),
        h("p", { class:"cover-hook" }, "Convincing prints can miss whole categories."),
        h("p", { class:"cover-source" }, "Goodfellow et al. · arXiv:1406.2661v1 · 2014")),
      art);
    return {
      el, group:"intro", ...stepper(0, { el }),
      experience: {
        soundtrack: {
          press,
          ink: { instrument: "bloom", motif: ["offset", "impression"], everyBars: 3, gain: .08, cutoff: 1250 },
        },
      },
      notes:"What: Two streams feed one learned judge: real data and samples made by the generator.\nWhy: The judge supplies the training signal that the generator uses; the judge itself changes as training goes on.\nWhen: Ask the hook before naming the two networks.",
    };
  },
});
