// Demo deck for the kinetic micro-framework: each deck/<id>.js is one CracktroKinetic.slide() scene.
(() => {
  // Write Boundary: the request and the writer share A3, but never share a stage.
  const soundtrack = {
    slides: {
      "kinetic-workflow-yaml": false,
      "kinetic-markdown-to-lock": false,
      "kinetic-compiler-walkthrough": false,
      "kinetic-agent-execution": {
        request: { instrument: "pluck", notes: [57, 64], gain: .06, pan: -.6, cutoff: 1100, cue: { step: 4 } },
      },
      "kinetic-safe-outputs": {
        writer: { instrument: "glass", notes: [50, 57], gain: .048, pan: .6, cutoff: 850, cue: { step: 2 } },
      },
    },
  };
  const offer = new URLSearchParams(location.search).get("score") === "1";
  window.CracktroDeck.create({
    css: "",
    sound: offer ? window.CracktroDeck.synth({ soundtrack }) : undefined,
    scoreButton: true,
  });
})();
