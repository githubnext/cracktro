window.CracktroDeck.slide({
  id: "flow",
  css: `
    .shift.timeline svg { display: block; margin: 42px 0; font: 600 30px system-ui, sans-serif; }
    .shift.timeline p { max-width: none; }
  `,
  build({ h, s }) {
    const plot = s("svg", { width: 1420, height: 386, role: "img",
      "aria-label": "Three sorters start together. Parcels A, B and C finish sorting at 2 seconds and load one by one, shipping at 4, 6 and 8 seconds." });
    for (let i = 0; i <= 4; i++) {
      const x = 204 + i * 282;
      plot.append(s("path", { d: `M${x} 62V386`, stroke: "currentColor", "stroke-dasharray": "6 6" }),
        s("text", { x, y: 40, "text-anchor": "middle", fill: "currentColor" }, `${2 * i} s`));
    }
    for (const [i, name] of ["A", "B", "C"].entries()) {
      const y = 82 + i * 104;
      plot.append(s("text", { x: 0, y: y + 51, fill: "currentColor" }, `Parcel ${name}`));
      for (const [x, width, label, fill] of [
        [204, 282, "Sort", "var(--ink)"],
        [486, i * 282, "Wait", "#ead6bb"],
        [486 + i * 282, 282, "Load", "var(--stamp)"],
      ]) {
        if (!width) continue;
        plot.append(s("rect", { x, y, width, height: 80, fill }),
          s("text", { x: x + width / 2, y: y + 51, "text-anchor": "middle",
            fill: label === "Wait" ? "var(--ink)" : "var(--paper)" }, label));
      }
    }
    const el = h("section", { class: "slide shift timeline" },
      h("header", {}, "Three sorters  /  04"),
      h("h1", {}, "Where does the wait go?"),
      plot, h("p", {}, "The first three finish sorting together. Only one can start loading."));
    return { el, group: "light" };
  },
});
