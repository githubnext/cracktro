// Minimal authoring skeleton: edit this file and the matching sections of the canonical slide list together.
// Rerunning scaffold.mjs updates engine files but preserves this talk, even without --minimal.
(() => {
  const TITLE = "Predictive Test Selection for CI";
  const css = `
    .minimal { display: grid; align-content: center; gap: 36px; padding: 140px; color: var(--threshold-ink);
      font: 400 40px/1.4 var(--sans); font-variant-numeric: tabular-nums; }
    .minimal h1, .minimal h2 { margin: 0; font: 700 100px/1.1 var(--display); }
    .minimal p { margin: 0; max-width: 1400px; color: var(--threshold-muted); }
  `;
  const theme = {
    base: [32, 40, 48],
    pal: ["#202830", "#202830", "#202830", "#202830"],
    grid: [0, 0, 0, 0, 0],
    pattern: "none",
    glow: 0,
    drift: 0,
    accent: ["#a9c9db", "#d6dee0", "#a9c9db", "#253442"],
    cell: 48,
    ang: 0,
    prog: [0],
  };
  const SKINS = {
    "threshold-notes": {
      title: "Threshold notes",
      summary: "A quiet engineering field guide in paper and ink",
      imageStyle: "No generated imagery; use literal 2D diagrams and live labels.",
      dark: theme,
      light: {
        base: [245, 242, 234],
        pal: ["#f5f2ea", "#f5f2ea", "#f5f2ea", "#f5f2ea"],
        grid: [0, 0, 0, 0, 0],
        pattern: "none",
        glow: 0,
        drift: 0,
        accent: ["#315f82", "#253442", "#315f82", "#eae5da"],
      },
      tokens: {
        "--surface": "#253442", "--ui-bg": "#202830", "--ui-line": "#a9c9db",
        "--ui-fg": "#d6dee0", "--ui-hi": "#f5f2ea", "--ui-dot": "#a9c9db",
        "--ui-accent": "#a9c9db",
        "--threshold-paper": "#202830", "--threshold-panel": "#253442",
        "--threshold-ink": "#f5f2ea", "--threshold-muted": "#d6dee0",
        "--threshold-signal": "#a9c9db", "--threshold-caution": "#e7b77f",
      },
      lightTokens: {
        "--surface": "#eae5da", "--ui-bg": "#f5f2ea", "--ui-line": "#315f82",
        "--ui-fg": "#405463", "--ui-hi": "#253442", "--ui-dot": "#315f82",
        "--ui-accent": "#315f82",
        "--threshold-paper": "#f5f2ea", "--threshold-panel": "#eae5da",
        "--threshold-ink": "#253442", "--threshold-muted": "#405463",
        "--threshold-signal": "#315f82", "--threshold-caution": "#85501d",
      },
    },
  };
  const sound = window.CracktroDeck.synth({
    muted: false,
    whoosh: false,
    soundtrack: {
      seed: 3012,
      bpm: 86,
      key: "D",
      scale: "dorian",
      motifs: {
        call: { degrees: [8, null, 5, null, null, null, null, null] },
        answer: { degrees: [6, null, 1, null, null, null, null, null] },
        tread: { degrees: [1, null, 5, null] },
      },
      layers: {
        lead: { instrument: "bloom", motif: ["call", "answer"], everyBars: 2, gain: 0.018, cutoff: 900 },
        tread: { instrument: "bass", motif: "tread", everyBars: 2, beats: 2, transpose: -12, gain: 0.012, cutoff: 420 },
        pulse: { instrument: "kick", everyBars: 0.5, gain: 0.008 },
        tick: { instrument: "mechanical", everyBars: 2, sync: "deck", gain: 0.006 },
      },
    },
    ui: {
      step: [{ voice: "click", hz: 1350, dur: 0.018, vol: 0.008, q: 2, dry: true }],
      slide: [{ voice: "click", hz: 1350, dur: 0.018, vol: 0.008, q: 2, dry: true }],
      press: [{ voice: "click", hz: 1150, dur: 0.022, vol: 0.012, q: 2, dry: true }],
      on: [
        { voice: "click", hz: 1450, dur: 0.018, vol: 0.01, q: 2, dry: true },
        { voice: "click", at: 0.045, hz: 1450, dur: 0.018, vol: 0.007, q: 2, dry: true },
      ],
      off: [{ voice: "click", hz: 950, dur: 0.026, vol: 0.01, q: 2, dry: true }],
      knob: [{ voice: "click", hz: 1200, dur: 0.016, vol: 0.007, q: 2, dry: true }],
      dial: [{ voice: "click", hz: 1200, dur: 0.016, vol: 0.007, q: 2, dry: true }],
      fader: [{ voice: "click", hz: 1050, dur: 0.02, vol: 0.006, q: 2, dry: true }],
      band: [{ voice: "click", hz: 1200, dur: 0.016, vol: 0.007, q: 2, dry: true }],
      switch: [{ voice: "click", hz: 950, dur: 0.026, vol: 0.01, q: 2, dry: true }],
      button: [{ voice: "click", hz: 1150, dur: 0.022, vol: 0.012, q: 2, dry: true }],
      stop: [{ voice: "click", hz: 850, dur: 0.028, vol: 0.01, q: 2, dry: true }],
    },
  });
  window.CracktroDeck.create({
    scheme: "auto",
    skins: SKINS,
    skin: "threshold-notes",
    sound,
    width: 1920,
    height: 1080,
    css,
    themes: { title: theme, story: theme, finale: theme },
    bands: {
      decision: ["Decision", "The PR is stalled. What evidence do we lose if we skip a test?", "decision-band"],
      fastlane: ["FastLane", "Three chances to cut the wait. What if we miss a failure?", "fastlane-band"],
      landscape: ["Landscape", "One failure flags the PR. What does each study count?", "landscape-band"],
      prototype: ["Prototype", "How can we test a selector without skipping a single test?", "prototype-band"],
      finale: ["Finale", "Back to that stalled PR. What should we change on the next run?", "finale-band"],
    },
    last: "finale",
    type: {
      sans: 'system-ui, -apple-system, "Segoe UI", sans-serif',
      display: 'Georgia, "Times New Roman", serif',
      mono: 'ui-monospace, "SFMono-Regular", Consolas, monospace',
    },
    captions: window.CracktroCaptions,
    voice: window.CracktroVoice,
    kit: () => ({ TITLE }),
  });
})();
