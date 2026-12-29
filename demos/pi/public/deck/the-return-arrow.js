window.CracktroDeck.slide({
  id: "the-return-arrow",
  scope: true,
  css: `
    .pi-record { padding: 24px 40px; gap: 16px; }
  `,
  build: ({ h, s }) => {
    const arrow = s("svg", { class: "pi-return-arrow", viewBox: "0 0 64 40", width: 64, height: 40, "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" },
      s("path", { d: "M32 4V30M20 20L32 32L44 20" }));
    return {
      group: "product",
      notes: "What: Pi returns the tool result to the conversation and requests another model response, with no new user prompt.\nWhy: The violet return path ends at the next model request, not at the file.\nWhen: After who-edits, before the control band.",
      el: h("section", { class: "slide pi-slide" },
        h("h2", {}, "The tool result returns to the model"),
        h("div", { class: "pi-records" },
          h("div", { class: "pi-record" },
            h("span", { class: "pi-label" }, "File · unchanged"),
            h("p", { class: "pi-literal" }, 'login: "Submit"'),
            h("p", { class: "pi-literal" }, 'signup: "Submit"'),
            h("p", { class: "pi-note" }, "The rejected edit left this file as it was. No arrow points here.")),
          h("div", { class: "pi-record" },
            h("span", { class: "pi-label" }, "Conversation · hypothetical example"),
            h("div", { class: "pi-record" },
              h("span", { class: "pi-label" }, "Tool result · paraphrase"),
              h("p", { class: "pi-rejection" }, "Edit rejected: two matches (example)")),
            h("p", { class: "pi-return" }, arrow, "Returns the result to the next model request"),
            h("div", { class: "pi-record" },
              h("span", { class: "pi-label" }, "Next model request"),
              h("p", {}, "No new user prompt. The model may reply in text or request another tool."))))),
    };
  },
});
