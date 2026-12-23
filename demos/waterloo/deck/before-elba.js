window.CracktroDeck.slide({
  id: "before-elba",
  scope: true,
  css: `
    .wl-before-elba .life { position: absolute; inset: 238px 64px auto 98px; display: grid;
      grid-template-columns: 1fr 610px; gap: 80px; font-size: 34px; }
    .wl-before-elba ol { list-style: none; }
    .wl-before-elba li { display: grid; grid-template-columns: 224px 1fr; padding: 0 0 30px 36px;
      position: relative; border-left: 6px solid var(--line); }
    .wl-before-elba li:last-child { border-color: transparent; }
    .wl-before-elba li::before { content: ""; position: absolute; left: -14px; top: 10px;
      width: 22px; height: 22px; background: var(--gold); }
    .wl-before-elba li b { color: var(--gold); font: 800 32px/1.35 var(--mono); }
    .wl-before-elba .bust { position: absolute; width: 610px; height: 400px; right: 64px; top: 40px; }
    .wl-before-elba .bust .wl-description { width: 88%; font-size: 32px; }
    .wl-before-elba .life aside.wl-panel { align-self: start; margin-top: 202px; background: var(--parchment);
      color: var(--brown); padding: 28px 36px; font-size: 32px; }
    .wl-before-elba h3 { font-size: 42px; }
    .wl-before-elba .life aside p { margin-top: 18px; }
    .wl-before-elba aside b { display: block; }
  `,
  build({ h, bust, C, rgb }) {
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
    const event = (years, text) => h("li", {}, h("b", {}, years), text);
    const el = h("section", { class: "slide wl wl-before-elba" },
      h("header", { class: "wl-head" },
        h("p", { class: "wl-kicker" }, "Napoleon Bonaparte · 1769 to 1814"),
        h("h2", {}, "From Corsica to the throne to Elba")),
      portrait.host,
      h("div", { class: "life" },
        h("ol", {},
          event("1769–93", "Born on Corsica, you command French cannons at Toulon. At 24, you become a general."),
          event("1796–97", "You win a string of battles in Italy. France knows your name."),
          event("1799", "You help overthrow the government. As First Consul, you now lead France."),
          event("1804", "You crown yourself Emperor of the French."),
          event("1812–13", "Your invasion of Russia ends in a disastrous retreat. A year later, you lose at Leipzig."),
          event("1814", "Allied armies enter Paris. You give up the throne and go into exile on Elba.")),
        h("aside", { class: "wl-panel" },
          h("h3", {}, "What France kept"),
          h("p", {}, h("b", {}, "1800 · Banque de France"), "The bank helps pay your soldiers."),
          h("p", {}, h("b", {}, "1802 · Lycées"), "State secondary schools, at first for boys only."),
          h("p", {}, h("b", {}, "1804 · Civil Code"), "One set of rules for marriage and property across France."))));
    return { id: "before-elba", group: "road", el, ...portrait.mount(el) };
  },
});
