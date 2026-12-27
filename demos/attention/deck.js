(() => {
  const TITLE = "Attention is all you need";
  const css = `
    .attention { --ink:#edf8ff; --muted:#9bc1d4; --cyan:#61dafb; --gold:#ffd166; --coral:#ff7a6b; --green:#79e28c;
      color:var(--ink); font:400 36px/1.35 var(--sans); }
    .attention h1,.attention h2 { margin:0; font:750 92px/1.02 var(--display); letter-spacing:-.035em; }
    .attention h2 { font-size:68px; max-width:1300px; }
    .attention p { margin:0; }
    .attention .kicker { color:var(--cyan); font:700 24px/1 var(--mono); letter-spacing:.12em; text-transform:uppercase; }
    .attention .lead { max-width:1250px; color:#cbe0ea; font-size:42px; }
    .att-layout { display:grid; grid-template-columns:minmax(0,1.05fr) minmax(520px,.95fr); align-items:center; gap:48px; width:100%; }
    .att-layout.right { grid-template-columns:minmax(520px,.95fr) minmax(0,1.05fr); }
    .att-stage { position:relative; width:100%; height:680px; display:grid; place-items:center; }
    .att-stage svg { width:100%; height:100%; }
    .att-callout { display:grid; gap:14px; }
    .att-callout strong { color:var(--gold); font:700 29px/1.2 var(--mono); }
    .att-callout span { color:var(--muted); font-size:30px; }
    .attention :is([data-reveal],[data-att],[data-head],[data-arch],[data-result],[data-trade]) { --cr-tween:opacity 240ms ease, transform 240ms ease; }
    .attention .off { opacity:.12; transform:translateY(8px); }
    .att-title { display:grid; align-content:center; justify-items:start; gap:28px; padding:100px 140px; }
    .att-title h1 { max-width:1500px; }
    .att-title .paper { color:var(--gold); font:650 28px/1.2 var(--mono); }
    @media (prefers-reduced-motion:reduce) { .attention :is([data-reveal],[data-att],[data-head],[data-arch],[data-result],[data-trade]) { --cr-tween:none; } }
    .motion-off .attention .off,.still .attention .off { --cr-tween:none; }
  `;
  const theme = {
    base: [8, 18, 28],
    pal: ["#091c31", "#102740", "#12324a", "#07131f"],
    grid: [204, 218, 235, 0.025, 0.075],
    accent: ["#61dafb", "#4db7dc", "#ffd166", "#ff7a6b"],
    cell: 40,
    ang: 0,
    prog: [0.03],
  };
  // Brief, "One weighted conversation": a quiet workshop in A pentatonic over a bare A–E
  // fifth. One glass question (E–A–B, open on the second) asks what to read. Recurrence is
  // a slow stepwise pluck handed position to position; the direct path is the same pitches
  // sounding at once, once, when the links appear. Two heads answer the question in related,
  // panned voices; the projection gathers them into one centered chord. Scaled dot products,
  // softmax, BLEU and the complexity table stay silent; the finale recalls the question lower
  // and slower, still open. No cue marks a result or a cost.
  const sound = window.CracktroDeck.synth({ muted: false, soundtrack: {
    seed: 1706, bpm: 82, key: "A", scale: "pentatonic",
    motifs: {
      query: { degrees: [9, null, 6, 7] },
      chain: { degrees: [1, 2, 3, 4] },
      headA: { degrees: [9, null, null, 7] },
      headB: { degrees: [null, 6, null, null, 7] },
      recall: { degrees: [4, null, null, 1, null, null, null, 2] },
      attend: { degrees: [9, 6, null, 7, 8, null, 7, 6] },
      split: { degrees: [9, 6, null, 7, 10, 9, null, 8] },
      gather: { degrees: [10, 9, 7, null, 8, 6, null, 7] },
      link: { degrees: [1, null, 4, null, null, 2, 4, null] },
    },
    layers: {
      room: { instrument: "air", gain: .009, cutoff: 600 },
      thread: { instrument: "bloom", motif: ["attend", "split", "attend", "gather"], everyBars: 2, gain: .068, cutoff: 1150 },
      links: { instrument: "bass", motif: "link", everyBars: 2, transpose: -12, gain: .018 },
    },
    bands: { mechanism: { bed: { instrument: "pad", notes: [45, 52], gain: .036, cutoff: 680 } } },
    slides: { bibliography: false },
  } });
  window.CracktroDeck.create({
    frameAnimations: true,
    scheme: "dark",
    sound,
    width: 1920,
    height: 1080,
    css,
    themes: { intro: theme, mechanism: theme, evidence: theme, finale: theme },
    bands: {
      mechanism: ["The mechanism", "From a query to a weighted conversation", "mechanism"],
      evidence: ["The evidence", "A new architecture changes the balance", "evidence"]
    },
    spatial: {
      composition: "authored",
      bands: { mechanism: { panelsPerSpread: 3 } },
      panels: {
        mechanism: { box: [0, 0, 1] },
        bottleneck: { box: [1.055, 0, .48] },
        attention: { box: [1.055, .52, .48] },
        evidence: { box: [0, 0, 1] },
        "wmt-results": { box: [1.055, 0, .48] },
        tradeoffs: { box: [1.055, .52, .48] },
      },
    },
    last: "finale",
    type: {
      sans: '"Mona Sans", -apple-system, "Segoe UI", sans-serif',
      mono: '"Monaspace Neon", ui-monospace, Menlo, monospace',
      faces: [
        { family: "Mona Sans", src: 'url("fonts/MonaSansVF.woff2") format("woff2")', weight: "200 900", stretch: "100% 125%", display: "block" },
        { family: "Monaspace Neon", src: 'url("fonts/MonaspaceNeonVF.woff") format("woff")', weight: "200 800", display: "block" },
      ],
    },
    captions: window.CracktroCaptions,
    voice: window.CracktroVoice,
    kit: () => ({ TITLE }),
  });
})();
