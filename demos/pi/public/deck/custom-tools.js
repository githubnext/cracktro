const model = new URL("../sim/custom-tools.js", import.meta.url).href;

window.CracktroDeck.slide({
  id: "custom-tools",
  scope: true,
  css: `
    .slide.pi-slide { gap: 32px; padding-top: 88px; }
    .tool-inputs, .tool-inputs label, .tool-row { display: flex; align-items: center; gap: 18px; }
    .tool-inputs { gap: 48px; font: 550 36px/1.25 var(--sans); }
    .tool-inputs .pi-label { margin-right: auto; letter-spacing: 0; text-transform: none; font-size: 32px; }
    .tool-inputs label, .tool-inputs input { cursor: pointer; }
    .tool-inputs input { margin: 0; width: 40px; height: 40px; accent-color: var(--pi-return); }
    .tool-flow { display: grid; gap: 32px; }
    .tool-flow .pi-record { grid-template-rows: auto auto 184px auto; }
    .tool-flow .pi-literal { font-size: 36px; }
    .tool-row { justify-content: space-between; height: 50%; }
    .tool-row span { color: var(--pi-secondary); font: 600 32px/1.2 var(--sans); }
    .tool-row .match, .tool-check { color: var(--pi-return); }
    .tool-check { border-top: 2px solid var(--pi-rule); padding-top: 20px; font: 650 40px/1.2 var(--sans); }
    .tool-flow .pi-rejection { color: var(--pi-rejection); }
    .tool-result { border-top: 4px solid; padding-top: 24px; font: 700 52px/1.2 var(--display); }
    .slide .pi-note { max-width: none; }
  `,
  build: ({ h, stepper }) => {
    const text = h("input", { type: "checkbox", disabled: true });
    const field = h("input", { type: "checkbox", disabled: true });
    const request = h("pre", { class: "pi-literal" });
    const schema = h("p", { class: "tool-check" });
    const guard = h("p", { class: "tool-check" });
    const rows = { login: h("span"), signup: h("span") };
    const result = h("div", { class: "tool-result", role: "status", "aria-live": "polite", "aria-atomic": "true" });
    const el = h("section", { class: "slide pi-slide" },
      h("h2", {}, "A valid request can match twice"),
      h("div", { class: "tool-inputs" },
        h("span", { class: "pi-label" }, "What-if simulation · lookup_label"),
        h("label", {}, text, 'Send text: "Submit"'),
        h("label", {}, field, 'Send field: "login"')),
      h("div", { class: "tool-flow", role: "group", "aria-label": "Request to result flow" },
        h("div", { class: "pi-records" },
          h("div", { class: "pi-record" },
            h("h3", {}, "Pi checks the schema"),
            h("p", { class: "pi-note" }, "Required string: text. Optional: field."),
            request, schema),
          h("div", { class: "pi-record" },
            h("h3", {}, "Your tool checks the labels"),
            h("p", { class: "pi-note" }, "In execute, require exactly one match."),
            h("div", {}, ...Object.entries(rows).map(([key, mark]) =>
              h("div", { class: "tool-row" }, h("code", { class: "pi-literal" }, `${key}: "Submit"`), mark))),
            guard)),
        result),
      h("p", { class: "pi-note" }, "Pi validates JSON Schema, not TypeBox refinements. Check those in execute."));

    let worker;
    let unwire = [];
    function clear(message) {
      text.disabled = field.disabled = true;
      request.textContent = schema.textContent = guard.textContent = "";
      for (const mark of Object.values(rows)) mark.textContent = "";
      result.textContent = message;
    }
    function unavailable() {
      clear("Simulation unavailable. Revisit this slide to retry.");
    }
    function paint({ request: json, valid, matches, result: summary }, inputs) {
      text.checked = inputs.includeText;
      field.checked = inputs.includeField;
      request.textContent = json;
      schema.textContent = valid ? "Valid arguments" : "Missing text";
      schema.classList.toggle("pi-rejection", !valid);
      for (const [key, mark] of Object.entries(rows)) {
        const match = matches.includes(key);
        mark.textContent = !valid ? "Not checked" : match ? "Match" : "No match";
        mark.classList.toggle("match", match);
      }
      guard.textContent = !valid ? "Not called" : matches.length === 1 ? "Unique" : "Ambiguous";
      guard.classList.toggle("pi-rejection", valid && matches.length !== 1);
      if (result.textContent !== summary) result.textContent = summary;
    }
    function apply(step) {
      const active = worker;
      active.input({ includeText: step >= 1, includeField: step === 2 }).catch(() => {
        if (active === worker) unavailable();
      });
    }
    const presenter = stepper(2, {
      el,
      describe(step) {
        if (step === 1) return "What if the request contains only the text Submit? Is a valid request enough to pick one field?";
        if (step === 2) return "What if the request names the login field as well as the text Submit?";
        return "What if the request omits the required text? Will Pi call execute?";
      },
      onStep(step, _total, { instant }) {
        if (instant) {
          paint({
            request: '{\n  "text": "Submit",\n  "field": "login"\n}', valid: true,
            matches: ["login"], result: "One match. The tool returns the login field.",
          }, { includeText: true, includeField: true });
        } else if (worker) apply(step);
        else clear("Loading example…");
      },
    });
    return window.CracktroSim.attach({
      group: "extensibility",
      el, ...presenter, stepNav: true,
      notes: "What: An extension can use pi.registerTool to define a tool’s parameters and execute callback. This illustrative what-if models lookup_label over two fixed labels, not a Pi run or a file edit.\nWhy: Pi checks JSON Schema but does not run Type.Refine. Our tool requires a unique match in execute. A valid text string can still match twice.\nWhen: Ask who rejects missing text. Then send Submit alone and predict what adding the login field changes.",
      leave() {
        worker = undefined;
        for (const off of unwire) off();
        unwire = [];
        text.disabled = field.disabled = true;
      },
    }, {
      sims: { lookup: { model } }, autostart: false,
      ready({ lookup }) {
        if (lookup.status === "FAILED") return unavailable();
        worker = lookup;
        unwire = [lookup.control(text, "includeText"), lookup.control(field, "includeField")];
        lookup.onFrame(snapshot => {
          if (worker !== lookup) return;
          if (snapshot.error) return unavailable();
          text.disabled = field.disabled = false;
          paint(snapshot.state, snapshot.inputs);
        });
        apply(presenter.current());
      },
    });
  },
});
