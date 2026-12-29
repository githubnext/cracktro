window.CracktroDeck.slide({
  id: "providers-and-mcp",
  scope: true,
  css: `
    .slide.pi-slide { gap: 36px; }
    .boundary { position: relative; }
    .boundary h3 { margin: 0 0 12px; font: 700 43px/1.14 var(--display); }
    .boundary p { color: var(--pi-secondary); font: 450 36px/1.32 var(--sans); }
    .zone { display: grid; grid-template-columns: 540px 550px 550px; text-align: center; }
    .zone > :first-child { padding-left: 36px; text-align: left; }
    .outside { height: 270px; padding-top: 22px; }
    .outside .pi-label { display: block; margin-bottom: 20px; }
    .inside { height: 318px; align-items: end; padding-bottom: 42px; }
    .inside.pi-record { border: none; box-shadow: inset 0 0 0 2px var(--pi-rule); padding-inline: 0; padding-top: 0; gap: 0; align-content: end; }
    .inside code { display: block; margin: 22px 0 14px; font: 600 38px/1.2 var(--mono); }
    .requests { position: absolute; left: 0; top: 144px; width: 100%; color: var(--pi-return); pointer-events: none; }
    .requests text { fill: var(--surface); font: 600 39px var(--mono); text-anchor: middle; }
    .slide .conclusion { max-width: none; font: 600 42px/1.25 var(--sans); }
  `,
  build: ({ h, s, svgLabel, acronym, stepper }) => {
    const label = svgLabel();
    const requests = ["copilot/auto", "add_comment"].map((name, i) => {
      const x = 815 + i * 550;
      const stem = s("line", { x1: x, x2: x, y1: 282, y2: 224, stroke: "currentColor", "stroke-width": 7 });
      const tag = s("g", { transform: `translate(${x} 224)`, "data-cr-chart-mark": "" },
        s("rect", { x: -185, y: -44, width: 370, height: 88, rx: 12, fill: "currentColor" }),
        label(0, 14, name));
      return { x, stem, tag };
    });
    const paths = s("svg", { class: "requests", viewBox: "0 0 1640 300", role: "img" },
      ...requests.map(({ x, stem, tag }) => s("g", {},
        s("line", { x1: x, x2: x, y1: 54, y2: 282, stroke: "var(--pi-rule)", "stroke-width": 4, "stroke-dasharray": "8 10" }),
        stem, s("circle", { cx: x, cy: 282, r: 12, fill: "currentColor" }), tag)));
    const steps = [
      "Pi reads both “Submit” labels locally. Which requests leave the sandbox?",
      "Pi asks the model through the inference proxy. The answer can suggest a tool call.",
      "Pi requests a comment through the MCP gateway. Nothing is posted or patched.",
    ];
    const status = h("p", { class: "conclusion", role: "status" });
    const el = h("section", { class: "slide pi-slide" },
      h("h2", {}, "Models and MCP follow different paths"),
      h("div", { class: "boundary", "data-cr-chart": "sandbox-requests" },
        h("div", { class: "zone outside" },
          h("div", {},
            h("span", { class: "pi-label" }, "gh-aw · outside Pi"),
            h("p", {}, "Provider and GitHub credentials stay outside the sandbox.")),
          h("div", {},
            h("h3", {}, acronym({ term: "AWF", expansion: "Agent Workflow Firewall", text: "Its inference proxy enforces turn and credit limits." }), " inference proxy"),
            h("p", {}, "Routes the model request")),
          h("div", {}, h("h3", {}, "Managed MCP gateway"), h("p", {}, "The only native MCP route"))),
        h("div", { class: "zone inside pi-record" },
          h("div", {},
            h("span", { class: "pi-label" }, "Pi’s sandbox · example"),
            h("code", {}, 'read("labels.yml")'),
            h("p", {}, 'login: "Submit"', h("br"), 'signup: "Submit"')),
          h("div", {}, h("h3", {}, "Model request"), h("p", {}, "Why did the edit fail?")),
          h("div", {}, h("h3", {}, "Proposed reply"), h("p", {}, "“Both labels say Submit.”"))),
        paths),
      status);
    return {
      group: "extensibility", el,
      notes: "What: In this illustrative gh-aw run, Pi reads labels.yml locally, sends copilot/auto inference through the AWF proxy and proposes add_comment through the managed MCP gateway.\nWhy: Native MCP can’t connect directly to arbitrary servers here. Provider and GitHub credentials stay outside Pi’s sandbox. The request is not a post or a patch.\nWhen: Ask which calls cross the boundary. In standalone Pi, use models.json or a provider extension for inference and register MCP servers separately for tools.",
      ...stepper(2, {
        el, describe: steps.slice(1),
        onStep(step) {
          status.textContent = steps[step];
          paths.setAttribute("aria-label", [
            "copilot/auto and add_comment are inside Pi’s sandbox.",
            "copilot/auto reaches the AWF inference proxy. The proposed add_comment remains inside.",
            "copilot/auto reaches the AWF inference proxy and add_comment reaches the managed MCP gateway.",
          ][step]);
        },
      }),
      graph: {
        operators: { routes: { op: "StepRise", params: { count: 2 } } },
        tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
          reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 850, value: 1 }],
        } },
        stepMs: 850, stillMs: 0,
        render({ values }) {
          requests.forEach(({ x, stem, tag }, i) => {
            const y = 224 - 170 * values[`--reveal-${i + 1}`];
            stem.setAttribute("y2", y);
            tag.setAttribute("transform", `translate(${x} ${y})`);
          });
        },
      },
    };
  },
});
