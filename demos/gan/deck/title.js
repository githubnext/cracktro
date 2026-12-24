window.CracktroDeck.slide({
  id: "title",
  scope: true,
  css: `
    .slide.gan.gan-cover {
      display:grid; grid-template:1fr / minmax(0,.88fr) minmax(0,1.12fr);
      gap:48px; align-items:center; box-sizing:border-box; padding:84px 104px;
    }
    .gan-cover .cover-copy { display:grid; gap:30px; }
    .gan-cover .cover-edition { color:var(--gan-gold); font:700 23px/1.2 var(--mono); letter-spacing:.13em; }
    .slide.gan-cover .cover-hook { font:850 106px/.94 var(--display); letter-spacing:-.064em; }
    .slide.gan-cover .cover-paper { color:var(--gan-ink); font:740 36px/1.12 var(--sans); letter-spacing:-.025em; }
    .gan-cover .cover-source { color:var(--gan-muted); font:500 23px/1.35 var(--mono); }
    .gan-cover .cover-art { display:block; width:100%; height:auto; }
    .gan-cover.active .cover-stamp { animation: cover-impression 640ms .2s cubic-bezier(.24,.7,.25,1) both paused; }
    @keyframes cover-impression { from { transform:translate(24px,-38px) rotate(13deg); opacity:.2; } }
    .cr-still .cover-stamp, html.motion-off .cover-stamp { animation:none !important; }
    @media (prefers-reduced-motion:reduce) { .gan-cover.active .cover-stamp { animation:none; } }
  `,
  build({ hbib, h, s, stepper, uid, url, press }) {
    const panel = "var(--gan-panel)", bg = "var(--gan-bg)", rule = "var(--gan-rule)";
    const data = "var(--gan-data)", model = "var(--gan-model)", gold = "var(--gan-gold)";
    const text = (x, y, value, fill, size, extra = {}) => s("text", {
      x, y, fill, "font-size":size, "font-weight":760, "letter-spacing":2, ...extra,
    }, value);
    const stamps = [
      "M0 -46 L49 38 H-49 Z",
      "M0 -49 L49 0 0 49 -49 0 Z",
      "M0 -45 A45 45 0 1 1 0 45 A45 45 0 1 1 0 -45 Z",
    ];
    const ticket = (x, y, kind, color, missing = false) => s("g", { transform:`translate(${x} ${y})` },
      s("path", {
        d:"M-111 -88 H111 V-20 A20 20 0 0 0 111 20 V88 H-111 V20 A20 20 0 0 0 -111 -20 Z",
        fill:missing ? bg : panel, stroke:missing ? gold : rule, "stroke-width":missing ? 3 : 2,
        "stroke-dasharray":missing ? "7 9" : null,
      }),
      s("path", { d:stamps[kind], fill:missing ? "none" : color, stroke:missing ? gold : "none",
        "stroke-width":5, "stroke-linejoin":"round", filter:missing ? url("empty-glow") : null }));
    const mini = (x, y) => s("g", { transform:`translate(${x} ${y})` },
      s("rect", { x:-55, y:-36, width:110, height:72, rx:6, fill:panel, stroke:model, "stroke-width":2 }),
      s("path", { d:stamps[1], transform:"scale(.46)", fill:model }));
    const art = s("svg", {
      class:"cover-art gan-mono", viewBox:"0 0 880 790", role:"img",
      "aria-label":"The real batch contains a triangle, diamond, and circle. A learned judge can accept an individual fake diamond, yet the generated batch repeats only that shape. The triangle and circle slots are empty.",
    },
      s("defs", {}, s("filter", { id:uid("empty-glow"), x:"-50%", y:"-50%", width:"200%", height:"200%" },
        s("feGaussianBlur", { stdDeviation:6, result:"halo" }),
        s("feMerge", {}, s("feMergeNode", { in:"halo" }), s("feMergeNode", { in:"SourceGraphic" })))),
      s("path", { d:"M39 87 H839 V526 H39 Z", fill:panel, opacity:.5 }),
      s("path", { d:"M39 87 H142 M736 87 H839 V177 M39 445 V526 H142 M736 526 H839 V445",
        fill:"none", stroke:rule, "stroke-width":3 }),
      text(57, 57, "REAL BATCH", data, 29),
      ...[168, 439, 710].map((x, i) => ticket(x, 183, i, data)),
      text(57, 344, "GENERATED BATCH", model, 29),
      ...[168, 439, 710].map((x, i) => ticket(x, 437, i, model, i !== 1)),
      text(168, 565, "MISSING", gold, 22, { "text-anchor":"middle" }),
      text(710, 565, "MISSING", gold, 22, { "text-anchor":"middle" }),
      s("path", { d:"M439 527 V610 M207 648 H700", stroke:model, opacity:.55, "stroke-width":3,
        "stroke-dasharray":"6 8", fill:"none" }),
      ...[207, 362, 517, 672].map(x => mini(x, 648)),
      s("g", { transform:"translate(715 659) rotate(-12)" },
        s("g", { class:"cover-stamp" },
          s("rect", { x:-108, y:-23, width:216, height:46, rx:7, fill:bg, stroke:gold, "stroke-width":4 }),
          text(0, 6, "JUDGE: LOOKS REAL", gold, 17, { "text-anchor":"middle" }))),
      text(440, 743, "SAME DIAMOND, OVER AND OVER", model, 24, { "text-anchor":"middle" }));

    const el = h("section", { class:"slide gan gan-cover" },
      h("div", { class:"cover-copy" },
        h("p", { class:"cover-edition" }, "THE PRINT LAB / PAPER STUDY"),
        h("h1", { class:"cover-hook" }, "A convincing fake can still miss whole categories."),
        h("h2", { class:"cover-paper" }, "Generative Adversarial Nets"),
        h("p", { class:"cover-source" }, [hbib("goodfellow-2014", "Goodfellow et al."), " · arXiv:1406.2661v1 · 2014"])),
      art);
    return {
      el, group:"intro", ...stepper(0, { el }),
      experience: {
        soundtrack: {
          press,
          ink: { instrument: "bloom", motif: ["offset", "impression"], everyBars: 3, gain: .08, cutoff: 1250 },
        },
      },
      notes:"What: A printed diamond can look real even when the generator never prints the triangle or circle.\nWhy: Judging individual samples and checking what categories the batch covers are different jobs.\nWhen: Ask what the judge can see in one ticket before moving to how it learns.",
    };
  },
});
