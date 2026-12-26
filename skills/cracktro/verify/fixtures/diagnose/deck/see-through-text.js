// Four surfaces that must be opaque: a tinted card, an outlined card, a dimmed card over chart marks, and SVG text over a stroke.
// Rules, accent bars and gradient-filled glyphs are not panels and stay clean.
window.CracktroDeck.slide({
  id: "see-through-text",
  css: `
    .st-card { position: absolute; left: 140px; top: 300px; padding: 20px; border: 2px solid #79c0ff; border-radius: 12px; color: #f0f6fc;
      background: color-mix(in srgb, #79c0ff 10%, transparent); }
    .st-chart { position: absolute; left: 700px; top: 270px; width: 540px; height: 180px; }
    .st-dim { position: absolute; left: 780px; top: 315px; width: 360px; padding: 18px; border: 2px solid #79c0ff; border-radius: 12px;
      background: var(--surface); opacity: .4; color: light-dark(#1f2328, #f0f6fc); }
    .st-safe { position: absolute; left: 700px; top: 390px; width: 360px; padding: 18px; border: 2px solid #79c0ff; border-radius: 12px;
      background: var(--surface); color: light-dark(#1f2328, #f0f6fc); }
    .st-outline { position: absolute; left: 140px; top: 620px; padding: 20px; border: 2px solid #79c0ff; color: light-dark(#1f2328, #f0f6fc); }
    .st-rule { position: absolute; left: 700px; top: 620px; padding-bottom: 8px; border-bottom: 2px solid #79c0ff; color: light-dark(#1f2328, #f0f6fc); }
    .st-accent { position: absolute; left: 700px; top: 720px; padding-left: 16px; border-left: 4px solid #79c0ff; color: light-dark(#1f2328, #f0f6fc); }
    .st-gradient { position: absolute; left: 1320px; top: 620px; font: 700 48px sans-serif; color: transparent;
      background: linear-gradient(90deg, light-dark(#0b3d91, #79c0ff), light-dark(#5a1e8c, #d2a8ff)); -webkit-background-clip: text; background-clip: text; }
    .st-svg { position: absolute; left: 1320px; top: 300px; width: 440px; height: 120px; overflow: visible; }
    .st-svg text { fill: #f0f6fc; font: 700 34px sans-serif; }
    .st-svg line { stroke: #f0883e; stroke-width: 4; }
    .st-svg .plate { fill: var(--surface); }
    .st-svg .plate-text { fill: light-dark(#1f2328, #f0f6fc); }
    .st-svg .halo { paint-order: stroke; stroke: var(--surface); stroke-width: 6px; stroke-linejoin: round; }
  `,
  build: ({ h }) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "st-chart");
    svg.setAttribute("viewBox", "0 0 540 180");
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", "M0 150 L130 110 L260 135 L400 55 L540 80");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "#58a6ff");
    path.setAttribute("stroke-width", "6");
    const line = document.createElementNS(svg.namespaceURI, "line");
    line.setAttribute("x1", "0");
    line.setAttribute("x2", "540");
    line.setAttribute("y1", "90");
    line.setAttribute("y2", "90");
    line.setAttribute("stroke", "#3fb950");
    line.setAttribute("stroke-width", "4");
    svg.append(path, line);

    const label = document.createElementNS(svg.namespaceURI, "svg");
    label.setAttribute("class", "st-svg");
    label.setAttribute("viewBox", "0 0 440 120");
    const labelLine = document.createElementNS(svg.namespaceURI, "line");
    labelLine.setAttribute("x1", "0");
    labelLine.setAttribute("x2", "440");
    labelLine.setAttribute("y1", "60");
    labelLine.setAttribute("y2", "60");
    const haloLine = document.createElementNS(svg.namespaceURI, "line");
    haloLine.setAttribute("x1", "0");
    haloLine.setAttribute("x2", "440");
    haloLine.setAttribute("y1", "105");
    haloLine.setAttribute("y2", "105");
    const plate = document.createElementNS(svg.namespaceURI, "rect");
    plate.setAttribute("class", "plate");
    plate.setAttribute("x", "5");
    plate.setAttribute("y", "0");
    plate.setAttribute("width", "430");
    plate.setAttribute("height", "48");
    const plateText = document.createElementNS(svg.namespaceURI, "text");
    plateText.setAttribute("class", "plate-text");
    plateText.setAttribute("x", "220");
    plateText.setAttribute("y", "35");
    plateText.setAttribute("text-anchor", "middle");
    plateText.textContent = "Opaque SVG card";
    const text = document.createElementNS(svg.namespaceURI, "text");
    text.setAttribute("x", "220");
    text.setAttribute("y", "72");
    text.setAttribute("text-anchor", "middle");
    text.textContent = "Label over a line";
    const haloText = document.createElementNS(svg.namespaceURI, "text");
    haloText.setAttribute("class", "halo");
    haloText.setAttribute("x", "220");
    haloText.setAttribute("y", "117");
    haloText.setAttribute("text-anchor", "middle");
    haloText.textContent = "Halo label";
    label.append(plate, plateText, labelLine, haloLine, text, haloText);

    const el = h("section", { class: "slide fx" },
      h("h2", {}, "See-through text"),
      svg,
      h("div", { class: "st-card" }, "Tinted text card"),
      h("div", { class: "st-dim" }, "Dimmed card over chart"),
      h("div", { class: "st-safe" }, "Opaque card over chart"),
      h("div", { class: "st-outline" }, "Outlined text card"),
      h("div", { class: "st-rule" }, "Header over a rule"),
      h("div", { class: "st-accent" }, "Quote with an accent bar"),
      h("div", { class: "st-gradient" }, "Gradient title"),
      label,
    );
    return { el };
  },
});
