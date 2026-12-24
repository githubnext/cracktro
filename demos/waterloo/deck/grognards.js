window.CracktroDeck.slide({
  id: "grognards",
  scope: true,
  css: `
    .wl-grognards .muster { position: absolute; left: 98px; top: 256px; width: 930px; }
    .wl-grognards h3 { color: var(--french); font-size: 46px; }
    .wl-grognards .muster p { margin: 12px 0 50px; font-size: 36px; }
    .wl-grognards .muster strong { color: var(--gold); font: 800 78px/1.2 var(--mono); }
    .wl-grognards .bust { position: absolute; width: 768px; height: 600px; right: 64px; top: 40px; }
    .wl-grognards .bust .wl-description { width: 88%; }
    .wl-grognards aside.wl-panel { position: absolute; right: 64px; top: 640px; width: 768px;
      background: var(--parchment); color: var(--brown); padding: 30px 38px; font-size: 34px; }
    .wl-grognards aside h3 { color: inherit; margin-bottom: 12px; }
  `,
  build({ h, bust, C, rgb, shade, hash, parts }) {
    const portrait = bust("grenadier", "An Old Guard grenadier in a tall black bearskin with a red plume.",
      paint, { position: [62, 37, 144], target: [0, 32, 0], pixel: 1 / 3, capacity: 2100 });
    function paint(b) {
      const hair = rgb("#493029"), fur = rgb("#292837"), scarlet = rgb("#ee3034");
      const leather = rgb("#fff6da");
      b.portrait({ coat: C.guard, hair, face: C.skin, cheek: rgb("#cd815a"), fringe: scarlet, braid: C.red });
      for (const s of [-1, 1]) {
        b.box(s * 3, 24, 10, 6, 2, 2, hair).box(s * 6, 23, 9.7, 2, 2, 1.8, hair);
        for (let i = 0; i < 22; i++)
          b.box(s * (11 - i), 15 - i, 9.5 + s * .6, 4.5, 1, 1, leather);
        for (let i = 0; i < 11; i++)
          b.box(s * (10 - i), 31 - Math.sqrt(i / 10) * 13, 9 + i * .17, 1.35, 1.8, 1, C.brass);
      }
      // Rings of uneven tufts give the bearskin a rounded silhouette in three dimensions.
      b.box(0, 42, 0, 17, 21, 17, C.black);
      for (let y = 0; y < 24; y++) {
        const radius = 12 + Math.min(1, y / 5) - Math.max(0, y - 19) ** 2 * .27;
        for (let i = 0; i < 72; i++) {
          const a = i * Math.PI / 36, r = radius + hash(i, y) * .8;
          b.box(Math.sin(a) * r, 32 + y, Math.cos(a) * r, 1.6, 2, 1.6, shade(fur, .52 + hash(y, i) * .8));
        }
      }
      b.box(0, 55, 0, 14, 1, 14, fur).box(0, 37, 14, 12, 8, 1, C.brass)
        .box(0, 37, 14.6, 11, 7, .5, C.bay).box(0, 37, 15, 2, 5, 1, C.gold)
        .box(1, 40, 15, 2, 1, 1, C.gold);
      for (const s of [-1, 1]) {
        for (let i = 1; i <= 4; i++)
          b.box(s * i, 36 + i * .55, 15, 1, 3, 1, C.gold);
        b.box(s * 1.5, 35, 15, 2, 1, 1, C.gold);
      }
      b.box(13, 39, 3, 3, 6, 6, C.red).box(14, 39, 3, 2, 4, 4, C.white)
        .box(15, 39, 3, 1, 2, 2, C.blue);
      for (let i = 0; i < 19; i++) {
        const width = 2 + 4 * Math.sin(i * Math.PI / 19);
        b.box(14 + i * .25, 42 + i, 3, width, 1.3, width, shade(scarlet, .8 + hash(i) * .4));
      }
    }
    const el = h("section", { class: "slide wl wl-grognards" },
      h("header", { class: "wl-head" },
        h("p", { class: "wl-kicker" }, "France · June 1815"),
        h("h2", {}, "Who wears your blue coat?")),
      h("div", { class: "muster" },
        h("h3", {}, "Did they all volunteer?"),
        h("p", {}, "Some did. Others were conscripts. They drew lots to see who had to serve. A farm family could lose the son it depended on."),
        h("strong", {}, "52,446"),
        h("h3", {}, "recalled soldiers"),
        h("p", {}, "By early June, that many soldiers had rejoined their units on your orders. That’s a count for all of France, not just Waterloo.")),
      portrait.host,
      h("aside", { class: "wl-panel" },
        h("h3", {}, "Les grognards"),
        h("p", {}, "Your Old Guard veterans earned a nickname: the grumblers. What did they grumble about? Hard marches and pay that came late.")));
    return { id: "grognards", group: "road", el, graph: {
      scene3D: portrait.scene3D, soundtrack: parts.grognards,
    } };
  },
});
