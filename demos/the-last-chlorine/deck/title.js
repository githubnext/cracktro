window.CracktroDeck.slide({
  id: "title",
  scope: true,
  css: `
    .lc.lc-cover .lc-lead { color: var(--lc-ink); font-size: 47px; font-weight: 650; letter-spacing: -.025em; }
    .lc-cover-map { display: block; width: 100%; height: 100%; }
    .lc-cover-label { font: 700 25px var(--lc-mono); letter-spacing: .08em; }
    .lc-cover-note { font: 22px var(--lc-mono); }
    .slide.active:not(.cr-still) .lc-cover-arrival {
      animation: lc-cover-drift 1.2s cubic-bezier(.16,.65,.27,1) both paused;
    }
    html.motion-off .slide.active .lc-cover-arrival { animation: none; }
    @media (prefers-reduced-motion: reduce) {
      .slide.active .lc-cover-arrival { animation: none; }
    }
    @keyframes lc-cover-drift {
      from { transform: translateX(-82px); }
      to { transform: translateX(0); }
    }
  `,
  build({ s, lcFrame, lcReadout }) {
    const amber = "var(--lc-amber)";
    const cyan = "var(--lc-cyan)";
    const ink = "var(--lc-ink)";
    const muted = "var(--lc-muted)";
    const deep = "var(--lc-deep)";
    const line = "var(--lc-line)";
    const path = (d, attrs = {}) => s("path", { d, fill: "none", ...attrs });
    const label = (x, y, text, fill = muted, attrs = {}) =>
      s("text", { x, y, fill, class: "lc-cover-label", ...attrs }, text);
    const note = (x, y, text, attrs = {}) =>
      s("text", { x, y, fill: muted, class: "lc-cover-note", ...attrs }, text);
    const hull = (x, y, tag, color, size = 1) => s("g", { transform: `translate(${x} ${y}) scale(${size})` },
      path("M-19 -5H19 M-19 5H19", { stroke: color, "stroke-width": 3 }),
      ...[-23, 23].map(cx => s("circle", { cx, r: 15, fill: deep, stroke: color, "stroke-width": 4 })),
      tag ? s("g", {},
        path("M-23 -15Q-23 -47 10 -47", { stroke: amber, "stroke-width": 3 }),
        s("circle", { cx: 28, cy: -47, r: 18, fill: deep, stroke: amber, "stroke-width": 3 }),
        s("text", { x: 28, y: -41, fill: amber, "text-anchor": "middle", "font-family": "var(--lc-mono)", "font-weight": 700, "font-size": 18 }, "Cl")) : null);

    const upstream = "M18 224C198 224 196 119 390 120C590 120 639 224 807 224H874V315H807C639 315 582 419 390 401C206 384 172 342 18 356Z";
    const basin = "M890 224H952C1100 224 1123 140 1266 140H1506C1612 140 1680 194 1680 270S1609 398 1506 398H1266C1116 398 1098 315 952 315H890Z";
    const visual = s("svg", {
      class: "lc-cover-map", viewBox: "0 0 1710 540", role: "img",
      "aria-label": "A dark canal narrows into one orange lock. Vinyl chloride, carrying one chlorine tag, stops just short of the gate. Across the lock, bare cyan ethylene carries no chlorine. This is a schematic, not a count.",
    },
      s("g", { stroke: line, "stroke-width": 1.5, opacity: .48 },
        ...[0, 1, 2].map(i => s("g", { transform: `translate(0 ${i * 19})` },
          path("M18 113C186 112 202 38 388 33C576 28 639 125 752 132"),
          path("M984 369C1085 373 1136 435 1273 436H1532C1611 436 1662 407 1692 380")))),
      path(upstream, { fill: deep, stroke: line, "stroke-width": 3 }),
      path(basin, { fill: deep, stroke: cyan, "stroke-width": 3, "stroke-opacity": .6 }),
      path(basin, { fill: cyan, "fill-opacity": .07 }),
      path("M22 289C186 289 244 230 389 237C522 243 626 297 808 270H849", { stroke: muted, "stroke-opacity": .5, "stroke-width": 2, "stroke-dasharray": "4 13" }),
      path("M916 270H1085C1197 270 1193 193 1307 193H1494C1578 193 1628 228 1628 270S1574 345 1494 345H1307C1200 345 1189 287 1102 287", { stroke: cyan, "stroke-opacity": .33, "stroke-width": 2, "stroke-dasharray": "4 13" }),
      s("g", { opacity: .68 }, hull(246, 275, true, amber, .86), hull(481, 276, true, amber, .86)),
      s("g", { class: "lc-cover-arrival" }, hull(795, 270, true, amber, 1.25)),
      s("g", {},
        s("rect", { x: 863, y: 202, width: 38, height: 135, rx: 5, fill: deep, stroke: amber, "stroke-width": 3 }),
        s("rect", { x: 875, y: 213, width: 14, height: 113, rx: 3, fill: amber }),
        ...[232, 263, 294].map(y => path(`M875 ${y + 13}L889 ${y}`, { stroke: deep, "stroke-width": 4 }))),
      hull(1169, 269, false, cyan, .87),
      hull(1405, 269, false, cyan, 1.55),
      s("circle", { cx: 1405, cy: 269, r: 86, fill: "none", stroke: cyan, "stroke-opacity": .28, "stroke-width": 2 }),
      path("M882 195V110", { stroke: amber, "stroke-width": 2 }),
      label(882, 89, "THE LAST LOCK", amber, { "text-anchor": "middle" }),
      path("M495 395L454 451H143 M1405 405V451H1222", { stroke: line, "stroke-width": 2 }),
      label(143, 489, "VINYL CHLORIDE", ink),
      note(143, 520, "1 chlorine still attached"),
      label(1222, 489, "ETHYLENE", ink),
      note(1222, 520, "No chlorine attached"));

    const readout = lcReadout();
    readout.set("A solvent can disappear before its last chlorine is gone.");
    const el = lcFrame({
      kicker: "Freedman & Gossett · 1989",
      title: "The Last Chlorine",
      lead: "Where did the solvent go?",
      visual,
      readout: readout.el,
      source: "Abstract, p. 2144; Discussion, p. 2150 · laboratory cultures",
      heading: "h1",
    });
    el.classList.add("lc-cover");
    return {
      el, group: "intro",
      enter() { el.classList.remove("cr-still"); },
      still() { el.classList.add("cr-still"); },
      notes: "What: Ask where the starting solvent went. Show vinyl chloride with one chlorine still attached on the dark side of the lock, and chlorine-free ethylene across it.\nWhy: Freedman & Gossett (1989), Abstract, p. 2144; Discussion, p. 2150 (PMC203047). The mixed laboratory cultures could reach ethylene, but the last step appeared slowest and no bottle cleared all its vinyl chloride. The study did not demonstrate field cleanup.\nWhen: Let the orange lock hold the eye. Ask what you would need to see beyond the starting solvent disappearing, then move to the last gate.",
    };
  },
});
