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
    .wl-before-elba .bust { position: absolute; width: 352px; right: 193px; top: 36px;
      background: radial-gradient(circle at 50% 56%, #ca7138 0 58%, transparent 58.5%); }
    .wl-before-elba .life aside.wl-panel { align-self: start; margin-top: 150px; background: var(--parchment);
      color: var(--brown); padding: 28px 36px; font-size: 32px; }
    .wl-before-elba h3 { font-size: 42px; }
    .wl-before-elba .life aside p { margin-top: 18px; }
    .wl-before-elba aside b { display: block; }
  `,
  build({ h, pixels }) {
    const bust = pixels([
      "...........kkkkkkkkkk...........",
      ".........kkhhhhhhhhhhkk.........",
      ".......kkhhkkkkkkkkkkkkkk.......",
      ".....kkhhkkkkkkkkkkkkkrkkk......",
      "...kkhhkkkkkkkkkkkkkkrwrkkkk....",
      ".kkhkkkkkkkkkkkkkkkkrwbrkkkkkk..",
      "kkkkkkkkkkkkkkkkkkkkkrwrkkkkkkkk",
      "kkkkkkkkkhhhhhhhhhhhhgkkkkkkkkkk",
      ".kkkkkkkkssttttttttsshhkkkkkkkk.",
      ".........hsffffffffsthh.........",
      ".........htffffffffsthh.........",
      ".........hkkkffkkkfsthh.........",
      ".........sfkfftfkffstsh.........",
      ".........sffftffffffssh.........",
      "..........ffsttffffsth..........",
      "..........tfffffffstth..........",
      "...........tssssfffstt..........",
      "..........rrtffffsttrr..........",
      ".........rggrsttsswrggr.........",
      "......gggnrrrwwwwwrrrnggg.......",
      "....ggyyggnnnndwwdnnnggyygg.....",
      "...gygggggnnnnwwwdnnnnggggyg....",
      "...yyyyyynngnnwwwdnnngnyyyyy....",
      "...bnnnnnnnnnnwwwdnnrrnnnnbb....",
      "..bbnnnbnngnnnwwddnrwwrnnnbbb...",
      "..bnnnnbnnnnnnwwtdnnrrnnnnbbb...",
      "..bnnnnbnbbbbwtttdnnnnnnnnbbb...",
      "..bnnnbbbrrrwwfftdnnngnnnnbbb...",
      "..bbbaaaarggwwtttdnnnnnnnnbbb...",
      "...baaaaaarrrdwwwdnnngnnnnbbb...",
      "....bbbbbbbbbnwwwdnnnnnnnnbb....",
      ".....bbbbbbnnnwwwdnnnnnnnbb.....",
    ], {
      k: "#070811", h: "#353342", f: "#ffdaaa", t: "#df9767", s: "#955339",
      r: "#c33032", w: "#fff7df", d: "#c3bba8", g: "#ffdb59", y: "#b97a24",
      b: "#16264e", n: "#304e8e", a: "#486aba",
    }, { class: "bust", role: "img", "aria-hidden": "false",
      "aria-label": "Napoleon in a black bicorne hat, his right hand tucked inside his waistcoat." });
    const event = (years, text) => h("li", {}, h("b", {}, years), text);
    const el = h("section", { class: "slide wl wl-before-elba" },
      h("header", { class: "wl-head" },
        h("p", { class: "wl-kicker" }, "Napoleon Bonaparte · 1769 to 1814"),
        h("h2", {}, "From Corsica to the throne to Elba")),
      bust,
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
    return { id: "before-elba", group: "road", el };
  },
});
