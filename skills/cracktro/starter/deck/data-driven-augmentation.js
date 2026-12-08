// Change the row, not the card: a few checked rows draw every card; edit a row and only its card redraws, and a
// measured row is held until it carries its source, window, snapshot and refresh guide
window.CracktroDeck.slide({
  id: "data-driven-augmentation",
  css: `
    /* Change the row, not the card (#data-driven-augmentation): rows → check → cards; .ct-dd-x shows at its data-s steps */
    .ct-dd-body { display: grid; gap: 26px; align-content: start; min-height: 0; }
    .ct-dd-src { border: 1px solid #30363d; border-radius: 18px; background: #0d1117e8; overflow: hidden; }
    .ct-dd-tab { display: flex; justify-content: space-between; align-items: baseline; padding: 10px 24px; border-bottom: 1px solid #30363d; font: 500 19px/1.2 var(--mono); }
    .ct-dd-tab b { color: #f0f6fc; font-weight: 600; }
    .ct-dd-tab span { color: var(--ac); letter-spacing: .1em; text-transform: uppercase; font-size: 17px; }
    .ct-dd-code { padding: 10px 0 12px; font: 400 21px/1.5 var(--mono); color: #8b949e; }
    .ct-dd-ln { display: grid; grid-template-columns: 52px minmax(0, 1fr) auto; align-items: center; padding-right: 24px; border-left: 4px solid transparent; white-space: pre; transition: color .4s, background .4s, border-color .4s, opacity .4s; }
    .ct-dd-ln.row { color: #c9d1d9; }
    .ct-dd-ln b { color: var(--ac); font-weight: 500; }
    .ct-dd-ln.hl { color: #f0f6fc; background: color-mix(in srgb, var(--ac) 14%, transparent); border-left-color: var(--ac); }
    .ct .ct-dd-ln.cr-reveal-item.cr-reveal-future { opacity: 0; transform: none; }
    .ct-dd-ln s { color: #6e7681; }
    .ct-dd-ln ins { text-decoration: none; color: var(--ac); font-weight: 600; }
    .ct-dd-n { justify-self: center; color: #6e7681; font: 500 17px/1 var(--mono); }
    .ct-dd-n:not(:empty) { padding: 4px 9px; border: 1px solid #3d444d; border-radius: 8px; }
    .ct-dd-st { padding-left: 24px; font-size: 19px; color: #9198a1; }
    .ct-dd-st b { font-weight: 600; }
    .ct-dd-x:not(.cur) { display: none; }
    .ct-dd-cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; height: 214px; }
    .ct-dd-slot { position: relative; display: grid; align-content: start; padding: 20px 26px; border: 2px dashed #3d444d; border-radius: 18px; transition: opacity .4s, border-color .4s, background .4s, box-shadow .4s; }
    .ct-dd-slot > .ct-dd-n { position: absolute; top: 16px; right: 16px; }
    .ct-dd-slot.drawn { border-style: solid; border-color: color-mix(in srgb, var(--ac) 45%, #30363d); background: #151b23e0; }
    .ct-dd-slot.dim { opacity: .4; }
    .ct-dd-slot.hl { border-color: var(--ac); box-shadow: 0 0 0 2px var(--ac); }
    .ct-dd-slot.gone { visibility: hidden; }
    .ct-dd-face { display: grid; gap: 8px; align-content: start; transition: opacity .4s; }
    .ct-dd-slot:not(.drawn) > .ct-dd-face { opacity: 0; }
    .ct-dd-face h3 { margin: 4px 0 0; font: 700 34px/1.15 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; }
    .ct-dd-face p { margin: 0; font-size: 26px; line-height: 1.3; color: #c9d1d9; }
    .ct-dd-face .ct-keys { justify-self: start; }
    .ct-dd-face strong { font: 700 52px/1 var(--display); color: var(--ac); }
    .ct-dd-prov { font: 400 17px/1.4 var(--mono); color: #9198a1; }
    .ct-dd-stamp { position: absolute; right: 16px; bottom: 16px; padding: 3px 12px; border-radius: 999px; background: color-mix(in srgb, var(--ac) 22%, transparent); color: var(--ac); font: 600 16px/1.4 var(--mono); font-style: normal; letter-spacing: .08em; text-transform: uppercase; }
    .ct-dd-hold { display: grid; gap: 8px; font-size: 24px; line-height: 1.3; color: #c9d1d9; }
    .ct-dd-hold b { color: var(--ac); font: 600 26px/1.2 var(--mono); }
    .ct-dd-need { display: grid; grid-template-columns: auto auto; justify-content: start; gap: 6px 18px; font: 500 20px/1.4 var(--mono); color: #f0f6fc; }
    .ct-dd-need span::before { content: "+ "; color: var(--ac); }
  `,
  build: ({ h, keys, row, head, em, at, steps }) => {
    const rows = [
      { key: "G", title: "Slide map", does: "find any slide" },
      { key: "K", title: "Kiosk", does: "run a loop", now: "auto-advance; Esc stops" },
      { key: "Ctrl+3", title: "Break timer", does: "count down a break" },
    ];
    const stat = { title: "Median run", value: "5.5 min", source: "gh run list", window: "30 days", snapshot: "Dec 1", refresh: "refresh/runs.md" };
    // parts shown only at the steps in data-s (.cur), and parts lit (.hl) at the steps in data-h
    const xs = [];
    const lit = [];
    const x = (s, ...kids) => (xs.push(h("span", { class: "ct-dd-x", "data-s": s }, ...kids)), xs[xs.length - 1]);
    const ln = (n, hl, attrs, code, ...status) => (lit.push(h("div", { class: "ct-dd-ln", "data-h": hl, ...attrs }, h("span", { class: "ct-dd-n" }, n), h("span", {}, ...[].concat(code)), h("span", { class: "ct-dd-st" }, ...status))), lit[lit.length - 1]);
    const q = t => `"${t}"`;
    const does = row => (row.now ? [x("0 1", q(row.does)), x("2", h("s", {}, q(row.does)), " ", h("ins", {}, q(row.now))), x("3 4", q(row.now))] : q(row.does));
    const lines = [
      ln("", "", {}, "const rows = ["),
      ...rows.map((row, i) =>
        ln(String(i + 1), row.now ? "2" : "", { class: "ct-dd-ln row" }, [`  { key: ${q(row.key)}, title: ${q(row.title)}, does: `, does(row), " },"], x("1 3 4", "✓ → card ", h("b", {}, String(i + 1))), row.now ? x("2", h("b", {}, "✓ redrawn")) : x("2", "✓ untouched"))
      ),
      at(3, ln("4", "3 4", { class: "ct-dd-ln row" }, [`  { title: ${q(stat.title)}, value: ${q(stat.value)}, measured: true`, x("3", " },"), x("4", ",")], x("3", h("b", {}, "✗ held: no source")), x("4", "✓ → card ", h("b", {}, "4")))),
      at(4, ln("", "4", { class: "ct-dd-ln row" }, `    source: ${q(stat.source)}, window: ${q(stat.window)}, snapshot: ${q(stat.snapshot)}, refresh: ${q(stat.refresh)} },`)),
      ln("", "", {}, "];"),
      ln("", "1", {}, ["rows.map(row => ", h("b", {}, "card"), "(", h("b", {}, "check"), "(row)));"]),
    ];
    const slots = [
      ...rows.map((row, i) =>
        h(
          "div",
          { class: "ct-dd-slot", "data-h": row.now ? "2" : "" },
          h("span", { class: "ct-dd-n" }, String(i + 1)),
          h("div", { class: "ct-dd-face" }, keys(row.key), h("h3", {}, row.title), h("p", {}, row.now ? [x("0 1", row.does), x("2 3 4", row.now)] : row.does)),
          row.now ? x("2", h("em", { class: "ct-dd-stamp" }, "redrawn")) : null
        )
      ),
      h(
        "div",
        { class: "ct-dd-slot held", "data-h": "3 4" },
        h("span", { class: "ct-dd-n" }, "4"),
        x("3", h("div", { class: "ct-dd-hold" }, h("b", {}, "✗ held by check"), h("span", {}, "a measured figure needs:"), h("span", { class: "ct-dd-need" }, ["source", "window", "snapshot", "refresh guide"].map(t => h("span", {}, t))))),
        x("4", h("div", { class: "ct-dd-face" }, h("h3", {}, stat.title), h("strong", {}, stat.value), h("span", { class: "ct-dd-prov" }, `${stat.source} · ${stat.window} · ${stat.snapshot}`, h("br", {}), stat.refresh)))
      ),
    ];
    const cards = h("div", { class: "ct-dd-cards", role: "img" }, slots);
    const el = h(
      "section",
      { class: "slide ct build ct-dd" },
      head("Build · data", ["Change the row, ", em("not the card")], "Repeated content lives in a few checked rows; one template draws every card."),
      h(
        "div",
        { class: "ct-dd-body" },
        h("div", { class: "ct-dd-src" }, h("div", { class: "ct-dd-tab" }, h("b", {}, "deck.js"), h("span", {}, "Illustrative example")), h("div", { class: "ct-dd-code" }, lines)),
        cards
      )
    );
    const aria = [
      "Three empty card slots wait for three data rows: Slide map on G, Kiosk on K, Break timer on Ctrl+3.",
      "Each row passes the check and one card template draws it: three matching cards.",
      "The Kiosk row's text changes from run a loop to auto-advance; Esc stops. Only card 2 redraws; cards 1 and 3 are untouched.",
      "A fourth row, an illustrative measured median run of 5.5 minutes, has no source, so the check holds it and card 4 stays empty, listing source, window, snapshot and refresh guide.",
      "The measured row gains a source, a 30-day window, a snapshot date and a refresh guide; the check passes and card 4 draws with its provenance. All values are illustrative.",
    ];
    const st = steps(el, 4);
    const paint = () => {
      const step = el.dataset.step;
      const has = (node, key) => (node.getAttribute(key) || "").split(" ").includes(step);
      xs.forEach(node => node.classList.toggle("cur", has(node, "data-s")));
      lit.forEach(node => node.classList.toggle("hl", has(node, "data-h")));
      slots.forEach((slot, i) => {
        slot.classList.toggle("hl", has(slot, "data-h"));
        slot.classList.toggle("drawn", i < 3 ? step !== "0" : step === "4");
        slot.classList.toggle("dim", step === "2" && !has(slot, "data-h"));
        if (i === 3) slot.classList.toggle("gone", Number(step) < 3);
      });
      cards.setAttribute("aria-label", `Illustrative. ${aria[Number(step)]}`);
    };
    paint();
    return {
      id: "data-driven-augmentation",
      group: "build",
      notes:
        "What: An illustrative rows array draws every card through one check and one card template. The Kiosk row is edited and only its card redraws; a measured median-run row is held by the check until it carries a source, window, snapshot and refresh guide. The keys are real; the measured row and its provenance are synthetic.\nWhy: Repeated content kept as a small, checked data set stays consistent: you fix a row, never a card, and the check stops a figure that cannot say where it came from. Cracktro's own key list in the slide map (G) is drawn from rows like these.\nWhen: Use it for any catalogue, card grid or chart; measured figures also need a source, time window, snapshot and a refresh guide beside the deck.",
      el,
      enter(dir) {
        st.enter(CracktroDeck.reducedMotion() ? -1 : dir);
        paint();
      },
      steps: st.steps,
      onNext() {
        const moved = st.onNext();
        paint();
        return moved;
      },
      onPrev() {
        const moved = st.onPrev();
        paint();
        return moved;
      },
    };
  },
});
