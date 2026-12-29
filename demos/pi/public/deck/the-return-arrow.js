const model = new URL("../sim/the-return-arrow.js", import.meta.url).href;

window.CracktroDeck.slide({
  id: "the-return-arrow",
  scope: true,
  css: `
    .slide.pi-slide { gap: 36px; padding: 92px 140px; }
    .experiment, .experiment label, .verdict { display: flex; align-items: center; gap: 22px; }
    .experiment { gap: 54px; font: 550 36px/1.2 var(--sans); }
    .experiment .pi-label { margin-right: auto; text-transform: none; letter-spacing: .02em; font-size: 32px; }
    .experiment label, .experiment input { cursor: pointer; }
    .experiment input { width: 40px; height: 40px; margin: 0; accent-color: var(--pi-return); }
    .pi-record { gap: 20px; padding: 36px 40px; }
    .pi-record h3 { margin-bottom: 10px; }
    .pi-record pre, .pi-record .tool { min-height: 112px; }
    .pi-record code { font: 550 36px/1.24 var(--mono); color: var(--pi-secondary); }
    .pi-record .readout { color: var(--pi-return); font: 600 44px/1.24 var(--sans); }
    .pi-record .field { font: 600 42px/1.24 var(--mono); }
    .pi-record .pi-rejection { color: var(--pi-rejection); }
    .verdict { border-top: 4px solid; padding-top: 26px; gap: 44px; font: 650 43px/1.2 var(--sans); }
    .verdict code { flex: none; color: var(--pi-return); font: 650 44px/1.2 var(--mono); }
    .slide[data-step="1"] .readout { opacity: var(--reveal-1, 1); }
    .slide[data-step="2"] .readout { opacity: var(--reveal-2, 1); }
  `,
  build: ({ h, stepper }) => {
    const failRead = h("input", { type: "checkbox", disabled: true });
    const abortAnswer = h("input", { type: "checkbox", disabled: true });
    const content = h("pre", { class: "pi-literal" });
    const evidence = h("p", { class: "readout" });
    const tool = h("p", { class: "field readout tool" });
    const answer = h("p", { class: "field readout" });
    const verdict = h("span");
    const el = h("section", { class: "slide pi-slide" },
      h("h2", {}, "Check the events, not just the exit code"),
      h("div", { class: "experiment" },
        h("span", { class: "pi-label" }, 'What-if simulation · read("labels.yml")'),
        h("label", {}, failRead, "Fail the read"),
        h("label", {}, abortAnswer, "Abort the answer")),
      h("div", { class: "pi-records" },
        h("div", { class: "pi-record" },
          h("h3", {}, "What Pi puts in context"),
          h("code", {}, "toolResult"), content, h("hr"),
          h("span", { class: "pi-label" }, "Evidence for a later turn"), evidence),
        h("div", { class: "pi-record" },
          h("h3", {}, "JSON events for gh-aw"),
          h("code", {}, "tool_execution_end"), tool, h("hr"),
          h("code", {}, "message_end · assistant"), answer)),
      h("div", { class: "verdict", role: "status", "aria-live": "polite", "aria-atomic": "true" },
        h("code", {}, "--mode json · exit 0"), verdict));

    let worker;
    let unwire = [];
    function clear(message) {
      failRead.disabled = abortAnswer.disabled = true;
      content.textContent = evidence.textContent = tool.textContent = answer.textContent = "";
      verdict.textContent = message;
    }
    function unavailable() {
      clear("Simulation unavailable. Revisit this slide to retry.");
    }
    function paint({ content: text, matches, isError, stopReason, supportedAnswer }) {
      const aborted = stopReason === "aborted";
      failRead.checked = isError;
      abortAnswer.checked = aborted;
      content.textContent = text;
      evidence.textContent = isError ? "No labels returned. The cause is still unverified."
        : `“Submit” matches ${matches} fields. The value alone is ambiguous.`;
      tool.textContent = `isError: ${isError}`;
      answer.textContent = `stopReason: "${stopReason}"`;
      for (const item of [content, evidence, tool]) item.classList.toggle("pi-rejection", isError);
      answer.classList.toggle("pi-rejection", aborted);
      const conclusion = supportedAnswer ? "Both labels came back. Check the answer."
        : !aborted ? "The assistant finished, but the read failed."
        : isError ? "The read failed and the answer was aborted."
        : "Pi read the labels, but the answer was aborted.";
      if (verdict.textContent !== conclusion) verdict.textContent = conclusion;
    }
    function apply(step) {
      const active = worker;
      active.input({ failRead: step === 1, abortAnswer: step === 2 }).catch(() => {
        if (active === worker) unavailable();
      });
    }
    const presenter = stepper(2, {
      el,
      describe(step) {
        if (step === 1) return "What if the read fails? A finished answer alone cannot verify the labels.";
        if (step === 2) return "What if the answer is aborted? Check the read separately to see whether Pi got the labels.";
        return "What if Pi exits with code zero? Check the read and the answer separately.";
      },
      onStep(step, _total, { instant }) {
        if (instant) {
          paint({ content: 'login: "Submit"\nsignup: "Submit"', matches: 2, isError: false, stopReason: "aborted", supportedAnswer: false });
        } else if (worker) apply(step);
        else clear("Loading example…");
      },
    });
    return window.CracktroSim.attach({
      group: "product",
      el, ...presenter, stepNav: true,
      graph: {
        operators: { results: { op: "StepRise", params: { count: 2 } } },
        tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
          reveal: [{ row: 0, value: .45, interp: "smooth" }, { row: 320, value: 1 }],
        } },
        stepMs: 320,
      },
      notes: "What: Illustrative what-if, not a run. One read supplies evidence for a possible later turn. We assume an assistant response, no retries and no invocation exception.\nWhy: Plain print gives final text. Drain JSON-mode stdout for events, not a constrained JSON answer. An assistant stopReason of error or aborted can coexist with exit 0. Check tool errors separately.\nWhen: Ask what exit 0 proves. After agent_end, automatic work can continue until agent_settled. gh-aw checks its merged log for diagnostics and damaged records, not proof of a post.",
      leave() {
        worker = undefined;
        for (const off of unwire) off();
        unwire = [];
        failRead.disabled = abortAnswer.disabled = true;
      },
    }, {
      sims: { read: { model } }, autostart: false,
      ready({ read }) {
        if (read.status === "FAILED") return unavailable();
        worker = read;
        unwire = [read.control(failRead, "failRead"), read.control(abortAnswer, "abortAnswer")];
        read.onFrame(snapshot => {
          if (read !== worker) return;
          if (snapshot.error) return unavailable();
          failRead.disabled = abortAnswer.disabled = false;
          paint(snapshot.state);
        });
        apply(presenter.current());
      },
    });
  },
});
