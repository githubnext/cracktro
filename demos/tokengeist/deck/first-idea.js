window.CracktroDeck.slide({
  id: "first-idea", scope: true,
  build: ({ h, frame, graph, stepper, preview }) => {
    const diagram = graph("collapse");
    const readout = h("p", { class: "tg-status" });
    const lines = [
      "Predict: which turns tell us the measured runtime and the allowed limit?",
      "Flat: T6 points at the assistant’s restatement. Neither original user source is reached.",
      "Recursive: T3 gives the runtime, T4 gives the cap, and T1 supplied the build ID.",
    ];
    const el = frame(h, "01 / synthetic transcript", "A restatement is not the source",
      "The agent says build 42 is within budget. A nearby summary repeats the answer, but where did the numbers come from?",
      preview(diagram.el, "visual"), readout, h("p", { class: "tg-hint" }, "Right / Space to step · Arrows point backward · Orange dashed edge = recorded tool-call link"));
    return { group: "story", el,
      notes: "What: Compare flat and recursive tracing on a synthetic build transcript.\nWhy: A useful intermediate turn can hide the path to the sources.\nWhen: Let the audience predict before revealing the flat pass, then extend the trace.",
      ...stepper(2, { el, describe: lines.slice(1), onStep(i, total, { instant }) {
        diagram.paint(window.TokengeistTrace.trace([0, 1, 4][i], 85), !instant);
        readout.textContent = lines[i];
      } }),
    };
  },
});
