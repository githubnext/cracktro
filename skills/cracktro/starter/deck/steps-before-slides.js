// → finishes a slide's steps before it turns the page: a two-step mini slide filmed press by press, → walking its
// steps beside the onNext() that answers each press, then ⌘/Alt+→ jumping the step that is left
window.CracktroDeck.slide({
  id: "steps-before-slides",
  css: `

    /* → finishes a slide's steps (#steps-before-slides): two press filmstrips of a two-step mini slide beside the onNext() that answers each press */
    .ct-sbs-body { display: grid; grid-template-columns: 1012px minmax(0, 1fr); gap: 56px; align-items: start; min-height: 0; }
    .ct-sbs-strips { display: grid; gap: 34px; align-content: start; }
    .ct-sbs-lane { display: grid; gap: 14px; }
    .ct-sbs-lab { display: flex; gap: 10px; align-items: center; font: 500 22px/1.2 var(--mono); color: #8b949e; }
    .ct-sbs-lab kbd { font-size: 22px; }
    .ct-sbs-lane.jump .ct-sbs-lab { color: var(--ac); }
    .ct-sbs-lane.jump .ct-sbs-lab kbd { border-color: var(--ac); color: var(--ac); }
    .ct-sbs-film { position: relative; display: grid; grid-template-columns: repeat(3, 196px 76px) 196px; align-items: start; }
    .ct-sbs-go { height: 150px; display: grid; place-items: center; font: 500 40px/1 var(--mono); color: #6e7681; }
    .ct-sbs-cell { display: grid; gap: 10px; justify-items: center; }
    .ct-sbs-cell > span { font: 500 20px/1.2 var(--mono); color: #8b949e; white-space: nowrap; }
    .ct-sbs-f { position: relative; width: 196px; height: 150px; display: grid; grid-template-rows: auto 1fr auto; gap: 12px; padding: 14px 16px 12px; border: 2px solid #30363d; border-radius: 14px; background: #151b23; transition: border-color .45s, box-shadow .45s, opacity .45s; }
    .ct-sbs-f .t { width: 70%; height: 12px; border-radius: 6px; background: #8b949e; }
    .ct-sbs-f .b { display: flex; gap: 8px; }
    .ct-sbs-f .b i { flex: 1; border-radius: 6px; border: 2px dashed #3d444d; }
    .ct-sbs-f .b i.d { border: 0; background: #3d444d; }
    .ct-sbs-f .p { display: flex; gap: 8px; justify-content: center; }
    .ct-sbs-f .p i { width: 12px; height: 12px; border-radius: 999px; box-shadow: inset 0 0 0 2px #6e7681; }
    .ct-sbs-f .p i.d { background: #e6edf3; box-shadow: none; }
    .ct-sbs-f.next { place-content: center; justify-items: center; grid-template-rows: auto; background: #0d1117; }
    .ct-sbs-f.next b { font: 700 28px/1.1 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; text-align: center; }
    .ct-sbs-f.ghost { border-style: dashed; background: transparent; opacity: .55; }
    .ct-sbs:is([data-step="0"]) .ct-sbs-f[data-k="0"], .ct-sbs[data-step="1"] .ct-sbs-f[data-k="1"], .ct-sbs[data-step="2"] .ct-sbs-f[data-k="2"], .ct-sbs[data-step="3"] .ct-sbs-f[data-k="3"],
      .ct-sbs:is([data-step="4"], [data-step="5"]) .ct-sbs-lane.jump .ct-sbs-f.next { border-color: var(--ac); box-shadow: 0 0 0 5px color-mix(in srgb, var(--ac) 30%, transparent); }
    .ct-sbs [data-at]:not(.on) { opacity: 0; transform: none; }
    .ct-sbs[data-step="4"] .ct-sbs-lane:not(.jump) { opacity: .45; }
    .ct-sbs-lane { transition: opacity .45s; }
    .ct-sbs-arc { position: absolute; left: 0; top: 0; width: 1012px; height: 150px; overflow: visible; pointer-events: none; }
    .ct-sbs-arc path { fill: none; stroke: var(--ac); stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
    .ct-sbs-cell .skip { color: var(--ac); }
    .ct-sbs-side { display: grid; gap: 22px; align-content: start; }
    .ct-sbs-code { position: relative; font-size: 26px; line-height: 1.6; }
    .ct-sbs-code > span:not(.ct-sbs-stamp) { display: block; margin: 0 -14px; padding: 0 14px; border-radius: 8px; transition: background .4s, color .4s; }
    .ct-sbs:is([data-step="1"], [data-step="2"]) .ct-sbs-code .y, .ct-sbs[data-step="3"] .ct-sbs-code .n { background: color-mix(in srgb, var(--ac) 22%, transparent); color: #f0f6fc; }
    .ct-sbs[data-step="4"] .ct-sbs-code > span:not(.ct-sbs-stamp) { opacity: .35; }
    .ct-sbs-stamp { position: absolute; right: 20px; bottom: 14px; padding: 8px 16px; border: 3px solid var(--ac); border-radius: 10px; background: #0d1117; color: var(--ac);
      font: 700 26px/1.2 var(--mono); transform: rotate(-6deg); opacity: 0; transition: opacity .35s; }
    .ct-sbs[data-step="4"] .ct-sbs-stamp { opacity: 1; }
    .ct-sbs-say { display: grid; min-height: 84px; padding: 16px 22px; border-radius: 16px; background: #151b23e0; border: 1px solid color-mix(in srgb, var(--ac) 55%, #30363d); }
    .ct-sbs-say > span { grid-area: 1 / 1; font-size: 28px; line-height: 1.3; color: #c9d1d9; opacity: 0; transition: opacity .35s; }
    .ct-sbs-say b { color: var(--ac); font-weight: 600; }
    .ct-sbs[data-step="0"] .ct-sbs-say .s0, .ct-sbs[data-step="5"] .ct-sbs-say .s5, .ct-sbs:is([data-step="1"], [data-step="2"]) .ct-sbs-say .s1,
      .ct-sbs[data-step="3"] .ct-sbs-say .s3, .ct-sbs[data-step="4"] .ct-sbs-say .s4 { opacity: 1; }
    .ct-sbs-back { display: grid; gap: 12px; padding-top: 18px; border-top: 1px solid #30363d; font-size: 26px; line-height: 1.3; color: #c9d1d9; }
    .ct-sbs-back p { margin: 0; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .ct-sbs-back kbd { font-size: 22px; }
    @media (prefers-reduced-motion: reduce) { .ct-sbs-f, .ct-sbs-lane, .ct-sbs-code > span, .ct-sbs-say > span { transition: none; } }
  `,
  build: ({ h, kbd, head, em, card, at, steps }) => {
    const mini = (k, done) =>
      h(
        "div",
        { class: "ct-sbs-f", "data-k": String(k) },
        h("i", { class: "t" }),
        h("span", { class: "b" }, [0, 1].map(j => h("i", { class: j < done ? "d" : "" }))),
        h("span", { class: "p" }, [0, 1].map(j => h("i", { class: j < done ? "d" : "" })))
      );
    const nextSlide = k => h("div", { class: "ct-sbs-f next", "data-k": String(k) }, h("b", {}, "Next slide"));
    const cell = (f, label, cls) => h("div", { class: "ct-sbs-cell" }, f, h("span", cls ? { class: cls } : {}, label));
    const go = () => h("span", { class: "ct-sbs-go" }, "→");
    const arc = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    arc.setAttribute("class", "ct-sbs-arc");
    arc.setAttribute("viewBox", "0 0 1012 150");
    arc.setAttribute("aria-hidden", "true");
    arc.innerHTML = '<path d="M480 30C560 -60 724 -60 804 30"/><path d="M802 8L804 30L783 25"/>';
    const el = h(
      "section",
      { class: "slide ct nav ct-sbs" },
      head("Navigate · steps", ["→ finishes the ", em("steps"), ", then turns the page"], "This slide counts its own steps in the pips below. Press → to watch a two-step slide answer."),
      h(
        "div",
        { class: "ct-sbs-body" },
        h(
          "div",
          { class: "ct-sbs-strips", role: "img", "aria-label": "Two filmstrips of a slide with two steps. Pressing right arrow shows step 1, then step 2, and only the third press turns the page to the next slide. Command or Alt with right arrow, pressed after step 1, jumps straight to the next slide and step 2 never runs." },
          h(
            "div",
            { class: "ct-sbs-lane" },
            h("div", { class: "ct-sbs-lab" }, kbd("→"), kbd("Space"), kbd("Enter"), h("span", {}, "steps first")),
            h(
              "div",
              { class: "ct-sbs-film" },
              cell(mini(0, 0), "0 of 2"),
              at(1, go()),
              at(1, cell(mini(1, 1), "1 of 2")),
              at(2, go()),
              at(2, cell(mini(2, 2), "2 of 2")),
              at(3, go()),
              at(3, cell(nextSlide(3), "no step left", "skip"))
            )
          ),
          at(
            4,
            h(
              "div",
              { class: "ct-sbs-lane jump" },
              h("div", { class: "ct-sbs-lab" }, kbd("⌘/Alt"), "+", kbd("→"), h("span", {}, "skips what is left")),
              h(
                "div",
                { class: "ct-sbs-film" },
                h("span", {}),
                h("span", {}),
                cell(mini(1, 1), "1 of 2"),
                h("span", {}),
                cell(h("div", { class: "ct-sbs-f ghost" }, h("i", { class: "t" }), h("span", { class: "b" }, h("i", { class: "d" }), h("i", {})), h("span", { class: "p" }, h("i", { class: "d" }), h("i", {}))), "step 2 never runs", "skip"),
                h("span", {}),
                cell(nextSlide(4), "next slide"),
                arc
              )
            )
          )
        ),
        h(
          "div",
          { class: "ct-sbs-side" },
          card(
            "The slide answers →",
            null,
            h(
              "pre",
              { class: "ct-code ct-sbs-code" },
              h("span", {}, h("b", {}, "onNext"), "() {"),
              h("span", { class: "n" }, "  if (i >= n) ", h("b", {}, "return false"), ";"),
              h("span", { class: "y" }, "  show(++i);"),
              h("span", { class: "y" }, "  ", h("b", {}, "return true"), ";"),
              h("span", {}, "}"),
              h("span", { class: "ct-sbs-stamp" }, "never called")
            ),
            h(
              "div",
              { class: "ct-sbs-say" },
              h("span", { class: "s0" }, "Every → asks the slide ", h("b", {}, "first"), "."),
              h("span", { class: "s1" }, h("b", {}, "true"), ": a step ran, the slide keeps the press."),
              h("span", { class: "s3" }, h("b", {}, "false"), ": nothing left, the deck turns the page."),
              h("span", { class: "s4" }, h("b", {}, "⌘/Alt+→"), " goes straight to the deck."),
              h("span", { class: "s5" }, "Steps build the point; ", h("b", {}, "⌘/Alt"), " means you never get stuck in one.")
            )
          ),
          at(
            5,
            h(
              "div",
              { class: "ct-sbs-back" },
              h("p", {}, kbd("←"), kbd("Backspace"), h("span", {}, "walk the steps back")),
              h("p", {}, kbd("⌘/Alt"), "+", kbd("←"), h("span", {}, "skips back past them"))
            )
          )
        )
      )
    );
    const st = steps(el, 5);
    return {
      id: "steps-before-slides",
      group: "move",
      notes:
        "What: Two filmstrips of a slide with two steps. → shows step 1, then step 2, and only the third press turns the page; the slide's onNext() beside them lights the line that answers each press. Then ⌘ or Alt with → jumps from step 1 straight to the next slide, and step 2 never runs.\nWhy: → asks the slide first: onNext() returning true keeps the press, false lets the deck change slide. ⌘/Alt+→ never asks, so a presenter is never stuck inside a long build or a demo. ← and Backspace walk the steps back; ⌘/Alt+← skips back.\nWhen: Use steps for reveals and demos, one new idea per press; keep each slide's step in its own closure, reset it in enter(dir), and return [done, total] from steps() so the pips at the bottom count them.",
      el,
      enter: st.enter,
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
