window.CracktroDeck.slide({
  id: "before-elba",
  scope: true,
  css: `
    .wl-before-elba .life { position: absolute; inset: 0 64px; display: grid; grid-template-columns: repeat(6, 1fr); }
    .wl-before-elba .flight { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wl-before-elba .life p { position: relative; margin-top: var(--level); padding: 20px 14px 0;
      font-size: 28px; line-height: 1.2; text-wrap: pretty; background: linear-gradient(#f2c23018, transparent 300px); }
    .wl-before-elba .life p:nth-last-child(-n+2) { background: linear-gradient(#ff8b781a, transparent 300px); }
    .wl-before-elba .life b { position: absolute; left: 14px; bottom: calc(100% + 12px);
      font: 800 44px/1 var(--mono); color: var(--gold); }
    .wl-before-elba .life p:nth-last-child(-n+2) b { color: var(--allied); }
    .wl-before-elba .bust { position: absolute; width: 500px; height: 292px; left: 64px; top: 192px; }
    .wl-before-elba .bust .wl-description { width: 88%; font-size: 28px; }
    .wl-before-elba details { position: absolute; right: 64px; top: 48px; width: 530px; font-size: 26px; line-height: 1.2; }
    .wl-before-elba summary { cursor: pointer; padding: 14px 20px; font-weight: 700; color: var(--parchment); background: var(--plate); }
    .wl-before-elba summary:focus-visible { outline: 4px solid var(--gold); }
    .wl-before-elba details[open] { background: var(--parchment); color: var(--brown); padding-bottom: 16px; }
    .wl-before-elba details p { margin: 10px 20px 0; }
    .wl-before-elba details b { display: block; }
    .wl-before-elba .flight path { stroke-dashoffset: clamp(0, 1 - var(--elapsed, 2) / 1.25, 1); }
    .wl-before-elba .flight path:last-child { stroke-dashoffset: clamp(0, (1.95 - var(--elapsed, 2)) / .7, 1); }
  `,
  build({ h, s, bust, C, rgb, parts }) {
    const portrait = bust("napoleon", "Napoleon in a black bicorne hat, his right hand tucked inside his waistcoat.",
      paint, { position: [45, 28, 116], target: [0, 25, 0], pixel: .25, capacity: 320 });
    function paint(b) {
      const coat = rgb("#203969"), hair = rgb("#473330"), face = rgb("#ffcca0");
      const felt = rgb("#191924"), trim = rgb("#383748");
      b.portrait({ coat, hair, face, cheek: C.skin, fringe: C.gold, braid: C.brass });
      b.box(0, 30, -3, 18, 13, 12, hair);
      // The two upturned leaves meet at the tips of the bicorne.
      b.box(0, 36, 0, 20, 10, 18, felt);
      for (let x = -24; x <= 24; x++) {
        const t = Math.abs(x) / 24, height = 13 - Math.round(10 * t ** 1.7);
        for (const s of [-1, 1]) {
          const z = s * (1 + 10 * (1 - t * t));
          b.box(x, 33 + height / 2, z, 1, height, 3, felt)
            .box(x, 33 + height, z, 1, .7, 3.2, trim);
        }
      }
      b.box(11, 39, 11, 5, 5, 1, C.red).box(11, 39, 11.6, 3.5, 3.5, .5, C.white)
        .box(11, 39, 12, 2, 2, .5, C.blue).box(11, 36, 12, 1, 4, 1, C.black)
        .box(11, 34, 12, 1.6, 1.6, 1, C.gold);
      b.box(9, 11, 8, 2.5, 4, 1, C.red).box(9, 8.5, 8.5, 3, 1, 1, C.steel)
        .box(9, 8.5, 8.5, 1, 3, 1, C.steel).box(9, 8.5, 9.2, 1, 1, 1, C.gold);
      for (let i = 0; i < 12; i++)
        b.box(-17 + i, i * .46, 10, 1, 6, 5, i < 9 ? coat : C.red);
      b.box(-4, 5.5, 10, 4, 4, 3, face).box(-1, 6, 9, 4, 3, 1, face)
        .box(2, 5, 10, 4, 8, 2, C.white).box(.3, 8, 11, 1, 1, 1, C.brass);
    }
    const event = (level, years, text) => h("p", { style: { "--level": `${level}px` } }, h("b", {}, years), text);
    const route = (d, stroke) => s("path", { d, stroke, pathLength: 1, "stroke-dasharray": 1, "data-cr-chart-mark": "" });
    const el = h("section", { class: "slide wl wl-before-elba" },
      h("header", { class: "wl-head" },
        h("p", { class: "wl-kicker" }, "Napoleon Bonaparte · 1769 to 1814"),
        h("h2", {}, "From Corsica to the throne to Elba")),
      portrait.host,
      h("div", { class: "life", "data-cr-chart": "" },
        s("svg", { class: "flight", viewBox: "0 0 1792 1080", fill: "none", "stroke-width": 12, "aria-hidden": "true" },
          route("M0 674 H299 V550 H597 V426 H896 V302 H1195", "var(--gold)"),
          route("M1195 296 V488 H1493 V674 H1792", "var(--allied)")),
        event(674, "1769–93", "Born on Corsica, you command French cannons at Toulon. At 24, you become a general."),
        event(550, "1796–97", "You win a string of battles in Italy. France knows your name."),
        event(426, "1799", "You help overthrow the government. As First Consul, you now lead France."),
        event(302, "1804", "You crown yourself Emperor of the French."),
        event(488, "1812–13", "Your invasion of Russia ends in a disastrous retreat. A year later, you lose at Leipzig."),
        event(674, "1814", "Allied armies enter Paris. You give up the throne and go into exile on Elba.")),
      h("details", {},
        h("summary", {}, "What France kept"),
        h("p", {}, h("b", {}, "1800 · Banque de France"), "The bank helps pay your soldiers."),
        h("p", {}, h("b", {}, "1802 · Lycées"), "State secondary schools, at first for boys only."),
        h("p", {}, h("b", {}, "1804 · Civil Code"), "One set of rules for marriage and property across France.")));
    return { id: "before-elba", group: "road", el, graph: {
      signals: { elapsed: "t" }, stillMs: 2000,
      scene3D: portrait.scene3D, soundtrack: parts["before-elba"],
    } };
  },
});
