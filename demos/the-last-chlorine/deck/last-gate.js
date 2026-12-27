window.CracktroDeck.slide({
  id: "last-gate",
  scope: true,
  css: `
    .lg-visual { display:grid; gap:9px; }
    .lg-visual svg { display:block; width:100%; height:auto; max-height:490px; }
    .lg-console { fill:color-mix(in srgb, var(--lc-deep) 85%, transparent); stroke:var(--lc-line); stroke-width:2; }
    .lg-meta { fill:var(--lc-muted); font:650 20px var(--lc-mono); letter-spacing:.075em; }
    .lg-last-label { fill:var(--lc-amber); }
    .lg-rail { fill:none; stroke:var(--lc-line); stroke-width:2; }
    .lg-jaw { fill:var(--lc-deep); stroke:var(--lc-muted); stroke-width:2; }
    .lg-last .lg-jaw { stroke:var(--lc-amber); }
    .lg-pass .lg-jaw { animation: lg-open .68s ease-in-out paused; }
    @keyframes lg-open { 30%, 64% { transform:translateY(var(--lg-open)); } }
    .lg-parcel { transform:translateX(var(--lg-x)); }
    .lg-animate .lg-parcel { --cr-tween:transform .68s cubic-bezier(.39,.05,.38,1); }
    .lg-carbon { fill:var(--lc-deep); stroke:var(--lc-ink); stroke-width:3; }
    .lg-element { fill:var(--lc-ink); font:750 24px var(--lc-mono); }
    .lg-parcel.lg-ethylene .lg-carbon { stroke:var(--lc-cyan); }
    .lg-parcel.lg-ethylene .lg-element { fill:var(--lc-cyan); }
    .lg-chlorine { color:var(--lc-amber); }
    .lg-chlorine .lg-element { fill:currentColor; font-size:22px; }
    .lg-chlorine.lg-removed { opacity:0; }
    .lg-animate .lg-chlorine { --cr-tween:opacity .28s ease; }
    .lg-animate .lg-chlorine.lg-release { animation: lg-release .65s ease-out both paused; }
    @keyframes lg-release {
      from, 29% { opacity:1; transform:translateY(0); }
      to { opacity:0; transform:translateY(var(--lg-drift)); }
    }
    .lg-station { color:var(--lc-muted); }
    .lg-station.lg-visited { color:var(--lc-ink); }
    .lg-station.lg-active { color:var(--lc-amber); }
    .lg-station:first-of-type.lg-active { color:var(--lc-ink); }
    .lg-station.lg-ethylene { color:var(--lc-cyan); }
    .lg-station.lg-active .lg-node { stroke-width:4; }
    .lg-node { fill:var(--lc-deep); stroke:currentColor; stroke-width:2; }
    .lg-name { fill:currentColor; font-size:37px; font-weight:750; }
    .lg-count { fill:currentColor; font:650 23px var(--lc-mono); }
    .lg-full { fill:var(--lc-muted); font-size:23px; }
    .lg-controls { display:flex; justify-content:space-between; align-items:center; gap:24px; padding:0 15px; }
    .lc .lg-hint { color:var(--lc-muted); font:550 20px/1.3 var(--lc-mono); }
    .lc .lg-advance[aria-disabled="true"] { cursor:default; color:var(--lc-cyan); }
  `,
  build({ h, s, stepper, lcFrame, lcReadout }) {
    const names = [
      ["PCE", "Tetrachloroethene"],
      ["TCE", "Trichloroethene"],
      ["1,2-DCEs", "1,2-Dichloroethenes"],
      ["VC", "Vinyl chloride"],
      ["ETH", "Ethylene"],
    ];
    const xs = [174, 502, 830, 1158, 1510];
    const total = names.length - 1;
    const lines = [
      "PCE starts with four chlorines on a two-carbon backbone.",
      "TCE: hydrogen replaces one chlorine. Three chlorines remain.",
      "1,2-DCEs: two chlorines remain, one on each carbon.",
      "Vinyl chloride (VC): just one chlorine remains. The route has not reached ethylene.",
      "Ethylene (ETH): none of the original four chlorines remains attached.",
    ];
    const readout = lcReadout();
    const label = (x, y, cls, text, anchor = "middle") =>
      s("text", { x, y, class: cls, "text-anchor": anchor }, text);
    const gates = xs.slice(1).map((x, i) => {
      const mid = (x + xs[i]) / 2;
      const last = i === total - 1;
      const height = last ? 75 : 32 + i * 5;
      const jaw = (y, offset) => s("rect", {
        x: mid - 12, y, width: 24, height, rx: 5, class: "lg-jaw", "--lg-open": `${offset}px`,
      });
      return s("g", { class: last ? "lg-last" : "" },
        last ? label(mid, 110, "lg-meta lg-last-label", "FINAL GATE") : null,
        jaw(134, -22), jaw(336 - height, 22));
    });
    const chlorine = [[-29, -85, 161], [29, 85, 161], [-29, -85, 309], [29, 85, 309]]
      .map(([carbon, x, y]) => s("g", { class: "lg-chlorine", "--lg-drift": y < 235 ? "-48px" : "48px" },
        s("path", { d: `M${carbon} 235L${x} ${y}`, stroke: "currentColor", "stroke-width": 3 }),
        s("circle", { cx: x, cy: y, r: 23, fill: "var(--lc-deep)", stroke: "currentColor", "stroke-width": 3 }),
        label(x, y + 7, "lg-element", "Cl")));
    const parcel = s("g", { class: "lg-parcel" }, chlorine,
      s("path", { class: "lg-carbon", d: "M-29 230H29M-29 240H29" }),
      [-29, 29].map(x => s("g", {},
        s("circle", { class: "lg-carbon", cx: x, cy: 235, r: 23 }),
        label(x, 243, "lg-element", "C"))));
    const stations = names.map(([short, full], i) => s("g", {
      class: `lg-station${i === total ? " lg-ethylene" : ""}`,
    },
    s("path", { class: "lg-rail", d: `M${xs[i]} 336v28` }),
    s("circle", { class: "lg-node", cx: xs[i], cy: 364, r: 8 }),
    label(xs[i], 414, "lg-name", short),
    label(xs[i], 446, "lg-full", full),
    label(xs[i], 478, "lg-count", `${total - i} Cl`)));
    const svg = s("svg", {
      viewBox: "0 0 1700 500", role: "img", "aria-label": "Five compounds on the dechlorination pathway.",
    },
    s("rect", { class: "lg-console", x: 2, y: 2, width: 1696, height: 496, rx: 22 }),
    label(44, 47, "lg-meta", "TWO CARBONS THROUGH FOUR GATES", "start"),
    label(1656, 47, "lg-meta", "Cl = CHLORINE ATOM", "end"),
    s("path", { class: "lg-rail", d: "M42 134H1658M42 336H1658M42 364H1658" }),
    s("path", {
      class: "lg-rail", d: "M42 235H1658M1644 225l14 10-14 10", "stroke-dasharray": "4 7",
    }),
    gates, parcel, s("g", {}, stations));

    let current = 0;
    let painted = false;
    const next = h("button", { class: "lg-advance", type: "button" }, "Pass the next gate →");
    next.addEventListener("click", () => {
      if (current < total) window.CracktroDeck.deck()?.step(1);
    });
    const el = lcFrame({
      kicker: "01 / the reaction pathway",
      title: "One chlorine left. One more step.",
      lead: "Follow the same two carbon atoms from PCE to ethylene. Each gate replaces one chlorine with hydrogen.",
      visual: h("div", { class: "lg-visual" }, svg, h("div", { class: "lg-controls" },
        h("p", { class: "lg-hint" }, "Hydrogen not shown · Gate widths do not represent reaction speeds."), next)),
      focus: svg,
      readout: readout.el,
      source: "p. 2148 · Results, dechlorination pathway",
    });
    return {
      el, group: "route",
      ...stepper(total, { el, describe: lines.slice(1), onStep(i, total, { instant }) {
        const animate = !instant && painted && Math.abs(i - current) === 1;
        svg.classList.toggle("lg-animate", animate);
        gates.forEach((g, j) => g.classList.toggle("lg-pass", animate && j === Math.min(i, current)));
        chlorine.forEach((atom, j) => {
          atom.classList.toggle("lg-removed", j >= total - i);
          atom.classList.toggle("lg-release", animate && i > current && j === total - i);
        });
        stations.forEach((station, j) => {
          station.classList.toggle("lg-visited", j <= i);
          station.classList.toggle("lg-active", j === i);
        });
        parcel.style.setProperty("--lg-x", `${xs[i]}px`);
        parcel.classList.toggle("lg-ethylene", i === total);
        svg.setAttribute("aria-label", `PCE → TCE → 1,2-DCEs → VC → ethylene. ${lines[i]}`);
        next.textContent = i === total ? "Ethylene reached" : "Pass the next gate →";
        next.setAttribute("aria-disabled", String(i === total));
        current = i;
        painted = true;
        readout.set(lines[i], !instant);
      } }),
    };
  },
});
