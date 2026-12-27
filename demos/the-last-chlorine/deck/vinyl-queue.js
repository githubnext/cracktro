window.CracktroDeck.slide({
  id: "vinyl-queue",
  scope: true,
  css: `
    .lc .vq-diagram { display:block; width:100%; height:auto; max-height:550px; }
    .vq-field { fill:color-mix(in srgb, var(--lc-deep) 86%, transparent); stroke:var(--lc-line); stroke-width:2; }
    .vq-rule { fill:none; stroke:var(--lc-line); stroke-width:2; }
    .vq-guide { fill:var(--lc-muted); font:650 20px var(--lc-mono); letter-spacing:.07em; }
    .vq-case { fill:var(--lc-ink); font-size:33px; font-weight:750; }
    .vq-result { fill:var(--lc-ink); font-size:29px; font-weight:650; }
    .vq-note { fill:var(--lc-muted); font-size:22px; }
    .vq-vc { color:var(--lc-amber); }
    .vq-eth { color:var(--lc-cyan); }
    .vq-highlight { fill:var(--lc-cyan); fill-opacity:0; }
    .vq-lane.vq-current .vq-highlight { fill-opacity:.07; }
    .vq-lane.vq-current .vq-case { fill:var(--lc-cyan); }
    .vq-content { visibility:hidden; }
    .vq-lane.vq-shown .vq-content { visibility:visible; }
    .slide[data-cr-reframe] .vq-content { visibility:visible; }
    .vq-sequence { fill:none; stroke:var(--lc-muted); stroke-width:3; stroke-linecap:round; stroke-linejoin:round; }
    .vq-reveal .vq-earlier { animation: vq-arrive .68s ease-out both paused; }
    .vq-reveal .vq-later { animation: vq-land .68s ease-out both paused; }
    .vq-reveal .vq-sequence { animation: vq-trace .68s linear both paused; }
    @keyframes vq-arrive {
      from { opacity:0; transform:translateX(-22px); }
      47%, to { opacity:1; transform:none; }
    }
    @keyframes vq-land {
      from, 42% { opacity:0; transform:translateX(-27px); }
      to { opacity:1; transform:none; }
    }
    @keyframes vq-trace {
      from, 23% { stroke-dashoffset:1; }
      74%, to { stroke-dashoffset:0; }
    }
  `,
  build({ s, stepper, lcFrame, lcReadout }) {
    const cases = [
      {
        locator: "FIG. 1 · I-1",
        name: "First culture",
        earlier: [["vc", "7.64 µmol VC had accumulated"], ["note", "PCE additions stopped on day 55"]],
        later: [["vc", "VC fell; some remained"], ["eth", "ETH rose"], ["note", "Leakage may explain part of the decline."]],
        summary: "Fig. 1: on day 55, PCE additions stopped with 7.64 µmol of vinyl chloride present. Ethylene then rose, but some vinyl chloride remained; leakage may explain part of its decline.",
      },
      {
        locator: "FIG. 2 · UPPER",
        name: "Methanol · VI-M5",
        earlier: [["vc", "VC rose first"], ["eth", "ETH rose later"]],
        later: [["eth", "ETH overtook VC late"]],
        summary: "Fig. 2 upper: in the methanol case, vinyl chloride rose first, then ethylene rose and overtook it late.",
      },
      {
        locator: "FIG. 2 · LOWER",
        name: "Glucose · VI-G5",
        earlier: [["vc", "VC accumulated"]],
        later: [["vc", "VC stayed dominant"], ["eth", "Little ETH formed"]],
        summary: "Fig. 2 lower: in the glucose case, vinyl chloride stayed dominant and little ethylene formed.",
      },
    ];
    const intro = "The lanes show the order of changes. One reported measurement anchors the first case.";
    const readout = lcReadout();
    const text = (x, y, cls, value) => s("text", { x, y, class: cls }, value);
    const glyph = (kind, x, y) => s("g", {
      class: `vq-${kind}`, transform: `translate(${x} ${y})`, stroke: "currentColor", "stroke-width": 3,
    },
      s("path", { d: "M-9-2H9M-9 2H9", fill: "none" }),
      s("circle", { cx: -12, r: 5, fill: "var(--lc-deep)" }),
      s("circle", { cx: 12, r: 5, fill: "var(--lc-deep)" }),
      kind === "vc" ? s("path", { d: "M12-5v-6h10m-6-4h8v8h-8Z", fill: "currentColor" }) : null);
    const entries = (cls, x, rows) => s("g", { class: cls },
      rows.map(([kind, value], i) => {
        const y = rows.length === 1 ? 76 : 49 + i * 37;
        return kind === "note"
          ? text(x + 40, y, "vq-note", value)
          : s("g", {}, glyph(kind, x + 12, y - 10), text(x + 40, y, "vq-result", value));
      }));
    const lanes = cases.map(({ locator, name, earlier, later }, i) => s("g", {
      class: "vq-lane", transform: `translate(0 ${85 + 137 * i})`,
    },
    s("rect", { class: "vq-highlight", x: 4, y: 1, width: 1692, height: 135 }),
    s("path", { class: "vq-rule", d: "M42 0H1658" }),
    text(42, 48, "vq-guide", locator),
    text(42, 94, "vq-case", name),
    s("g", { class: "vq-content" },
      entries("vq-earlier", 462, earlier),
      s("path", { class: "vq-sequence", d: "M967 68h73l-14-12m14 12-14 12", pathLength: 1, "stroke-dasharray": "1" }),
      entries("vq-later", 1100, later))));
    const svg = s("svg", { viewBox: "0 0 1700 550", class: "vq-diagram", role: "img" },
      s("rect", { class: "vq-field", x: 2, y: 2, width: 1696, height: 546, rx: 22 }),
      text(42, 56, "vq-guide", "LABORATORY CASE"),
      text(462, 56, "vq-guide", "EARLIER IN EACH CASE"),
      text(1100, 56, "vq-guide", "LATER IN EACH CASE"),
      lanes,
      s("path", { class: "vq-rule", d: "M42 496H1658" }),
      text(42, 529, "vq-guide", "QUALITATIVE SEQUENCE · GLYPHS DO NOT SHOW AMOUNTS"),
      glyph("vc", 1112, 522), text(1144, 529, "vq-guide", "VINYL CHLORIDE"),
      glyph("eth", 1458, 522), text(1492, 529, "vq-guide", "ETHYLENE"));
    const el = lcFrame({
      kicker: "02 / what accumulated",
      title: "Vinyl chloride can pile up",
      lead: "Follow vinyl chloride (VC) and ethylene (ETH) across three laboratory cases.",
      visual: svg,
      readout: readout.el,
      source: "p. 2147 · Figs. 1–2 and Results",
    });
    let current = 0;
    return {
      el, group: "route",
      ...stepper(cases.length, { el, describe: cases.map(c => c.summary), onStep(i, total, { instant }) {
        lanes.forEach((lane, j) => {
          lane.classList.toggle("vq-shown", j < i);
          lane.classList.toggle("vq-current", j === i - 1);
          lane.classList.toggle("vq-reveal", !instant && i > current && j === i - 1);
        });
        svg.setAttribute("aria-label", i ? cases.slice(0, i).map(c => c.summary).join(" ") : intro);
        readout.set(i ? cases[i - 1].summary : intro, !instant);
        current = i;
      } }),
    };
  },
});
