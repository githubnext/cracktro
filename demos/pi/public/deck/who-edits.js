window.CracktroDeck.slide({
  id: "who-edits",
  scope: true,
  build: ({ h, s }) => {
    const arrow = s("svg", { viewBox: "0 0 64 40", width: 64, height: 40, fill: "none", stroke: "currentColor", "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" },
      s("path", { d: "M32 4V30M20 20L32 32L44 20" }));
    return {
      group: "product",
      notes: "What: The model streams text and may request a tool; Pi executes that request through a tool implementation.\nWhy: Keeps the model's request lane distinct from Pi's execution lane, so the model is not shown opening the file.\nWhen: After before-the-call, before the-return-arrow.",
      el: h("section", { class: "slide pi-slide" },
        h("h2", {}, "Who actually touches the file?"),
        h("div", { class: "pi-record" },
          h("span", { class: "pi-label" }, "Model · request lane"),
          h("h3", {}, "The model streams text and may request a tool"),
          h("p", { class: "pi-note" }, "A request names a tool and its arguments. The model does not open or write the file.")),
        h("p", { class: "pi-label" }, arrow, " Tool request, model → Pi · illustrative"),
        h("div", { class: "pi-record" },
          h("span", { class: "pi-label" }, "Pi · execution lane"),
          h("h3", {}, "Pi executes the requested tool, not the model"),
          h("p", { class: "pi-note" }, "Pi runs the request through a tool implementation. Default tools include read, bash, edit and write; the set is configurable and not exhaustive."))),
    };
  },
});
