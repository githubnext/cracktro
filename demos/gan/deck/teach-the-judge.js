window.CracktroDeck.slide({
  id: "teach-the-judge",
  scope: true,
  css: `
    .gan-art.judge-art text { font-family:var(--mono); }
    .judge-art .judge-move {
      --cr-tween:transform 420ms cubic-bezier(.2,.8,.2,1), opacity 260ms ease;
    }
    .judge-art :is(.judge-phase,.judge-samples,.judge-feedback) { opacity:0; transform:translateY(14px); }
    .judge-art[data-pass="0"] .judge-phase-d,
    .judge-art[data-pass="1"] :is(.judge-phase-g,.judge-feedback),
    .judge-art[data-pass="2"] :is(.judge-phase-sample,.judge-samples) { opacity:1; transform:none; }
    .judge-art[data-pass="1"] .judge-data-lane { opacity:0; transform:translateX(-22px); }
    .judge-art[data-pass="2"] :is(.judge-data-lane,.judge-machine) { opacity:0; transform:translateY(-28px); }
    .judge-art .judge-ticket-flow { transform:translateX(-28px); }
    .judge-art[data-pass="1"] .judge-ticket-flow { transform:translateX(20px); }
    .judge-art[data-pass="2"] .judge-ticket-flow { transform:translateX(67px); }
    .judge-art[data-pass="1"] .judge-d-state { fill:var(--gan-muted); }
    .judge-art[data-pass="1"] .judge-g-state { fill:var(--gan-gold); }
    .cr-still .judge-move, html.motion-off .judge-move { --cr-tween:none; }
    @media (prefers-reduced-motion:reduce) { .judge-art .judge-move { --cr-tween:none; } }
  `,
  build: ({ hbib, h, s, stepper, frame, press }) => {
    const bg = "var(--gan-bg)", bay = "var(--gan-panel)", edge = "var(--gan-rule)", ink = "var(--gan-ink)";
    const mint = "var(--gan-data)", coral = "var(--gan-model)", gold = "var(--gan-gold)", muted = "var(--gan-muted)";
    const text = (x, y, value, fill, size, attrs = {}) => s("text", {
      x, y, fill, "font-size":size, "font-weight":700, ...attrs,
    }, value);
    const path = (d, stroke, attrs = {}) => s("path", {
      d, fill:"none", stroke, "stroke-width":4, "stroke-linecap":"round", "stroke-linejoin":"round", ...attrs,
    });
    const diamond = (x, y) => s("path", {
      d:`M${x} ${y - 19} l19 19 -19 19 -19 -19 z`, fill:coral, stroke:bg, "stroke-width":3,
    });
    const phase = (cls, number, title, caption) => s("g", { class:`judge-phase judge-move ${cls}` },
      text(46, 527, number, gold, 23, { "letter-spacing":2 }),
      text(280, 525, title, ink, 36),
      text(280, 560, caption, muted, 24));

    const gState = text(463, 367, "", muted, 25, { class:"judge-g-state" });
    const dState = text(1289, 374, "", gold, 26, { class:"judge-d-state", "text-anchor":"middle" });
    const art = s("svg", { class:"gan-art judge-art gan-mono", viewBox:"0 0 1600 580", role:"img" },
      s("rect", { x:2, y:2, width:1596, height:576, rx:16, fill:bg, stroke:edge, "stroke-width":2 }),
      path("M28 66 V28 H83 M1517 28 H1572 V66 M28 474 H1572", edge, { "stroke-width":2 }),

      s("g", { class:"judge-data-lane judge-move" },
        text(72, 109, "REAL DATA", mint, 29, { "letter-spacing":2 }),
        path("M72 153 H1030 M1016 140 L1030 153 L1016 166", mint),
        ...[154, 222, 290].map(cx => s("circle", {
          cx, cy:153, r:18, fill:mint, stroke:bg, "stroke-width":3,
        }))),

      text(72, 285, "NOISE z", muted, 29),
      path("M72 325 H306 M292 312 L306 325 L292 338", muted),
      path("M127 318 L142 335 L158 313 L174 330 L191 315 L209 327", muted, { "stroke-width":3 }),
      s("path", { d:"M342 234 H627 L666 274 V371 L629 406 H342 L305 368 V273 Z",
        fill:bay, stroke:coral, "stroke-width":5 }),
      s("path", { d:"M340 249 H627 L651 273 V280 H321 V269 Z", fill:coral, "fill-opacity":.18 }),
      text(347, 362, "G", coral, 94),
      text(463, 322, "GENERATOR", ink, 27, { "letter-spacing":1 }),
      gState,
      path("M665 325 H1030 M1016 312 L1030 325 L1016 338", coral),
      s("g", { class:"judge-ticket-flow judge-move" }, ...[747, 817, 887].map(x => diamond(x, 325))),

      s("g", { class:"judge-machine judge-move" },
        s("path", { d:"M1081 43 H1484 L1546 100 V362 L1494 423 H1081 L1029 368 V98 Z",
          fill:bay, stroke:gold, "stroke-width":5 }),
        s("path", { d:"M1087 62 H1478 L1528 109 V120 H1047 V104 Z", fill:gold }),
        text(1289, 103, "DISCRIMINATOR", bg, 31, { "text-anchor":"middle", "letter-spacing":2 }),
        path("M1030 153 H1085 L1140 218 H1160 M1030 325 H1085 L1140 260 H1160", gold, { "stroke-width":3 }),
        s("circle", { cx:1289, cy:237, r:98, fill:bg, stroke:"#977451", "stroke-width":2 }),
        s("circle", { cx:1289, cy:237, r:78, fill:bay, stroke:gold, "stroke-width":3, "stroke-dasharray":"3 7" }),
        text(1289, 267, "D", gold, 86, { "text-anchor":"middle" }),
        text(1414, 245, "REAL?", gold, 24),
        s("rect", { x:1174, y:341, width:230, height:46, rx:5, fill:bg, stroke:edge, "stroke-width":2 }),
        dState),

      s("g", { class:"judge-feedback judge-move" },
        path("M1234 425 V451 H485 V408 M473 419 L485 407 L497 419", gold, { "stroke-dasharray":"8 8" }),
        s("rect", { x:634, y:425, width:552, height:43, rx:5, fill:bg }),
        text(652, 455, "GRADIENT THROUGH FIXED D", gold, 27, { "letter-spacing":1 })),
      s("g", { class:"judge-samples judge-move" },
        text(1130, 266, "FRESH SAMPLES", coral, 33, { "letter-spacing":1 }),
        path("M1030 325 H1503 M1489 312 L1503 325 L1489 338", coral),
        ...[1110, 1210, 1310, 1410].map(x => diamond(x, 325))),

      phase("judge-phase-d", "01 / TRAIN D", "Learn to tell the two streams apart.", "Update D one or more times. Keep G fixed."),
      phase("judge-phase-g", "02 / TRAIN G", "Train G to make D say “real”.", "Take one G step through fixed D, then repeat both turns."),
      phase("judge-phase-sample", "03 / SAMPLE", "After training, draw fresh noise.", "One forward pass through G per batch. No D needed."));

    const el = frame(
      "TRAINING / TWO TURNS",
      "Teach the judge, then the press",
      "Alternate which network learns and which stays fixed.",
      art,
      [hbib("goodfellow-2014", "Goodfellow et al."), " · §3 · Fig. 1(b,c) · Algorithm 1"],
    );
    const descriptions = [
      "Give the discriminator one or more updates on real data and generated samples while the generator is fixed.",
      "Keep D fixed. Use its gradient to update G once toward outputs D is more likely to call real. Repeat the two training turns.",
      "After training, draw fresh noise and use one forward pass through the generator to produce a batch. The discriminator is not needed.",
    ];
    return {
      el, group:"game",
      experience: {
        soundtrack: {
          press,
          handoff: { instrument: "pluck", notes: [53, 62], gain: .012, cutoff: 1000, cue: { step: 1 } },
        },
      },
      ...stepper(2, {
        el, describe:descriptions.slice(1),
        onStep(i) {
          art.dataset.pass = String(i);
          art.setAttribute("aria-label", descriptions[i]);
          gState.textContent = ["FIXED", "UPDATED", "TRAINED"][i];
          dState.textContent = ["UPDATED", "FIXED", ""][i];
        },
      }),
      notes:"What: Alternate discriminator updates on real and generated samples with generator updates through a fixed discriminator.\nWhy: Freezing D stops its parameters changing, not the gradient with respect to its input.\nWhen: Trace both batches into D, then trace the gradient back to G. End by removing D and drawing fresh noise for sampling.",
    };
  },
});
