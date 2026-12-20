// Same paragraph on dots and on a flat band. The dots are darker than the canvas in both themes.
for (const group of ["dots", "plain"]) {
  window.CracktroDeck.slide({
    id: `band-${group}`,
    build: ({ h }) => ({
      group,
      el: h("section", { class: "slide bp" },
        h("p", {}, "Plain paragraph"),
        h("div", { class: "bp-panel" }, h("p", {}, "Panel paragraph")),
        group === "dots" ? h("p", { class: "bp-muted" }, "Muted paragraph") : null,
        group === "dots" ? h("div", { class: "bp-gradient" },
          h("p", { class: "bp-dim" }, "Dimmed child"),
          h("div", { class: "bp-dim" }, h("p", {}, "Dimmed ancestor")),
        ) : null,
      ),
    }),
  });
}

window.CracktroDeck.create({
  themes: {
    dots: { pattern: "dots", base: [51, 51, 51], grid: [0, 0, 0, .03, .08], glow: 0 },
    plain: { pattern: "none", glow: 0 },
  },
  lightThemes: {
    dots: { base: [255, 255, 255], grid: [0, 0, 0, .03, .08] },
  },
  css: `
    .bp { padding: 120px 140px; font: 400 20px/1.3 var(--sans); color: light-dark(#111, #fff); }
    .bp-panel { background: var(--surface); }
    .bp-muted { color: light-dark(#767676, #999); }
    .bp-gradient { background: linear-gradient(to right, transparent 70%, #79c0ff) light-dark(#fff, #000); }
    .bp-dim { opacity: .65; color: light-dark(#666, #999); }
  `,
});
