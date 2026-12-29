window.CracktroDeck.slide({
  id: "whose-permissions",
  scope: true,
  css: `
    .slide.pi-slide { gap: 28px; padding-top: 84px; }
    .slide p { max-width: none; }
    .handoff { position: relative; display: grid; grid-template-columns: 560px 1fr 560px; text-align: center; }
    .pi-record { padding: 36px 20px; gap: 18px; }
    .pi-record code { font: 550 38px/1.24 var(--mono); }
    .authority { margin-top: 206px; font: 700 39px/1.2 var(--sans); }
    .gateway { padding-top: 48px; }
    .gateway h3 { margin: 20px 0; font: 650 42px/1.2 var(--display); }
    .route { position: absolute; width: 100%; top: 256px; left: 0; color: var(--pi-return); }
    .request { fill: var(--surface); font: 550 36px var(--sans); }
    .request .tool { font: 650 38px var(--mono); }
    .status { font: 600 42px/1.25 var(--sans); }
    .isolation { border-top: 2px solid var(--pi-rule); padding-top: 20px; }
    .isolation code { font: 550 32px/1.2 var(--mono); }
  `,
  build: ({ h, s, svgLabel, acronym, stepper }) => {
    const label = svgLabel();
    const request = s("g", { class: "request", transform: "translate(280 0)", "data-cr-chart-mark": "" },
      s("rect", { x: -228, y: 6, width: 456, height: 136, rx: 12, fill: "currentColor" }),
      label(0, 62, "add_comment", { class: "tool", "text-anchor": "middle" }),
      label(0, 112, "“Both labels say Submit.”", { "text-anchor": "middle" }));
    const route = s("svg", { class: "route", viewBox: "0 0 1640 148", role: "img" },
      s("line", { x1: 280, x2: 1360, y1: 74, y2: 74, stroke: "currentColor", "stroke-width": 6 }),
      ...[280, 820, 1360].map(cx => s("circle", { cx, cy: 74, r: 14, fill: "currentColor" })),
      request);
    const steps = [
      "Pi read both labels. How can it reply without write access?",
      "Pi calls add_comment through the gateway. gh-aw records the request.",
      "The request moves. GitHub write access stays with the safe-output job.",
    ];
    const status = h("p", { class: "status", role: "status" });
    const el = h("section", { class: "slide pi-slide" },
      h("h2", {}, "Pi can request a reply, not post it"),
      h("div", { class: "handoff", "data-cr-chart": "comment-request" },
        h("div", { class: "pi-record" },
          h("h3", {}, "Pi’s job"),
          h("code", {}, 'read("labels.yml")'),
          h("p", { class: "pi-note" }, "Native edit, write and Bash off"),
          h("p", { class: "authority pi-rejection" }, "No GitHub write access")),
        h("div", { class: "gateway" },
          h("span", { class: "pi-label" }, "gh-aw · example"),
          h("h3", {}, "Managed ", acronym({
            term: "MCP", expansion: "Model Context Protocol", text: "Pi uses this protocol to call tools through gh-aw’s gateway.",
          }), " gateway")),
        h("div", { class: "pi-record" },
          h("h3", {}, "Safe-output job"),
          h("code", {}, "target: triggering"),
          h("p", { class: "pi-note" }, "At most one comment per run"),
          h("p", { class: "authority" }, "May post on this issue")),
        route),
      status,
      h("p", { class: "pi-note isolation" },
        h("strong", {}, "Standalone Pi inherits its launcher’s permissions. "), "Hooks and skills don’t isolate it.", h("br"),
        "In gh-aw, ", h("code", {}, "tools.edit: false"), " disables native edit and write. It doesn’t replace a sandbox."));
    return {
      group: "control", el,
      notes: "What: In this illustrative gh-aw workflow, Pi can read labels.yml and request a reply, but only the separate safe-output job has permission to post it.\nWhy: Tool policy disables native edit, write and Bash. It does not sandbox Pi. The request moves through the managed MCP gateway; GitHub write permission stays with the writer.\nWhen: After the audit trace or saved history, ask who can act. Follow the proposed comment, then distinguish this tool route from inference.",
      ...stepper(2, {
        el, describe: steps.slice(1),
        onStep(step) {
          status.textContent = steps[step];
          const location = ["in Pi’s job", "at the managed MCP gateway", "with the separate safe-output job"][step];
          route.setAttribute("aria-label", `Proposed add_comment ${location}: Both labels say Submit.`);
        },
      }),
      graph: {
        operators: { handoff: { op: "StepRise", params: { count: 2 } } },
        tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
          reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 850, value: 1 }],
        } },
        stepMs: 850, stillMs: 0,
        render({ values }) {
          const position = values["--reveal-1"] + values["--reveal-2"];
          request.setAttribute("transform", `translate(${280 + 540 * position} 0)`);
        },
      },
    };
  },
});
