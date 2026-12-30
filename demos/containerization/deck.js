(() => {
  "use strict";
  const css = `
    .slide.containerization {
      --water: #071824;
      --water-light: #102b3b;
      --steel: #b7c8ce;
      --paper: #eff4ef;
      --muted: #a6bac0;
      --rule: #365363;
      --cargo: #f2a45c;
      --signal: #83e1cf;
      --risk: #f1765e;
      display: grid;
      grid-template-rows: auto auto minmax(0, 1fr) auto;
      gap: 18px;
      padding: 38px 80px 108px;
      color: var(--paper);
      background: radial-gradient(ellipse at 82% 18%, #143446 0%, var(--water) 62%) var(--water);
      font: 26px/1.3 system-ui, sans-serif;
    }
    .containerization :is(header, p, h1, h2, h3) { margin: 0; }
    .containerization h1, .containerization h2 {
      max-width: 22ch;
      font: 800 64px/1.03 system-ui, sans-serif;
      letter-spacing: -.055em;
    }
    .containerization h1 { font-size: 88px; }
    .containerization .cr-kicker, .containerization .cr-source {
      color: var(--signal);
      font: 650 18px/1.35 ui-monospace, monospace;
      letter-spacing: .06em;
      text-transform: uppercase;
    }
    .containerization .cr-lead { max-width: 70ch; color: var(--muted); }
    .containerization .cr-content {
      min-height: 0;
      display: grid;
      grid-template-columns: minmax(0, 1.4fr) minmax(270px, .8fr);
      gap: 28px;
      align-items: stretch;
    }
    .containerization .cr-visual {
      min-width: 0;
      min-height: 0;
      position: relative;
      overflow: hidden;
      border: 1px solid var(--rule);
      border-radius: 18px;
      background: linear-gradient(160deg, #102735, #0b1c28 70%) #0b1c28;
    }
    .containerization .cr-controls {
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 14px;
      min-width: 0;
    }
    .containerization .cr-readout {
      color: var(--steel);
      font-size: 21px;
      font-variant-numeric: tabular-nums;
    }
    .containerization .cr-source {
      border-top: 1px solid var(--rule);
      padding-top: 12px;
      color: var(--muted);
      text-transform: none;
      letter-spacing: 0;
    }
    .containerization .cr-source a { display: inline-block; }
    .containerization button, .containerization select, .containerization input {
      font: inherit;
    }
    .containerization button, .containerization select {
      border: 1px solid var(--rule);
      border-radius: 10px;
      padding: 9px 14px;
      color: var(--paper);
      background: var(--water-light);
      cursor: pointer;
    }
    .containerization button[aria-pressed="true"] {
      color: var(--water);
      background: var(--signal);
      border-color: var(--signal);
    }
    .containerization :is(button, select, input):focus-visible {
      outline: 3px solid var(--cargo);
      outline-offset: 3px;
    }
    .containerization .cr-status { min-height: 1.4em; color: var(--signal); }
    .containerization .cr-synthetic {
      display: inline-block;
      border: 1px solid var(--cargo);
      border-radius: 999px;
      padding: 3px 9px;
      color: var(--cargo);
      background: var(--water-light);
      font: 700 14px/1.3 ui-monospace, monospace;
      letter-spacing: .05em;
    }
    .containerization .cr-evidence {
      color: var(--signal);
      text-decoration-thickness: .08em;
      text-underline-offset: .16em;
    }
    .containerization .cr-evidence:focus-visible {
      outline: 3px solid var(--cargo);
      outline-offset: 3px;
    }
    @media (max-width: 850px) {
      .slide.containerization { padding: 28px 30px 150px; }
      .containerization h1 { font-size: 58px; }
      .containerization h2 { font-size: 46px; }
      .containerization .cr-content { grid-template-columns: 1fr; grid-template-rows: minmax(0, 1fr) auto; }
      .containerization .cr-controls { gap: 8px; }
    }
    @media (prefers-reduced-motion: reduce) {
      .containerization * { scroll-behavior: auto !important; }
    }
  `;
  const soundtrack = {
    seed: 668, bpm: 92, key: "D", scale: "dorian",
    motifs: {
      signal: { degrees: [1, null, 5, null, 3, 5, null, 8] },
      route: { degrees: [1, null, 3, 5, null, 7, 5, null] },
      return: { degrees: [8, 7, 5, null, 3, 2, 1, null] },
    },
    layers: {
      lead: { instrument: "bloom", motif: ["signal", "route", "signal", "return"], everyBars: 2, beats: .5, gain: .052, cutoff: 980 },
      bass: { instrument: "bass", motif: "route", everyBars: 1, beats: .5, transpose: -12, gain: .022 },
      pulse: { instrument: "kick", everyBars: 2, gain: .012 },
    },
    slides: {
      "shared-interface": {
        lock: { instrument: "pluck", notes: [62, 69], gain: .018, cue: { step: 2 } },
      },
      "terminal-operations": {
        crane: { instrument: "mechanical", everyBars: .5, sync: "deck", gain: .012 },
        relief: { instrument: "bell", notes: [69, 74], gain: .016, cue: { step: 4 } },
      },
      "uneven-geography": false,
      "resilience-and-finale": {
        horizon: { instrument: "pad", notes: [50, 57], gain: .022, cutoff: 720 },
        reroute: { instrument: "bell", notes: [62, 69, 74], gain: .012, cue: { step: 6 } },
      },
    },
  };
  const sounds = {
    handle: { always: true, gap: .12, events: [
      { voice: "osc", type: "sine", hz: 420, to: 680, dur: .1, vol: .04, dry: true },
    ] },
  };
  const sound = window.CracktroDeck.synth({ muted: false, soundtrack, sounds });
  window.CracktroDeck.create({
    frameAnimations: true,
    width: 1600,
    height: 900,
    scheme: "dark",
    animationLoops: 1,
    css,
    sound,
  });
})();
