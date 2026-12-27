// Change the row, not the card: a few checked rows draw every card; edit a row and only its card redraws, and a
// measured row is held until it carries its source, window, snapshot and refresh guide.
// Illustrative: two fixed runs (4 and 7 minutes) and one simulated run, half a minute per tick.
window.CracktroDeck.slide({
  id: "data-driven-augmentation",
  css: `
    /* Change the row, not the card (#data-driven-augmentation): rows → check → cards; .ct-dd-x shows at its data-lit steps */
    .ct-dd-body { display: grid; gap: 26px; align-content: start; min-height: 0; }
    .ct-dd-src { border: 1px solid #30363d; border-radius: 18px; background: #0d1117e8; overflow: hidden; }
    .ct-dd-tab { display: flex; justify-content: space-between; align-items: baseline; padding: 10px 24px; border-bottom: 1px solid #30363d; font: 500 19px/1.2 var(--mono); }
    .ct-dd-tab b { color: #f0f6fc; font-weight: 600; }
    .ct-dd-tab span { color: var(--ac); letter-spacing: .1em; text-transform: uppercase; font-size: 17px; }
    .ct-dd-lab { display: flex; align-items: center; gap: 14px; color: #f0f6fc; }
    .ct-dd-lab[hidden], .ct-dd:not([data-step="4"]) .ct-dd-lab { display: none; }
    .ct-dd-lab input { width: 240px; accent-color: var(--ac); }
    .ct-dd-lab input:focus-visible { outline: 3px solid var(--ac); outline-offset: 3px; }
    .ct-dd-lab output { color: var(--ac); min-width: 27ch; }
    @media (prefers-reduced-motion: reduce) {
      .ct-dd .ct-dd-ln, .ct-dd .ct-dd-slot, .ct-dd .ct-dd-face { --cr-tween: none; }
    }
    .ct-dd-code { padding: 10px 0 12px; font: 400 21px/1.5 var(--mono); color: #8b949e; }
    .ct-dd-ln { display: grid; grid-template-columns: 52px minmax(0, 1fr) auto; align-items: center; padding-right: 24px; border-left: 4px solid transparent; white-space: pre; --cr-tween: color .4s, background .4s, border-color .4s, opacity .4s; }
    .ct-dd-ln.row { color: #c9d1d9; }
    .ct-dd-ln b { color: var(--ac); font-weight: 500; }
    .ct-dd-ln.cr-reveal-lit { color: #f0f6fc; background: color-mix(in srgb, var(--ac) 14%, transparent); border-left-color: var(--ac); }
    .ct .ct-dd-ln.cr-reveal-item.cr-reveal-future { opacity: 0; transform: none; }
    .ct-dd-ln s { color: #6e7681; }
    .ct-dd-ln ins { text-decoration: none; color: var(--ac); font-weight: 600; }
    .ct-dd-n { justify-self: center; color: #6e7681; font: 500 17px/1 var(--mono); }
    .ct-dd-n:not(:empty) { padding: 4px 9px; border: 1px solid #3d444d; border-radius: 8px; }
    .ct-dd-st { padding-left: 24px; font-size: 19px; color: #9198a1; }
    .ct-dd-st b { font-weight: 600; }
    .ct-dd-x:not(.cr-reveal-lit) { display: none; }
    .ct-dd-cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; height: 214px; }
    .ct-dd-slot { position: relative; display: grid; align-content: start; padding: 20px 26px; border: 2px dashed #3d444d; border-radius: 18px; --cr-tween: opacity .4s, border-color .4s, background .4s, box-shadow .4s; }
    .ct-dd-slot > .ct-dd-n { position: absolute; top: 16px; right: 16px; }
    .ct-dd-slot.drawn { border-style: solid; border-color: color-mix(in srgb, var(--ac) 45%, #30363d); background: #151b23e0; }
    .ct-dd-slot.dim { opacity: .4; }
    .ct-dd-slot.cr-reveal-lit { border-color: var(--ac); box-shadow: 0 0 0 2px var(--ac); }
    .ct-dd-slot.gone { visibility: hidden; }
    .ct-dd-face { display: grid; gap: 8px; align-content: start; --cr-tween: opacity .4s; }
    .ct-dd-slot:not(.drawn) > .ct-dd-face { opacity: 0; }
    .ct-dd[data-cr-reframe] .ct-dd-slot > .ct-dd-face { opacity: 1; }
    .ct-dd-face h3 { margin: 4px 0 0; font: 700 34px/1.15 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; }
    .ct-dd-face p { margin: 0; font-size: 26px; line-height: 1.3; color: #c9d1d9; }
    .ct-dd-face .cr-keys { justify-self: start; }
    .ct-dd-face strong { font: 700 52px/1 var(--display); color: var(--ac); }
    .ct-dd-prov { font: 400 17px/1.4 var(--mono); color: #9198a1; }
    .ct-dd-stamp { position: absolute; right: 16px; bottom: 16px; padding: 3px 12px; border-radius: 999px; background: color-mix(in srgb, var(--ac) 22%, transparent); color: var(--ac); font: 600 16px/1.4 var(--mono); font-style: normal; letter-spacing: .08em; text-transform: uppercase; }
    .ct-dd-hold { display: grid; gap: 8px; font-size: 24px; line-height: 1.3; color: #c9d1d9; }
    .ct-dd-hold b { color: var(--ac); font: 600 26px/1.2 var(--mono); }
    .ct-dd-need { display: grid; grid-template-columns: auto auto; justify-content: start; gap: 6px 18px; font: 500 20px/1.4 var(--mono); color: #f0f6fc; }
    .ct-dd-need span::before { content: "+ "; color: var(--ac); }
  `,
  build: ({ h, keys, row, head, em, at, steps, entryGraph }) => {
    const rows = [
      { key: "G", title: "Slide map", does: "find any slide" },
      { key: "K", title: "Kiosk", does: "run a loop", now: "auto-advance; Esc stops" },
      { key: "Ctrl+3", title: "Break timer", does: "count down a break" },
    ];
    const stat = { title: "Median run", value: "5.5 min", source: "gh run list", window: "30 days", snapshot: "Dec 1", refresh: "refresh/runs.md" };
    const duration = h("input", { type: "range", min: "1", max: "10", step: "0.5", value: "5.5", "aria-label": "Third run duration in minutes" });
    duration.addEventListener("keydown", event => {
      if (["Home", "End", "PageUp", "PageDown", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) event.stopPropagation();
    });
    const result = h("output", { "aria-live": "polite" });
    const lab = h("label", { class: "ct-dd-lab", hidden: true }, "Runs: 4, 7 min · Change run 3", duration, result);
    const rowValue = h("b", {}, `"${stat.value}"`);
    const cardValue = h("strong", {}, stat.value);
    // reveal lights (cr-reveal-lit) each part at the steps in its data-lit: .ct-dd-x parts show only then, lines and slots highlight
    const x = (s, ...kids) => h("span", { class: "ct-dd-x", "data-lit": s }, ...kids);
    const ln = (n, hl, attrs, code, ...status) => h("div", { class: "ct-dd-ln", "data-lit": hl, ...attrs }, h("span", { class: "ct-dd-n" }, n), h("span", {}, ...[].concat(code)), h("span", { class: "ct-dd-st" }, ...status));
    const q = t => `"${t}"`;
    const does = row => (row.now ? [x("0 1", q(row.does)), x("2", h("s", {}, q(row.does)), " ", h("ins", {}, q(row.now))), x("3 4", q(row.now))] : q(row.does));
    const lines = [
      ln("", "", {}, "const rows = ["),
      ...rows.map((row, i) =>
        ln(String(i + 1), row.now ? "2" : "", { class: "ct-dd-ln row" }, [`  { key: ${q(row.key)}, title: ${q(row.title)}, does: `, does(row), " },"], x("1 3 4", "✓ → card ", h("b", {}, String(i + 1))), row.now ? x("2", h("b", {}, "✓ redrawn")) : x("2", "✓ untouched"))
      ),
      at(3, ln("4", "3 4", { class: "ct-dd-ln row" }, [`  { title: ${q(stat.title)}, value: `, rowValue, ", measured: true", x("3", " },"), x("4", ",")], x("3", h("b", {}, "✗ held: no source")), x("4", "✓ → card ", h("b", {}, "4")))),
      at(4, ln("", "4", { class: "ct-dd-ln row" }, `    source: ${q(stat.source)}, window: ${q(stat.window)}, snapshot: ${q(stat.snapshot)}, refresh: ${q(stat.refresh)} },`)),
      ln("", "", {}, "];"),
      ln("", "1", {}, ["rows.map(row => ", h("b", {}, "card"), "(", h("b", {}, "check"), "(row)));"]),
    ];
    const slots = [
      ...rows.map((row, i) =>
        h(
          "div",
          { class: "ct-dd-slot", "data-lit": row.now ? "2" : "", ...(row.now && { "data-cr-preview": "visual" }) },
          h("span", { class: "ct-dd-n" }, String(i + 1)),
          h("div", { class: "ct-dd-face" }, keys(row.key), h("h3", {}, row.title), h("p", {}, row.now ? [x("0 1", row.does), x("2 3 4", row.now)] : row.does)),
          row.now ? x("2", h("em", { class: "ct-dd-stamp" }, "redrawn")) : null
        )
      ),
      h(
        "div",
        { class: "ct-dd-slot held", "data-lit": "3 4" },
        h("span", { class: "ct-dd-n" }, "4"),
        x("3", h("div", { class: "ct-dd-hold" }, h("b", {}, "✗ held by check"), h("span", {}, "a measured figure needs:"), h("span", { class: "ct-dd-need" }, ["source", "window", "snapshot", "refresh guide"].map(t => h("span", {}, t))))),
        x("4", h("div", { class: "ct-dd-face" }, h("h3", {}, stat.title), cardValue, h("span", { class: "ct-dd-prov" }, `${stat.source} · ${stat.window} · ${stat.snapshot}`, h("br", {}), stat.refresh)))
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
        h("div", { class: "ct-dd-src" }, h("div", { class: "ct-dd-tab" }, h("b", {}, "deck.js"), lab, h("span", {}, "Illustrative example")), h("div", { class: "ct-dd-code" }, lines)),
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
    const paint = () => {
      const step = el.dataset.step;
      slots.forEach((slot, i) => {
        slot.classList.toggle("drawn", i < 3 ? step !== "0" : step === "4");
        slot.classList.toggle("dim", step === "2" && !slot.classList.contains("cr-reveal-lit"));
        if (i === 3) slot.classList.toggle("gone", Number(step) < 3);
      });
      const value = step === "4" ? stat.value : "5.5 min";
      rowValue.textContent = q(value);
      cardValue.textContent = value;
      cards.setAttribute("aria-label", `Illustrative. ${aria[Number(step)]}${step === "4" ? ` Median run: ${value}.` : ""}`);
    };
    const st = steps(el, 4, { onStep: paint });
    const slide = {
      id: "data-driven-augmentation",
      group: "build",
      notes:
        "What: An illustrative rows array draws every card through one check and one card template. The Kiosk row is edited and only its card redraws; a measured median-run row is held by the check until it carries a source, window, snapshot and refresh guide. The keys are real; the measured row and its provenance are synthetic.\nTry: With runs of 4, 7 and 5.5 minutes, will stretching run 3 to 10 push the median past 7? Move the slider. The worker advances or rewinds run 3 in half-minute ticks. The median is the middle of just these three runs. Only row 4 and its card need the new value.\nWhy: Repeated content kept as a small, checked data set stays consistent: you fix a row, never a card, and the check stops a figure that cannot say where it came from. Cracktro's own key list in the slide map (G) is drawn from rows like these.\nWhen: Use it for any catalogue, card grid or chart; measured figures also need a source, time window, snapshot and a refresh guide beside the deck.",
      el,
      enter(dir) {
        lab.hidden = true;
        duration.disabled = false;
        duration.value = "5.5";
        stat.value = "5.5 min";
        st.enter(dir);
      },
      leave() {
        duration.oninput = null;
      },
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
    if (!window.CracktroSim) return slide;
    const workerFailed = () => {
      duration.disabled = true;
      result.textContent = "Simulation worker failed.";
      lab.hidden = false;
    };
    const sim = {
      autostart: false,
      sims: {
        runs: {
          onError: workerFailed,
          ...window.CracktroSim.dynamics({
            interval: 0.5,
            stocks: [{ name: "third", initial: 0 }],
            flows: [{ name: "elapsed", to: "third", rate: { value: 1 } }],
            // With two fixed observations, the middle value is the third bounded by those two.
            auxiliaries: [{ name: "median", equation: {
              op: "min", args: [{ value: 7 }, { op: "max", args: [{ value: 4 }, { ref: "third" }] }],
            } }],
          }),
        },
      },
      ready({ runs }) {
        if (runs.status === "FAILED") return workerFailed();
        runs.onFrame(({ state }) => {
          const minutes = state.stocks[0].value;
          if (duration.disabled || minutes !== Number(duration.value)) return;
          stat.value = `${state.auxiliaries[0].value} min`;
          result.textContent = `${minutes} min → median ${stat.value}`;
          lab.hidden = false;
          paint();
        });
        const seek = () => runs.seek({ step: Number(duration.value) * 2 }).catch(() => {
          if (duration.oninput === seek) workerFailed();
        });
        duration.oninput = seek;
        seek();
      },
    };
    slide.graph = { ...entryGraph(el), sim };
    return slide;
  },
});
