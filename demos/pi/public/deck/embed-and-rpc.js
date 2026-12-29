window.CracktroDeck.slide({
  id: "embed-and-rpc",
  scope: true,
  css: `
    .slide.pi-slide { gap: 26px; }
    .slide .prompt { max-width: none; font: 450 40px/1.2 var(--sans); }
    .prompt .pi-label { margin-right: 28px; }
    .comparison.pi-record {
      grid-template-columns: 590px 1fr; gap: 0 36px; padding: 28px 44px 36px;
      align-items: center;
    }
    .axis, .span { display: flex; align-items: center; justify-content: space-between; }
    .axis { color: var(--pi-secondary); font: 550 30px/1.3 var(--sans); }
    .choice, .track { border-top: 2px solid var(--pi-rule); margin-top: 18px; padding-top: 18px; align-self: start; }
    .choice h3 { margin: 0 0 10px; font: 700 40px/1.2 var(--sans); }
    .chosen { color: var(--pi-return); }
    .choice code { display: block; font: 500 31px/1.3 var(--mono); }
    .track { display: grid; gap: 18px; }
    .span {
      position: relative; isolation: isolate; min-height: 92px; padding: 0 26px;
      font: 600 35px/1.2 var(--sans);
    }
    .span code { font: 600 34px/1.2 var(--mono); }
    .range { position: absolute; z-index: -1; inset: 0; width: 100%; height: 100%; color: var(--pi-return); }
    .duration { fill: currentColor; fill-opacity: .16; }
    .wait .duration { fill: none; stroke: currentColor; stroke-width: 4; stroke-dasharray: 10 6; }
    .cli { color: var(--surface); background: var(--pi-return); }
    .rpc { display: grid; grid-template-columns: 250px 1fr; gap: 20px; align-items: center; }
    .reply { justify-content: center; }
    .branch { padding-left: 26px; color: var(--pi-secondary); font: 500 34px/1.2 var(--sans); }
    .slide .takeaway { max-width: none; font: 600 40px/1.28 var(--sans); }
  `,
  build: ({ h, s, acronym, stepper }) => {
    const steps = [
      "One job, one event stream. Leave engine.driver unset to use the CLI.",
      "Need direct TypeScript access? The SDK waits for the run, including retries.",
      "RPC can acknowledge before completion. Wait only for an active run.",
    ];
    const status = h("p", { class: "takeaway", role: "status" });
    const range = () => {
      const mark = s("g", { transform: "scale(0 1)", "data-cr-chart-mark": "" },
        s("rect", { class: "duration", x: 2, y: 2, width: "calc(100% - 4px)", height: "calc(100% - 4px)" }),
        s("rect", { x: "100%", transform: "translate(-9 0)", width: 9, height: "100%", fill: "currentColor" }));
      return {
        el: s("svg", { class: "range", "aria-hidden": "true" }, mark),
        draw: fraction => mark.setAttribute("transform", `scale(${fraction} 1)`),
      };
    };
    const sdk = range(), started = range(), wait = range(), handled = range();
    const el = h("section", { class: "slide pi-slide" },
      h("h2", {}, "Choose what your host waits for"),
      h("p", { class: "prompt" }, h("span", { class: "pi-label" }, "Example prompt"),
        "“Read both labels. Explain why matching ‘Submit’ failed.”"),
      h("div", { class: "comparison pi-record", role: "group", "aria-label": "Three alternative gh-aw hosts for one prompt. Timing is illustrative.", "data-cr-chart": "prompt-lifetime" },
        h("span", { class: "pi-label" }, "gh-aw · choose one"),
        h("div", { class: "axis" }, h("span", {}, "Prompt"), h("span", {}, "Pi reads both labels"), h("span", {}, "Run finishes")),
        h("div", { class: "choice" },
          h("h3", { class: "chosen" }, "CLI · chosen for this issue"),
          h("code", {}, "pi --print --mode json")),
        h("div", { class: "track" },
          h("div", { class: "span cli" }, "Stream JSONL events", h("span", {}, "Exit"))),
        h("div", { class: "choice" },
          h("h3", {}, acronym({ term: "SDK", expansion: "Software development kit", text: "Call Pi directly from TypeScript." }), " · in process"),
          h("code", {}, "pi_agent_core_driver.cjs")),
        h("div", { class: "track" },
          h("div", { class: "span" }, sdk.el, h("code", {}, "await session.prompt()"), h("span", {}, "Dispose"))),
        h("div", { class: "choice" },
          h("h3", {}, acronym({ term: "RPC", expansion: "Remote procedure call", text: "Send commands to a headless Pi subprocess." }), " · subprocess"),
          h("code", {}, "pi_rpc_driver.cjs"),
          h("p", { class: "pi-note" }, "JSONL commands and events")),
        h("div", { class: "track", role: "group", "aria-label": "Two possible responses to a JSONL prompt command" },
          h("div", { class: "rpc" },
            h("div", { class: "span reply" }, started.el, h("code", {}, "started")),
            h("div", { class: "span wait" }, wait.el, h("code", {}, "waitForIdle()"), h("span", {}, "Stop"))),
          h("div", { class: "rpc" },
            h("div", { class: "span reply" }, handled.el, h("code", {}, "handled")),
            h("span", { class: "branch" }, "No run. Skip the wait.")))),
      status);
    return {
      group: "extensibility", el,
      notes: "What: This illustrative issue uses gh-aw’s ordinary CLI, not either engine.driver. Plain pi --print gives final text; --mode json gives events. The two driver filenames are alternatives, not subsequent stages.\nWhy: The SDK driver subscribes, binds managed extensions including MCP, awaits the prompt and disposes. The RPC driver listens before startup. It waits only if the prompt was not handled and agent_settled has not already arrived, then stops the child.\nWhen: Use CLI for one job, SDK for direct TypeScript access or RPC for two-way JSONL control of a subprocess. No choice grants GitHub writes or proves a reply was posted.",
      ...stepper(2, {
        el, describe: steps.slice(1),
        onStep(step) { status.textContent = steps[step]; },
      }),
      graph: {
        operators: { lifetimes: { op: "StepRise", params: { count: 2 } } },
        tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
          reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 1000, value: 1 }],
        } },
        stepMs: 1000, stillMs: 0,
        render({ values }) {
          sdk.draw(values["--reveal-1"]);
          const rpc = values["--reveal-2"];
          const acknowledgement = Math.min(1, rpc * 4);
          started.draw(acknowledgement);
          handled.draw(acknowledgement);
          wait.draw(Math.max(0, (rpc * 4 - 1) / 3));
        },
      },
    };
  },
});
