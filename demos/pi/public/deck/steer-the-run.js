const model = new URL("../sim/steer-the-run.js", import.meta.url).href;

window.CracktroDeck.slide({
  id: "steer-the-run",
  scope: true,
  css: `
    .slide.pi-slide { gap: 30px; padding-top: 80px; }
    .slide .pi-note { max-width: none; }
    .trace-head, .trace-controls { display: flex; align-items: center; justify-content: space-between; }
    .trace-head code { color: var(--pi-return); font: 600 40px/1.2 var(--mono); }
    .trace-sheet { gap: 0; padding: 0 42px; }
    .trace-sheet table { width: 100%; border-collapse: collapse; text-align: left; }
    .trace-sheet th { padding: 20px 0; font: 650 40px/1.2 var(--sans); }
    .trace-sheet th small { display: block; margin-top: 8px; color: var(--pi-secondary); font: 500 30px/1.2 var(--mono); }
    .trace-sheet td { height: 86px; padding: 0; border-top: 2px solid var(--pi-rule); font: 500 38px/1.2 var(--mono); }
    .trace-sheet :is(th, td):nth-child(2) { width: 22%; text-align: center; color: var(--pi-return); font: 700 36px/1.2 var(--mono); }
    .trace-sheet :is(th, td):last-child { width: 41%; }
    .trace-sheet .trace-match { font: 600 38px/1.2 var(--sans); color: var(--pi-return); }
    .trace-sheet .trace-prompt { color: var(--pi-secondary); font: 500 36px/1.2 var(--sans); }
    .trace-result { border-top: 4px solid currentColor; padding: 20px 0; font: 700 48px/1.2 var(--display); }
    .trace-result code { font: 600 36px/1.2 var(--mono); color: var(--pi-return); }
    .trace-result .pi-note { margin-top: 16px; font: 550 36px/1.2 var(--sans); }
    .trace-result .pi-rejection { color: var(--pi-rejection); }
    .trace-controls { gap: 42px; justify-content: start; font: 550 36px/1.3 var(--sans); }
    .trace-controls label { display: flex; align-items: center; gap: 16px; cursor: pointer; }
    .trace-controls input { width: 40px; height: 40px; margin: 0; accent-color: var(--pi-return); cursor: pointer; }
    .trace-controls .pi-label { margin-left: auto; }
  `,
  build: ({ h, stepper, acronym }) => {
    const includeResult = h("input", { type: "checkbox", disabled: true });
    const isError = h("input", { type: "checkbox", disabled: true });
    const repeat = h("tr", {}, h("td", {}, "toolResult"), h("td", {}, "r1"),
      h("td", { class: "trace-match" }, "Same result, no new call"));
    const prompt = h("tr", {}, h("td", { colspan: 3, class: "trace-prompt" },
      "If Pi also sends a toolResult, does gh-aw count another read?"));
    const count = h("span");
    const success = h("code");
    const evidence = h("p", { class: "pi-note" });
    const el = h("section", { class: "slide pi-slide" },
      h("div", { class: "trace-head" }, h("h2", {}, "Count calls, not log lines"), h("code", {}, "read(\"labels.yml\")")),
      h("div", { class: "pi-record trace-sheet" },
        h("table", { "aria-label": "One Pi read in the same agent and conversation" },
          h("thead", {}, h("tr", {},
            h("th", { scope: "col" }, "Pi events", h("small", {}, "pi-streaming.jsonl")),
            h("th", { scope: "col" }, "toolCallId"),
            h("th", { scope: "col" }, "Unified Agent Session (", acronym({
              term: "UAS", expansion: "Unified Agent Session", text: "gh-aw uses this common event format to audit a workflow run.",
            }), ")", h("small", {}, "agent-session.jsonl")))),
          h("tbody", {},
            h("tr", {}, h("td", {}, "tool_execution_start"), h("td", {}, "r1"), h("td", {}, "tool.execution_start")),
            h("tr", {}, h("td", {}, "tool_execution_end"), h("td", {}, "r1"), h("td", {}, "tool.execution_complete")),
            prompt, repeat)),
        h("div", { class: "trace-result", role: "status", "aria-live": "polite", "aria-atomic": "true" },
          h("div", { class: "trace-head" }, count, " ", success), evidence)),
      h("div", { class: "trace-controls" },
        h("label", {}, includeResult, "Include toolResult"),
        h("label", {}, isError, "Simulate read error"),
        h("span", { class: "pi-label" }, "What-if simulation")),
      h("p", { class: "pi-note" }, "gh-aw can audit this read. It’s not a Pi checkpoint or proof of a post.", h("br"),
        h("strong", {}, "For the proposed reply, we return to the original successful read: both labels say “Submit”.")));

    let worker;
    let unwire = [];
    function unavailable() {
      includeResult.disabled = isError.disabled = true;
      count.textContent = "Trace unavailable. Revisit this slide to retry.";
      success.textContent = evidence.textContent = "";
    }
    function paint({ observations, completions, success: ok }, inputs) {
      includeResult.checked = inputs.includeResult;
      isError.checked = inputs.isError;
      repeat.hidden = observations < 3;
      prompt.hidden = !repeat.hidden;
      const summary = `${observations} Pi records → ${completions} read call`;
      const outcome = `isError: ${inputs.isError} → data.success: ${ok}`;
      const result = ok ? "Pi found “Submit” in both login and signup." : "What if the read fails? Pi gets no label evidence.";
      if (count.textContent !== summary) count.textContent = summary;
      if (success.textContent !== outcome) success.textContent = outcome;
      if (evidence.textContent !== result) evidence.textContent = result;
      success.classList.toggle("pi-rejection", !ok);
    }
    function apply(step) {
      const active = worker;
      active.input({ includeResult: step >= 1, isError: step >= 2 }).catch(() => {
        if (active === worker) unavailable();
      });
    }
    const presenter = stepper(2, {
      el,
      describe(step) {
        if (step === 1) return "What if Pi also sends toolResult with the same toolCallId? Does the UAS count another read?";
        if (step === 2) return "What if the read fails? Could Pi still tell whether both labels say “Submit”?";
        return "What if two Pi events share a toolCallId? How many reads do they describe?";
      },
      onStep(step, _total, { instant }) {
        if (instant) {
          paint({ observations: 3, completions: 1, success: false }, { includeResult: true, isError: true });
        } else if (worker) apply(step);
        else {
          repeat.hidden = true;
          prompt.hidden = false;
          count.textContent = "Loading trace…";
          success.textContent = evidence.textContent = "";
        }
      },
    });
    return window.CracktroSim.attach({
      group: "control",
      el, ...presenter, stepNav: true,
      notes: "What: In gh-aw’s Unified Agent Session (UAS), Pi’s end event and toolResult describe one read of labels.yml. This audit trail cannot restore Pi’s conversation or prove a post.\nWhy: Match toolCallId within one agent and conversation. This illustrative what-if uses ordered records and only the isError flag. No agent runs.\nWhen: Ask for a prediction before adding toolResult. What if the read fails? No labels. For the proposed reply, return to the original successful read, not a retry: both labels say “Submit”.",
      leave() {
        worker = undefined;
        for (const off of unwire) off();
        unwire = [];
        includeResult.disabled = isError.disabled = true;
      },
    }, {
      sims: { trace: { model } }, autostart: false,
      ready({ trace }) {
        if (trace.status === "FAILED") return unavailable();
        worker = trace;
        unwire = [trace.control(includeResult, "includeResult"), trace.control(isError, "isError")];
        trace.onFrame(snapshot => {
          if (trace !== worker) return;
          if (snapshot.error) return unavailable();
          includeResult.disabled = isError.disabled = false;
          paint(snapshot.state, snapshot.inputs);
        });
        apply(presenter.current());
      },
    });
  },
});
