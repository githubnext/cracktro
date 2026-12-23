// Single Bay: the two-second handoff becomes a change of register over a fixed F.
const soundtrack = {
  seed: 18, bpm: 60,
  motifs: {
    handoff: { degrees: [8, null, 1] },
    shift: { degrees: [11, 13, null, 12, 11, null, 9, 8] },
    relief: { degrees: [8, null, 9, 11, 13, null, 12, 11] },
  },
  layers: {
    line: { instrument: "bloom", motif: ["shift", "relief"], transpose: 12, gain: .075, cutoff: 1400, everyBars: 2 },
    beat: { instrument: "kick", everyBars: .25, gain: .022 },
  },
  slides: {
    "night-shift": {
      motor: { instrument: "pad", notes: [53], gain: .021, cutoff: 460 },
      fold: { instrument: "pluck", motif: "handoff", gain: .032, cutoff: 950, everyBars: 2 },
    },
    dispatch: {
      bay: { instrument: "pad", notes: [53], cutoff: 460, bind: {
        gain: { source: "--bay-busy", range: [0, .021] },
      } },
      // Presence, not length: a longer queue should not sound like higher throughput.
      sort: { instrument: "drone", notes: [60], pan: -.55, bind: {
        gain: { source: "--sort-wait", range: [0, .021], smooth: .16 },
      } },
      load: { instrument: "drone", notes: [48], pan: .55, bind: {
        gain: { source: "--load-wait", range: [0, .023], smooth: .16 },
      } },
    },
  },
};

window.CracktroDeck.create({
  width: 1600, height: 900, scheme: "light",
  sound: window.CracktroDeck.synth({ muted: false, soundtrack }),
  css: `
    .shift {
      --paper: #f8f1e2; --ink: #282621; --stamp: #b4351e;
      background: var(--paper); color: var(--ink);
      font: 34px/1.35 system-ui, sans-serif; padding: 80px 90px;
    }
    .shift h1 { margin: 32px 0; font: bold 88px/1 Georgia, serif; letter-spacing: -.045em; }
    .shift p { margin: 0; max-width: 615px; }
    .shift header {
      font: bold 22px/1.3 ui-monospace, monospace; color: var(--stamp);
      text-transform: uppercase; letter-spacing: .12em;
    }
    .shift strong { color: var(--stamp); }
  `,
});
