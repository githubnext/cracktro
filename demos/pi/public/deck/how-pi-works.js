window.CracktroDeck.slide({
  id: "how-pi-works",
  scope: true,
  build: ({ h, s, TITLE }) => {
    const arrow = s("svg", { class: "pi-return-arrow", viewBox: "0 0 64 40", width: 64, height: 40, "aria-hidden": "true" },
      s("path", { d: "M58 20H10M22 8L10 20L22 32", "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    return {
      group: "title",
      notes: "What: Title slide: Pi is a coding-agent harness around a model, not the model.\nWhy: Separates the product from the model before the failed-edit example.\nWhen: Open the talk here.",
      el: h("section", { class: "slide pi-slide" },
        h("h1", {}, TITLE),
        h("p", {}, "Pi is a coding-agent harness around a model, not the model."),
        h("div", { class: "pi-records" },
          h("div", { class: "pi-record" },
            h("span", { class: "pi-label" }, "Model"),
            h("h3", {}, "Proposes"),
            h("p", { class: "pi-note" }, "Returns text or a tool call.")),
          h("div", { class: "pi-record" },
            h("span", { class: "pi-label" }, "Pi harness"),
            h("h3", {}, "Executes"),
            h("p", { class: "pi-note" }, "Builds requests and runs tools."))),
        h("p", { class: "pi-return" }, arrow, "Tool result returns to the model's next request."),
        h("p", { class: "pi-note" }, "What happens when an edit fails?")),
    };
  },
});
