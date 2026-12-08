// Column example: a live crop of the grid around this slide, then each way back to the main line and kiosk's route past it
window.CracktroDeck.slide({
  id: "column-example",
  css: `

    /* Column example: live crop of the grid around this slide, exits drawn one by one, then kiosk's route along the main line */
    .ct-cx-body { display: grid; gap: 22px; align-content: start; min-height: 0; }
    .ct-cx-map { position: relative; width: 1640px; height: 396px; }
    .ct-cx-svg { position: absolute; left: 0; top: 0; width: 1640px; height: 360px; overflow: visible; }
    .ct-cx-svg path { fill: none; stroke: var(--ac); stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; transition: stroke .45s; }
    .ct-cx-kiosk path { stroke: #e3b341; }
    .ct-cx-kiosk .ln { stroke-dasharray: 2 16; }
    .ct-cx :is(g, .ct-cx-k, i).cr-reveal-item.cr-reveal-future { opacity: 0; transform: none; }
    .ct-cx-row { position: absolute; left: 0; width: 200px; display: grid; gap: 4px; transform: translateY(-50%); font: 500 20px/1.2 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: #8b949e; }
    .ct-cx-row.r1 { top: 74px; } .ct-cx-row.r2 { top: 294px; }
    .ct-cx-row i { font: italic 400 20px/1.25 var(--sans); letter-spacing: 0; text-transform: none; color: #e3b341; }
    .ct-cx-tile { position: absolute; width: 368px; height: 116px; display: grid; grid-template-rows: auto 1fr; gap: 6px; padding: 14px 20px; border: 2px solid #30363d; border-radius: 16px; background: #151b23; transition: border-color .45s, opacity .45s; }
    .ct-cx-tile.prev { left: 236px; top: 16px; } .ct-cx-tile.pat { left: 746px; top: 16px; } .ct-cx-tile.next { left: 1256px; top: 16px; } .ct-cx-tile.here { left: 746px; top: 236px; }
    .ct-cx-tile .ct-lbl { font: 500 18px/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: #8b949e; }
    .ct-cx-h { font: 600 26px/1.2 var(--sans); color: #e6edf3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .ct-cx-tile.here { border-color: var(--ac); background: #0c2d6b; }
    .ct-cx-tile.here .ct-lbl { color: var(--ac); }
    .ct-cx-skip { position: absolute; left: 0; right: 0; top: calc(100% + 8px); text-align: center; font: italic 400 22px/1.2 var(--sans); color: #e3b341; }
    .ct-cx[data-step="1"] .ct-cx-tile.pat, .ct-cx[data-step="2"] .ct-cx-tile:is(.prev, .next) { border-color: var(--ac); }
    .ct-cx-k { position: absolute; display: flex; gap: 8px; }
    .ct-cx-k.up { left: 954px; top: 164px; } .ct-cx-k.left { left: 330px; top: 180px; } .ct-cx-k.right { left: 1474px; top: 180px; }
    .ct-cx:is([data-step="3"], [data-step="4"]) .ct-cx-exit path { stroke: #3d444d; }
    .ct-cx:is([data-step="3"], [data-step="4"]) .ct-cx-k { opacity: .4; }
    .ct-cx:is([data-step="3"], [data-step="4"]) .ct-cx-tile:not(.here) { border-color: #e3b341; }
    .ct-cx:is([data-step="3"], [data-step="4"]) .ct-cx-tile.here { border-style: dashed; background: #151b23; }
    .ct-cx-out { margin: 0; font-size: 32px; color: #c9d1d9; }
  `,
  build: ({ h, kbd, head, em, at, steps }) => {
    const ID = "column-example";
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "ct-cx-svg");
    svg.setAttribute("viewBox", "0 0 1640 360");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `
        <g class="ct-cx-kiosk" data-step="3"><path class="ln" d="M210 74H1632"/><path d="M727 60L741 74L727 88M1237 60L1251 74L1237 88M1618 60L1632 74L1618 88"/></g>
        <g class="ct-cx-exit" data-step="1"><path d="M930 230V142M914 160L930 142L946 160"/></g>
        <g class="ct-cx-exit" data-step="2"><path d="M1114 294C1330 294 1440 262 1440 142M1424 160L1440 142L1456 160"/><path d="M746 294C530 294 420 262 420 142M404 160L420 142L436 160"/></g>`;
    const title = h("b", {}, "This slide");
    const tile = (cls, label, fallback) => {
      const t = h("span", { class: "ct-cx-h" }, fallback);
      return [h("div", { class: `ct-cx-tile ${cls}` }, h("span", { class: "ct-lbl" }, label), t), t];
    };
    const [prevEl, prevT] = tile("prev", "Main line", "The slide before");
    const [patEl, patT] = tile("pat", "Pattern", "The pattern");
    const [nextEl, nextT] = tile("next", "Main line", "The slide after");
    let built = false;
    // live: this slide's pattern and the main-line slides on either side of it, as ← and → reach them
    const build = () => {
      const deck = window.CracktroDeck.deck?.();
      if (!deck) return;
      built = true;
      const list = deck.list(),
        me = list.find(s => s.id === ID),
        p = list.findIndex(s => s.id === me?.parent);
      if (p < 0) return;
      const main = list.filter(s => !s.parent);
      const k = main.indexOf(list[p]);
      title.textContent = me.heading;
      patT.textContent = list[p].heading;
      prevT.textContent = main[k - 1]?.heading ?? "—";
      nextT.textContent = main[k + 1]?.heading ?? "—";
    };
    const el = h(
      "section",
      { class: "slide ct nav ct-cx" },
      head("Navigate · one level down", ["Examples are a ", em("detour"), ": every arrow rejoins the main line"], "This slide hangs below its pattern. Press → to see each way out."),
      h(
        "div",
        { class: "ct-cx-body" },
        h(
          "div",
          { class: "ct-cx-map", role: "img", "aria-label": "This example one level below its pattern: up or U climbs to the pattern, left and right rejoin the main line on either side of it, and kiosk mode runs along the main line without ever coming down here." },
          svg,
          h("span", { class: "ct-cx-row r1" }, "Main line", at(3, h("i", {}, "kiosk rides only this"))),
          h("span", { class: "ct-cx-row r2" }, "One level down"),
          prevEl,
          patEl,
          nextEl,
          h("div", { class: "ct-cx-tile here" }, h("span", { class: "ct-lbl" }, "Example · you are here"), h("span", { class: "ct-cx-h" }, title), at(3, h("i", { class: "ct-cx-skip" }, "never shown in kiosk mode"))),
          at(1, h("span", { class: "ct-cx-k up" }, kbd("↑"), kbd("U"))),
          at(2, h("span", { class: "ct-cx-k left" }, kbd("←"))),
          at(2, h("span", { class: "ct-cx-k right" }, kbd("→")))
        ),
        at(4, h("p", { class: "ct-cx-out" }, em("Put worked cases down here."), " The main line has to make sense without them."))
      )
    );
    const st = steps(el, 4);
    return {
      id: "column-example",
      group: "move",
      under: "examples",
      notes:
        "What: A live crop of the deck grid around this slide: its pattern above, the main-line slides on either side, and this example one level down. The steps draw each way out, then kiosk mode's route.\nWhy: Examples are optional depth: ↑ or U climbs to the pattern, ← and → rejoin the main line beside it, and kiosk mode never lands here, so the main line must stand on its own.\nWhen: Put measured or worked cases in a column under their pattern; keep the pattern slide general.",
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
