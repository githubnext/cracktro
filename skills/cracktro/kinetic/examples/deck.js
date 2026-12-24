// Demo deck for the kinetic micro-framework: each deck/<id>.js is one CracktroKinetic.slide() scene.
(() => {
  // Write Boundary: the request and the writer share A3, but never share a stage.
  const soundtrack = {
    key: "D", scale: "dorian", bpm: 112,
    motifs: {
      read: { degrees: [12, null, 10, 9, 8, null, 10, null] },
      write: { degrees: [12, 13, null, 12, 10, null, 9, 8] },
    },
    layers: {
      line: { instrument: "chip", motif: ["read", "write"], beats: .5, transpose: 12, cutoff: 1700, gain: .04 },
    },
  };
  window.CracktroDeck.create({
    css: "",
    graphFor({ id }) {
      if (id === "kinetic-agent-execution") return { soundtrack: {
        request: { instrument: "pluck", notes: [57, 64], gain: .06, pan: -.6, cutoff: 1100, cue: { step: 4 } },
      } };
      if (id === "kinetic-safe-outputs") return { soundtrack: {
        writer: { instrument: "glass", notes: [50, 57], gain: .048, pan: .6, cutoff: 850, cue: { step: 2 } },
      } };
    },
    sound: window.CracktroDeck.synth({ muted: false, soundtrack }),
  });
})();
