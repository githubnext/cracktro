(() => {
  const css = `
    .slide.gan {
      --gan-bg: #100e1d; --gan-panel: #201b32; --gan-ink: #fbf6ed; --gan-muted: #c1b6d5;
      --gan-data: #78ebba; --gan-model: #ff9a9f; --gan-gold: #ffd47b; --gan-rule: #605370;
      display: grid; grid-template-rows: auto auto auto minmax(0, 1fr) auto; gap: 14px;
      padding: 62px 132px 104px; background: var(--gan-bg); color: var(--gan-ink);
      font: 400 33px/1.28 system-ui, sans-serif;
    }
    .slide.gan h1, .slide.gan h2 { margin: 0; color: inherit; font: 790 76px/.99 system-ui, sans-serif; letter-spacing: -.055em; text-transform: none; }
    .slide.gan h1 { font-size: 112px; }
    .slide.gan p { margin: 0; }
    .gan-kicker, .gan-foot, .gan-mono { font: 700 24px/1.25 ui-monospace, monospace; letter-spacing: .045em; }
    .gan-kicker { color: var(--gan-gold); text-transform: uppercase; }
    .gan-lead { color: var(--gan-muted); max-width: 62ch; }
    .gan-foot { border-top: 2px solid var(--gan-rule); color: var(--gan-muted); padding-top: 12px; }
    .gan-stage { min-width: 0; min-height: 0; }
    .gan-stage > .gan-art { width: 100%; height: 100%; }
    .gan-art { display: block; min-width: 0; min-height: 0; fill: var(--gan-ink); }
    .gan-art text { font-family: system-ui, sans-serif; }
    .gan-art .gan-mono { font-family: ui-monospace, monospace; }
    .gan-data { fill: var(--gan-data); color: var(--gan-data); }
    .gan-model { fill: var(--gan-model); color: var(--gan-model); }
    .gan-gold { fill: var(--gan-gold); color: var(--gan-gold); }
    .gan-muted { fill: var(--gan-muted); color: var(--gan-muted); }
    .gan a { color: var(--gan-data); text-underline-offset: .15em; }
    .gan :is(a, button, input):focus-visible { outline: 4px solid var(--gan-gold); outline-offset: 6px; }
    .gan input[type="range"] { accent-color: var(--gan-model); }
    .gan-move { --cr-tween: transform .6s cubic-bezier(.2,.7,.25,1); }
    .gan.active .gan-enter { animation: gan-in .62s cubic-bezier(.2,.7,.25,1) both paused; }
    .gan.active .gan-type { animation: gan-type .38s steps(18, end) both paused; }
    .slide.gan-cover { grid-template: 1fr / .9fr 1.1fr; align-items: center; gap: 42px; }
    .gan-cover > div { min-width: 0; }
    .gan-cover > .gan-art { width: 100%; }
    @keyframes gan-in { from { opacity: 0; transform: translateX(-36px); } to { opacity: 1; transform: none; } }
    @keyframes gan-type { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
    html.motion-off .gan :is(.gan-move,.gan-enter,.gan-type), .gan.cr-still :is(.gan-move,.gan-enter,.gan-type) { animation: none; --cr-tween: none; }
    @media (prefers-reduced-motion: reduce) {
      .gan :is(.gan-move,.gan-enter,.gan-type) { animation: none; --cr-tween: none; }
    }
  `;
  const theme = {
    base: [16, 14, 29], pal: ["#181329", "#252039", "#2a2037", "#100e1d"],
    grid: [193, 182, 213, .026, .09], accent: ["#78ebba", "#ff9a9f", "#ffd47b"], cell: 45, ang: 0, prog: [.03],
  };
  // Two inks: a print room in F Dorian. A dry F–D sixth and its inverted reply
  // become two sustained inks. Their levels follow the generator, not D's verdict.
  // Collapse takes one away; the judge's arithmetic and the paper audit get silence.
  const press = { instrument: "air", gain: .012, cutoff: 540 };
  const inks = {
    circles: { instrument: "pad", notes: [53], pan: -.32, cutoff: 610,
      bind: { gain: { source: "--ink-a", range: [0, .044], smooth: .15 } } },
    diamonds: { instrument: "pad", notes: [62], pan: .32, cutoff: 610,
      bind: { gain: { source: "--ink-b", range: [0, .044], smooth: .15 } } },
  };
  const soundtrack = {
    seed: 2014, bpm: 88, key: "F", scale: "dorian",
    motifs: {
      impression: { degrees: [8, 13, null, 12, 10, null, 9, 8] },
      offset: { degrees: [13, 8, null, 9, 10, null, 12, 13] },
      overprint: { degrees: [13, 8, null, 9, 12, 10, 9, null] },
      roller: { degrees: [1, null, null, 5, 1, null, 3, null] },
    },
    layers: {
      registration: { instrument: "bloom", motif: ["impression", "offset", "impression", "overprint"], everyBars: 2, gain: .074, cutoff: 1150 },
      pressRoll: { instrument: "bass", motif: "roller", beats: .5, transpose: -12, gain: .021 },
    },
    slides: { bibliography: false },
  };
  window.CracktroDeck.create({
    frameAnimations: true,
    width: 1920,
    height: 1080,
    scheme: "dark",
    sound: window.CracktroDeck.synth({ muted: false, soundtrack }),
    css,
    autoStep: false,
    themes: { intro: theme, game: theme, limits: theme, evidence: theme },
    bands: {
      game: ["Train the judge", "How does a classifier teach a generator?", "game"],
      limits: ["Stress the game", "What if the samples look right but the mix is wrong?", "limits"],
      evidence: ["Audit the evidence", "What did the 2014 experiments actually show?", "evidence"],
    },
    // Each wide print-room diagram needs a full page; pair a band header with one slide per spread.
    spatial: { panelsPerSpread: 2 },
    captions: window.CracktroCaptions,
    type: { sans: "system-ui, sans-serif", mono: "ui-monospace, monospace", display: "system-ui, sans-serif" },
    kit: ({ h, preview }) => ({
      press, inks,
      // Spreads enlarge the slide heading and its SVG; slides with a composite stage mark their own visual.
      frame: (tag, title, lead, content, footer) => h("section", { class: "slide gan" },
        h("p", { class: "gan-kicker" }, tag), preview(h("h2", {}, title), "title"), h("p", { class: "gan-lead" }, lead),
        h("div", { class: "gan-stage" }, content instanceof SVGSVGElement ? preview(content, "visual") : content),
        h("div", { class: "gan-foot" }, footer)),
    }),
  });
})();
