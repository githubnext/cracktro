window.CracktroDeck.slide({
  id: "finale",
  scope: true,
  css: `
    .fn-slide { display:grid; grid-template-columns: 430px 1fr; align-items:center; gap:90px; padding:80px 110px; color:var(--threshold-ink); }
    .fn-focus { position:relative; width:350px; height:350px; border:4px solid var(--threshold-signal); border-radius:50%; }
    .fn-focus::before, .fn-focus::after { content:""; position:absolute; background:var(--threshold-signal); }
    .fn-focus::before { width:100%; height:2px; top:50%; left:0; }
    .fn-focus::after { width:2px; height:100%; left:50%; top:0; }
    .fn-center { position:absolute; z-index:1; inset:33%; border:4px solid var(--threshold-signal); border-radius:50%; background:var(--threshold-paper); }
    .fn-kicker { margin:0 0 24px; color:var(--threshold-signal); font:700 20px/1.2 var(--sans); letter-spacing:.1em; text-transform:uppercase; }
    .fn-slide h1 { margin:0 0 28px; font:700 68px/1.06 var(--display); }
    .fn-message { max-width:790px; margin:0; font:500 32px/1.35 var(--sans); }
  `,
  build({ h }) {
    return {
      group: "finale",
      notes: "What: Prototype the measurement first, before changing selection.\nWhy: Local evidence must show worthwhile cost reduction within an approved missed-failure budget, with fallback still working.\nWhen: This is a synthesis recommendation for a prospective trial, not an experimental result or an implemented gh-aw feature.",
      el: h("section", { class: "slide fn-slide" },
        h("div", { class: "fn-focus", "aria-hidden": "true" }, h("div", { class: "fn-center" })),
        h("div", {},
          h("p", { class: "fn-kicker" }, "The next move"),
          h("h1", {}, "Prototype the measurement first."),
          h("p", { class: "fn-message" }, "Change selection only when local evidence shows worthwhile cost reduction within an approved missed-failure budget—and fallback still works.")
        )
      ),
    };
  },
});
