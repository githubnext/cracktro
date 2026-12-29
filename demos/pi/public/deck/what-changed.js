window.CracktroDeck.slide({
  id: "what-changed",
  scope: true,
  css: `
    .pi-what-branch {
      display: grid; gap: 16px; padding-top: 24px; border-top: 2px dashed var(--pi-rule);
    }
    .pi-what-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 12px 32px; }
    .pi-what-head h3 { margin: 0; font: 700 48px/1.12 var(--display); }
    .pi-what-changed { font-weight: 700; }
  `,
  build: ({ h, s }) => {
    const arrow = s("svg", { class: "pi-return-arrow", viewBox: "0 0 64 40", width: 64, height: 40, "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" },
      s("path", { d: "M32 4V30M20 20L32 32L44 20" }));
    return {
      group: "finale",
      notes: "What: The rejected edit leaves the file unchanged, but its result is in the conversation for the next model request.\nWhy: A possible retry is hypothetical and changes only the login line; a unique text match does not prove intent.\nWhen: Close the talk here.",
      el: h("section", { class: "slide pi-slide" },
        h("h2", {}, "The conversation changed first."),
        h("div", { class: "pi-records" },
          h("div", { class: "pi-record" },
            h("span", { class: "pi-label" }, "File · unchanged"),
            h("p", { class: "pi-literal" }, 'login: "Submit"'),
            h("p", { class: "pi-literal" }, 'signup: "Submit"')),
          h("div", { class: "pi-record" },
            h("span", { class: "pi-label" }, "Conversation · hypothetical example"),
            h("p", { class: "pi-rejection" }, "Edit rejected: two matches"),
            h("p", { class: "pi-return" }, arrow, "Returns the result"),
            h("p", { class: "pi-note" }, "Next model request: no new user prompt."))),
        h("section", { class: "pi-what-branch", "aria-label": "One possible retry" },
          h("div", { class: "pi-what-head" },
            h("h3", {}, "One possible retry"),
            h("span", { class: "pi-label" }, "Hypothetical example"),
            h("p", { class: "pi-note" }, "Retry not guaranteed.")),
          h("div", { class: "pi-records" },
            h("div", { class: "pi-record" },
              h("span", { class: "pi-label" }, "File · only login changed"),
              h("p", { class: "pi-literal pi-what-changed" }, 'login: "Sign in"'),
              h("p", { class: "pi-literal" }, 'signup: "Submit"')),
            h("div", { class: "pi-record" },
              h("span", { class: "pi-label" }, "Conversation · unique text match"),
              h("p", { class: "pi-literal" }, 'login: "Submit"'),
              h("p", { class: "pi-literal" }, '→ login: "Sign in"')))),
      ),
    };
  },
});
