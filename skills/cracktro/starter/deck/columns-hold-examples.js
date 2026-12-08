// Hang examples below: this band's live main line; the worked example drops into a column and the line closes up
window.CracktroDeck.slide({
  id: "columns-hold-examples",
  css: `

    /* Hang examples below (#columns-hold-examples): the band's live main line; the example drops into a column, then the line closes up */
    .ct-chx-board { position: relative; width: 1640px; height: 440px; }
    .ct-chx-row { position: absolute; left: 0; font: 500 20px/1.2 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: #8b949e; }
    .ct-chx-row.r1 { top: 0; } .ct-chx-row.r2 { top: 330px; width: 380px; }
    .ct-chx-track { position: absolute; left: 190px; top: 113px; width: 1260px; height: 4px; background: #3d444d; transition: width .6s cubic-bezier(.2,.9,.2,1), background .45s; }
    .ct-chx-slot { position: absolute; left: 840px; top: 40px; width: 380px; height: 150px; border: 2px dashed #3d444d; border-radius: 16px; opacity: 0; transition: opacity .45s; }
    .ct-chx-tile { position: absolute; top: 40px; width: 380px; height: 150px; display: grid; grid-template-rows: auto 1fr; gap: 8px; padding: 16px 22px; border: 2px solid #30363d; border-radius: 16px; background: #151b23;
      transition: transform .6s cubic-bezier(.2,.9,.2,1), border-color .45s; }
    .ct-chx-tile.prev { left: 0; } .ct-chx-tile.pat { left: 420px; border-color: var(--ac); background: #0c2d6b; } .ct-chx-tile.ex { left: 840px; } .ct-chx-tile.next { left: 1260px; }
    .ct-chx-tile .ct-lbl { font: 500 18px/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: #8b949e; }
    .ct-chx-tile.pat .ct-lbl { color: var(--ac); }
    .ct-chx-h { font: 600 25px/1.2 var(--sans); color: #e6edf3; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    .ct-chx-chip { position: absolute; right: 12px; top: -19px; padding: 3px 10px; border: 2px solid var(--ac); border-radius: 10px; background: #0d1117; font: 500 19px/1.2 var(--mono); color: var(--ac); white-space: nowrap; }
    .ct-chx-n { position: absolute; right: 18px; bottom: -19px; padding: 4px 12px; border-radius: 10px; background: var(--ac); font: 700 21px/1.2 var(--mono); color: #0d1117; }
    .ct-chx-drop { position: absolute; left: 610px; top: 190px; width: 4px; height: 90px; margin-left: -2px; background: var(--ac); }
    .ct-chx-drop kbd { position: absolute; left: 22px; top: 50%; transform: translateY(-50%); }
    .ct-chx-peak { position: absolute; left: 1260px; top: 40px; width: 380px; height: 150px; display: grid; align-content: center; gap: 8px; padding: 0 8px; }
    .ct-chx-peak b { font: 700 34px/1.15 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: var(--ac); }
    .ct-chx-peak span { font-size: 24px; line-height: 1.35; color: #c9d1d9; }
    .ct-chx-out { position: absolute; left: 840px; top: 260px; width: 800px; display: grid; grid-template-columns: auto 1fr; gap: 10px 24px; align-items: baseline; padding: 22px 30px;
      border: 1px solid color-mix(in srgb, var(--ac) 55%, #30363d); border-radius: 18px; background: #151b23e0; font-size: 27px; color: #c9d1d9; }
    .ct-chx-out b { font: 500 20px/1.2 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--ac); }
    .ct-chx :is(.ct-chx-chip, .ct-chx-n, .ct-chx-drop, .ct-chx-peak).cr-reveal-item.cr-reveal-future { opacity: 0; transform: none; }
    .ct-chx:is([data-step="2"], [data-step="3"], [data-step="4"]) .ct-chx-slot { opacity: 1; }
    .ct-chx:is([data-step="2"], [data-step="3"], [data-step="4"]) .ct-chx-tile.ex { transform: translate(-420px, 240px); border-color: var(--ac); }
    .ct-chx:is([data-step="3"], [data-step="4"]) .ct-chx-tile.next { transform: translateX(-420px); }
    .ct-chx:is([data-step="3"], [data-step="4"]) .ct-chx-track { width: 840px; background: var(--ac); }
    @media (prefers-reduced-motion: reduce) { .ct-chx :is(.ct-chx-track, .ct-chx-tile, .ct-chx-slot) { transition: none; } }
  `,
  build: ({ h, kbd, head, em, at, steps }) => {
    const ID = "columns-hold-examples";
    const tile = (cls, label, fallback, ...extra) => {
      const t = h("span", { class: "ct-chx-h" }, fallback);
      return [h("div", { class: `ct-chx-tile ${cls}` }, h("span", { class: "ct-lbl" }, label), t, ...extra), t];
    };
    const count = h("span", {}, "1");
    const dock = h("b", {}, "↓ 1");
    const [prevEl, prevT] = tile("prev", "Main line", "The slide before");
    const [patEl, patT] = tile("pat", "Pattern", "This slide", at(1, h("code", { class: "ct-chx-chip" }, 'key: "examples"')), at(3, h("span", { class: "ct-chx-n", title: "examples below" }, "↓ ", count)));
    const [exEl, exT] = tile("ex", "Example", "Its example", at(2, h("code", { class: "ct-chx-chip" }, 'under: "examples"')));
    const [nextEl, nextT] = tile("next", "Main line", "The slide after");
    let built = false;
    // live: this band's main line around this slide, and the example that really hangs below it
    const build = () => {
      const deck = window.CracktroDeck.deck?.();
      if (!deck) return;
      built = true;
      const list = deck.list(),
        main = list.filter(s => !s.parent),
        k = main.findIndex(s => s.id === ID),
        kids = list.filter(s => s.parent === ID);
      if (k < 0 || !kids.length) return;
      patT.textContent = main[k].heading;
      prevT.textContent = main[k - 1]?.heading ?? "—";
      nextT.textContent = main[k + 1]?.heading ?? "—";
      exT.textContent = kids[0].heading;
      count.textContent = String(kids.length);
      dock.textContent = `↓ ${kids.length}`;
    };
    const el = h(
      "section",
      { class: "slide ct nav ct-chx" },
      head("Navigate · columns", ["Hang examples ", em("below"), ": the main line stays short"], "A worked case on the main line is a stop for everyone. Press → to hang this band's own example below."),
      h(
        "div",
        { class: "ct-chx-board", role: "img", "aria-label": "This band's main line: the slide before, this pattern slide, its worked example and the slide after. The pattern gets a key, the example the same under value, the example drops into a column below the pattern, and the main line closes up so the right arrow skips the column." },
        h("span", { class: "ct-chx-row r1" }, "Main line · → walks it"),
        h("span", { class: "ct-chx-row r2" }, "Column · ↓ opens it"),
        h("i", { class: "ct-chx-track" }),
        h("i", { class: "ct-chx-slot" }),
        at(2, h("i", { class: "ct-chx-drop" }, kbd("↓"))),
        prevEl,
        patEl,
        exEl,
        nextEl,
        at(3, h("div", { class: "ct-chx-peak" }, h("b", {}, "→ now skips the column"), h("span", {}, "The dock's ", dock, " button says how many examples wait below."))),
        at(4, h("div", { class: "ct-chx-out" }, h("b", {}, "Hang below"), h("span", {}, "worked cases, variants, deep dives"), h("b", {}, "Keep on the line"), h("span", {}, "anything the next slide builds on")))
      )
    );
    const st = steps(el, 4);
    return {
      id: "columns-hold-examples",
      group: "move",
      key: "examples",
      notes:
        "What: This band's live main line with this slide's real worked example sitting in it; the steps give the pattern a key, the example the same under value, drop it into a column below and close the line up.\nWhy: A worked case only some people need should not be a stop for everyone: → and kiosk mode step past a column, ↓ opens it, and the dock's ↓ button counts the examples below.\nWhen: Hang worked cases, variants and deep dives below their pattern; keep on the line anything the next slide builds on. Pattern and examples share a group; an under value with no matching key stops the deck with an error.",
      el,
      enter(dir) {
        if (!built) build();
        st.enter(dir);
      },
      tick() {
        if (!built) build();
      },
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
