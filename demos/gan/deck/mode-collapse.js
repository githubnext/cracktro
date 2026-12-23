window.CracktroDeck.slide({
  id: "mode-collapse",
  scope: true,
  css: `
    .gan-mc [data-only], .gan-mc [data-judge] { display: none; }
    .gan-mc[data-collapsed="no"] [data-only="match"],
    .gan-mc[data-collapsed="yes"] [data-only="collapse"],
    .gan-mc[data-judge-beat="0"] [data-judge="0"],
    .gan-mc[data-judge-beat="1"] [data-judge="1"],
    .gan-mc[data-judge-beat="2"] [data-judge="2"] { display: inline; }
    .gan-mc .mc-route { fill: none; stroke-dasharray: 1; }
    .gan-mc .mc-ink { transition: transform .56s cubic-bezier(.15,.55,.3,1); }
    .gan-mc[data-collapsed="yes"] .mc-ink { transform: translateY(-179px); }
    .gan.active .gan-mc .mc-route { animation: mc-trace .56s cubic-bezier(.15,.55,.3,1) both; }
    @keyframes mc-trace { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    html.motion-off .gan-mc .mc-route, .cr-still .gan-mc .mc-route { animation: none !important; }
    html.motion-off .gan-mc .mc-ink, .cr-still .gan-mc .mc-ink { transition: none; }
    @media (prefers-reduced-motion: reduce) {
      .gan-mc .mc-route { animation: none !important; }
      .gan-mc .mc-ink { transition: none; }
    }
  `,
  build({ h, s, stepper, uid, url, frame, inks }) {
    const text = (x, y, label, size, className = "", extra = {}) => s("text", {
      x, y, class: className, style: `font-size:${size}px`, ...extra,
    }, label);
    const mono = (x, y, label, size = 23, color = "", extra = {}) =>
      text(x, y, label, size, `gan-mono ${color}`, extra);
    const shape = (kind, x, y, r, attrs) => kind === "circle"
      ? s("circle", { cx: x, cy: y, r, ...attrs })
      : s("path", { d: `M${x} ${y-r} L${x+r} ${y} ${x} ${y+r} ${x-r} ${y} Z`, ...attrs });
    const share = (x, y, value, category, color, size = 55) => s("g", {},
      text(x, y, value, size, color, { "font-weight": 800 }),
      mono(x + 2, y + 34, category, 20, "gan-muted"));
    const inputRows = [161, 232, 365, 436];
    const inputGlyphs = [[10, 23, 16], [29, 17, 10], [16, 23, 27], [23, 29, 10]];
    const inputs = inputRows.map((y, i) => s("g", {},
      s("rect", { x: 398, y: y-24, width: 120, height: 48, rx: 5, fill: "var(--gan-panel)", stroke: "var(--gan-rule)" }),
      mono(412, y+9, ["z₁", "z₂", "z₃", "z₄"][i], 27),
      ...inputGlyphs[i].map((height, k) =>
        s("rect", { x: 461+k*14, y: y-height/2, width: 5, height, rx: 1, fill: "var(--gan-muted)" }))));
    const route = (i, end) => s("path", {
      d: `M521 ${inputRows[i]} C611 ${inputRows[i]} 671 ${end} 765 ${end}`,
      pathLength: 1, class: "mc-route", "data-cr-chart-mark": "", "marker-end": url("ink-tip"),
      stroke: "var(--gan-model)", "stroke-width": 4,
    });
    const judgeRows = [
      { title: "OPTIMAL JUDGE", accuracy: "50%", scores: ["D* = 1/2", "D* = 1/2"],
        choices: ["TIE", "TIE"], note: "Shape cannot reveal the source." },
      { title: "BLIND JUDGE", accuracy: "50%", scores: ["D = 1/2", "D = 1/2"],
        choices: ["GUESS", "GUESS"], note: "Ignores shape and guesses at random." },
      { title: "OPTIMAL JUDGE", accuracy: "75%", scores: ["D* = 1/3", "D* = 1"],
        choices: ["FAKE", "REAL"], note: "2/4 fake circles + 1/4 real diamonds" },
    ];
    const judgeFace = ({ title, accuracy, scores, choices, note }, i) => s("g", { "data-judge": i },
      mono(1121, 138, title, 26, "gan-gold"),
      s("g", { class: "gan-enter", "data-cr-chart-mark": "" },
        text(1120, 257, accuracy, 101, "gan-gold", { "font-weight": 850 })),
      mono(1121, 302, "HARD-LABEL ACCURACY", 24),
      mono(1296, 347, "P(REAL)", 17, "gan-muted"),
      ...["circle", "diamond"].map((kind, j) => {
        const y = 371 + 60*j;
        return s("g", {},
          shape(kind, 1133, y-8, 12, { fill: "none", stroke: "var(--gan-gold)", "stroke-width": 3 }),
          mono(1158, y, kind.toUpperCase(), 21, "gan-muted"),
          mono(1296, y, scores[j], 23, "gan-gold"),
          mono(1541, y, choices[j], 20, "", { "text-anchor": "end" }));
      }),
      text(1121, 488, note, 22, "gan-muted", { "font-weight": 550 }));
    const stage = s("svg", {
      class: "gan-art gan-mc", viewBox: "0 0 1600 580", role: "img", "data-cr-chart": "",
    },
      s("defs", {},
        s("marker", { id: uid("ink-tip"), viewBox: "0 0 12 12", refX: 9, refY: 6, markerWidth: 4, markerHeight: 4, orient: "auto" },
          s("path", { d: "M0 0 L12 6 0 12Z", fill: "var(--gan-model)" })),
        s("pattern", { id: uid("unused-ink"), width: 13, height: 13, patternUnits: "userSpaceOnUse" },
          s("path", { d: "M-3 3L3 -3 M0 13L13 0 M10 16L16 10", stroke: "var(--gan-model)", "stroke-width": 2, opacity: .36 }))),
      mono(20, 33, "SYNTHETIC · EXACT TOY CALCULATION", 23, "gan-muted"),
      mono(1575, 33, "JUDGE DRAWS: 50% REAL / 50% GENERATED", 23, "gan-gold", { "text-anchor": "end" }),
      s("path", { d: "M20 53H1580 M358 76V510 M1073 76V510 M20 523H1580", stroke: "var(--gan-rule)", fill: "none", "stroke-width": 2 }),
      mono(20, 99, "FIXED REAL TARGET", 24, "gan-data"),
      shape("circle", 94, 197, 67, { class: "gan-data" }),
      shape("diamond", 94, 401, 75, { class: "gan-data" }),
      share(185, 204, "50%", "CIRCLES", "gan-data"),
      share(185, 408, "50%", "DIAMONDS", "gan-data"),
      mono(398, 99, "DISTINCT z INPUTS", 23, "gan-muted"),
      mono(782, 99, "GENERATED MIX", 24, "gan-model"),
      ...inputs,
      route(0, 170),
      route(1, 225),
      s("g", { "data-only": "match" }, route(2, 374), route(3, 429)),
      s("g", { "data-only": "collapse" }, route(2, 195), route(3, 250)),
      s("g", { class: "mc-ink", "aria-hidden": "true" },
        s("circle", { cx: 765, cy: 374, r: 7, fill: "var(--gan-gold)" }),
        s("circle", { cx: 765, cy: 429, r: 7, fill: "var(--gan-gold)" })),
      shape("circle", 841, 197, 67, { class: "gan-model" }),
      s("g", { "data-only": "match" },
        shape("diamond", 841, 401, 75, { class: "gan-model" }),
        share(928, 204, "50%", "CIRCLES", "gan-model", 46),
        share(928, 408, "50%", "DIAMONDS", "gan-model", 46)),
      s("g", { "data-only": "collapse" },
        shape("diamond", 841, 401, 75, { fill: url("unused-ink"), stroke: "var(--gan-model)", "stroke-width": 3, "stroke-dasharray": "8 8" }),
        share(928, 204, "100%", "CIRCLES", "gan-model", 46),
        share(928, 408, "0%", "DIAMONDS", "gan-model", 46)),
      s("path", { d: "M1100 76H1536L1580 120V505H1100Z", fill: "var(--gan-panel)", stroke: "var(--gan-gold)", "stroke-width": 2 }),
      s("path", { d: "M1536 76V120H1580 M1121 326H1557 M1121 394H1557", fill: "none", stroke: "var(--gan-rule)", "stroke-width": 2 }),
      ...judgeRows.map(judgeFace),
      s("g", { "data-only": "match" },
        mono(20, 562, "MATCHED MIX", 23, "gan-data"),
        text(263, 562, "Both categories have the right share of the output.", 28)),
      s("g", { "data-only": "collapse" },
        mono(20, 562, "HALF THE MASS MISSING", 23, "gan-model"),
        text(367, 562, "Realistic circles still omit every diamond.", 28)));
    const el = frame("Stress test / mode collapse", "Good samples can hide a missing mode",
      "Keep the real target fixed. Change G, then retest with a better judge.", stage,
      h("span", {}, "Goodfellow et al. (2014) · ",
        h("a", { href: "https://arxiv.org/pdf/1406.2661v1#page=7" }, "§6, p. 7"), " · ",
        h("a", { href: "https://arxiv.org/pdf/1406.2661v1#page=4" }, "§4.1, Prop. 1, p. 4")));
    const descriptions = [
      "Synthetic starting point: both the real target and the generator are half circles and half diamonds. On balanced real and generated draws even the optimal judge is at chance, 50 percent accuracy.",
      "Different latent inputs now all make circles. The real target is unchanged, and the blind judge guesses for 50 percent accuracy. Realistic circles still omit the diamond category, half of the target probability mass.",
      "The real target is still half circles and half diamonds, and the same collapsed generator only makes circles. The optimal judge assigns one third probability of real to a circle and one to a diamond. Calling circles fake and diamonds real gives 75 percent hard-label accuracy on balanced draws.",
    ];
    let mix;
    return {
      el, group: "limits", stepNav: true,
      experience: { soundtrack: inks },
      ambientInputs: () => mix,
      ...stepper(2, {
        el,
        describe: descriptions.slice(1),
        onStep(i) {
          mix = { "--ink-a": [.5, 1, 0][i], "--ink-b": i === 0 ? .5 : 0 };
          stage.dataset.collapsed = i === 0 ? "no" : "yes";
          stage.dataset.judgeBeat = i;
          stage.setAttribute("aria-label", descriptions[i]);
        },
      }),
    };
  },
});
