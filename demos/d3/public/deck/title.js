window.CracktroDeck.slide({
  id: "title",
  scope: true,
  css: `
    .title-after { font: 650 25px/1 var(--mono); letter-spacing: .12em; fill: var(--muted); }
    .title-route { fill: none; stroke-width: 4; stroke-dasharray: 3 11; stroke-linecap: round; }
    .title-tag { font: 750 26px/1 var(--mono); letter-spacing: .085em; }
    .title-choice { font: 740 52px/1 var(--sans); letter-spacing: -.035em; fill: var(--ink); }
    .title-serial { font: 850 144px/1 var(--sans); letter-spacing: -.05em; fill: var(--ink); }
    .title-stamp { transform-box: fill-box; transform-origin: center; }
    .cr-still .title-stamp { animation: none; }
    @media (prefers-reduced-motion: reduce) { .title-stamp { animation: none; } }
  `,
  build: ({ h, s, svgLabel, uid, url, stepper, workbench }) => {
    const text = svgLabel({ "text-anchor": "middle" });
    const choice = ({ x, cut, tone, tint, tag, label }) => s("g", {},
      s("path", { d: cut, fill: `var(--${tint})`, stroke: `var(--${tone})`, "stroke-width": 2.5 }),
      text(x, 227, tag, { class: "title-tag", fill: `var(--${tone})` }),
      text(x, 289, label, { class: "title-choice" }));
    const arrow = (name, tone) => s("marker", {
      id: uid(name), viewBox: "0 0 16 16", refX: 13, refY: 8,
      markerWidth: 4, markerHeight: 4, orient: "auto",
    }, s("path", { d: "M2 2L13 8 2 14", fill: "none", stroke: `var(--${tone})`, "stroke-width": 2.5 }));
    const visual = s("svg", {
      viewBox: "0 0 1712 480", role: "img",
      "aria-label": "A checked HTML list element stamped n2 sits between two bets after a reorder: same row position or same data record.",
    },
    s("defs", {}, arrow("slot-arrow", "rust"), arrow("item-arrow", "pine")),
    text(856, 31, "AFTER THE LIST REORDERS", { class: "title-after" }),
    s("path", {
      class: "title-route", d: "M799 323 C689 434 503 380 454 315",
      stroke: "var(--rust)", "marker-end": url("slot-arrow"),
    }),
    s("path", {
      class: "title-route", d: "M1022 326 C1138 389 1233 374 1276 328",
      stroke: "var(--pine)", "marker-end": url("item-arrow"),
    }),
    choice({
      x: 257, cut: "M20 178H449L498 249 449 320H20Z", tone: "rust", tint: "peach",
      tag: "ROW IN THE LIST", label: "Same position",
    }),
    choice({
      x: 1470, cut: "M1214 249L1263 178H1692V320H1263Z", tone: "pine", tint: "mint",
      tag: "DATA RECORD", label: "Same item",
    }),
    s("g", { class: "d3-slide-in title-stamp" },
      s("g", { transform: "rotate(-6 856 240)" },
        s("path", { d: "M659 81H1017L1061 125V414H659Z", fill: "var(--ink)", opacity: .16, transform: "translate(10 12)" }),
        s("path", { d: "M659 81H1017L1061 125V414H659Z", fill: "var(--surface)", stroke: "var(--ink)", "stroke-width": 4 }),
        s("path", { d: "M1017 81V125H1061 M683 161H1037 M683 370H1037", fill: "none", stroke: "var(--rule)", "stroke-width": 2 }),
        text(683, 134, "HTML ELEMENT", { class: "title-tag", fill: "var(--muted)", "text-anchor": "start" }),
        text(825, 325, "n2", { class: "title-serial" }),
        text(684, 399, "<li>", { class: "title-tag", fill: "var(--muted)", "text-anchor": "start" })),
      s("g", { transform: "translate(1031 322) rotate(8)" },
        s("circle", { r: 72, fill: "var(--pine)", stroke: "var(--paper)", "stroke-width": 5 }),
        s("circle", { r: 58, fill: "none", stroke: "var(--mint)", "stroke-width": 2.5 }),
        s("path", { d: "M-30 0L-8 22 31 -25", fill: "none", stroke: "var(--surface)", "stroke-width": 12, "stroke-linecap": "round", "stroke-linejoin": "round" }))));
    const el = workbench({
      id: "title",
      kicker: "THE CHECKMARK",
      title: "Where does the checkmark go?",
      lead: "D3: Data-Driven Documents",
      visual,
      foot: h("span", {}, "Michael Bostock, Vadim Ogievetsky & Jeffrey Heer · 2011"),
    });
    return {
      group: "title",
      notes: "What: A checked HTML element stamped n2 sits between two predictions for a reorder.\nWhy: A record, a DOM element and its position are different things; the join decides which element receives which record.\nWhen: Ask for a prediction before showing either join.",
      el,
      ...stepper(0, { el }),
    };
  },
});
