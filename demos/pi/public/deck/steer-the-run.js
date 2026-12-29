window.CracktroDeck.slide({
  id: "steer-the-run",
  scope: true,
  css: `
    .pi-steer-strip { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 40px; }
    .pi-steer-card--queued { border-style: dashed; border-color: var(--pi-secondary); }
    .pi-steer-key { margin: 0; font: 700 64px/1 var(--mono); color: var(--pi-ink); }
    .pi-steer-action { margin: 0; font: 600 40px/1.2 var(--sans); color: var(--pi-ink); }
    .pi-steer-time { margin: 0; font: 400 32px/1.3 var(--sans); color: var(--pi-secondary); }
  `,
  build: ({ h }) => {
    const control = (cardClass, label, key, action, timing) =>
      h("div", { class: `pi-record pi-steer-card ${cardClass}` },
        h("span", { class: "pi-label" }, label),
        h("p", { class: "pi-steer-key" }, key),
        h("p", { class: "pi-steer-action" }, action),
        h("p", { class: "pi-steer-time" }, timing));
    return {
      group: "control",
      notes: "What: Enter steers the current run, Alt+Enter queues a follow-up and Escape interrupts the current task.\nWhy: Steering reaches the next response; a follow-up waits until pending work finishes.\nWhen: After the control band header, before which-history.",
      el: h("section", { class: "slide pi-slide" },
        h("h2", {}, "Three ways to step in"),
        h("div", { class: "pi-steer-strip" },
          control("", "Active · steer", "Enter", "Steer the current run",
            "Delivered after the current response and its tool calls finish, before the next response."),
          control("pi-steer-card--queued", "Queued · follow-up", "Alt+Enter", "Queue a follow-up",
            "Waits until the current task finishes. Pending work completes first."),
          control("", "Stop", "Escape", "Interrupt the current task",
            "Queued messages return to the editor.")),
        h("p", { class: "pi-note" }, "Timing depends on the current response and its tool calls. This board covers only these three controls.")),
    };
  },
});
