// Settled defects: a fixed-width window with overflow:hidden cuts one line short and hides another entirely.
window.CracktroDeck.slide({
  id: "clip-parent",
  css: `
    .cp-window { position: relative; width: 420px; height: 200px; overflow: hidden; border: 2px solid #30363d; background: var(--surface); color: light-dark(#1f2328, #e6edf3); }
    .cp-wide { white-space: nowrap; }
    .cp-gone { position: absolute; left: 500px; top: 20px; }
  `,
  build: ({ h }) => ({
    el: h(
      "section",
      { class: "slide fx" },
      h("h2", {}, "Clipped by a parent"),
      h("div", { class: "cp-window" }, h("p", { class: "cp-wide" }, "This sentence is far too long for its window"), h("p", { class: "cp-gone" }, "Hidden entirely"))
    ),
  }),
});
