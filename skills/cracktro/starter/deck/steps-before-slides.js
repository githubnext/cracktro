// → asks the slide first: one filmstrip of a two-step mini slide, each → answered true, true, false by the onNext() beside
// it, then ⌘/Alt+→ arcs from step 1 straight to the next slide, step 2 is never shown and onNext() is never called
window.CracktroDeck.slide({
  id: "steps-before-slides",
  css: `

    /* → asks the slide first (#steps-before-slides): one press filmstrip beside the onNext() that answers each press; ⌘/Alt+→ arcs over it */
    .ct-sbs-body { display: grid; grid-template-columns: 1078px minmax(0, 1fr); gap: 64px; align-items: center; min-height: 0; }
    .ct-sbs-film { position: relative; margin-top: 150px; display: grid; grid-template-columns: 196px repeat(3, 98px 196px); align-items: start; }
    .ct-sbs-film > * { display: grid; grid-template-rows: 150px 44px; justify-items: center; align-items: center; }
    .ct-sbs-go kbd { font-size: 24px; color: #8b949e; border-color: #3d444d; transition: color .4s, border-color .4s; }
    .ct-sbs-go b { align-self: end; font: 500 24px/1 var(--mono); color: #8b949e; transition: color .4s; }
    .ct-sbs[data-step="1"] .ct-sbs-go[data-k="1"] :is(kbd, b), .ct-sbs[data-step="2"] .ct-sbs-go[data-k="2"] :is(kbd, b), .ct-sbs[data-step="3"] .ct-sbs-go[data-k="3"] :is(kbd, b) { color: var(--ac); border-color: var(--ac); }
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
    .ct-sbs:is([data-step="0"]) .ct-sbs-f[data-k="0"], .ct-sbs[data-step="1"] .ct-sbs-f[data-k="1"], .ct-sbs[data-step="2"] .ct-sbs-f[data-k="2"],
      .ct-sbs:is([data-step="3"], [data-step="4"]) .ct-sbs-f[data-k="3"] { border-color: var(--ac); box-shadow: 0 0 0 5px color-mix(in srgb, var(--ac) 30%, transparent); }
    .ct-sbs .cr-reveal-item.cr-reveal-future { opacity: 0; transform: none; }
    .ct-sbs-film > [data-step] { transition: opacity .45s; }
    .ct-sbs[data-step="4"] .ct-sbs-f[data-k="2"] { border-style: dashed; background: transparent; opacity: .3; }
    .ct-sbs[data-step="4"] .ct-sbs-go:is([data-k="2"], [data-k="3"]) { opacity: .25; }
    .ct-sbs-arc { position: absolute; left: 0; top: -150px; width: 1078px; height: 150px; overflow: visible; pointer-events: none; }
    .ct-sbs-arc path { fill: none; stroke: var(--ac); stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
    .ct-sbs-arc .ln { stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset .8s cubic-bezier(.4,0,.2,1); }
    .ct-sbs-arc .tip { opacity: 0; transition: opacity .25s .6s; }
    .ct-sbs[data-step="4"] .ct-sbs-arc .ln { stroke-dashoffset: 0; }
    .ct-sbs[data-step="4"] .ct-sbs-arc .tip { opacity: 1; }
    .ct-sbs-jump { position: absolute; left: 686px; top: -168px; transform: translateX(-50%); display: flex; gap: 10px; align-items: center; padding: 4px 16px;
      border-radius: 14px; background: #0d1117; font: 500 26px/1.2 var(--mono); color: var(--ac); white-space: nowrap; }
    .ct-sbs .ct-sbs-jump.cr-reveal-item { transform: translateX(-50%); }
    .ct-sbs-jump kbd { font-size: 24px; color: var(--ac); border-color: var(--ac); }
    .ct-sbs-code { position: relative; font-size: 26px; line-height: 1.6; }
    .ct-sbs-code > span:not(.ct-sbs-stamp) { display: block; margin: 0 -14px; padding: 0 14px; border-radius: 8px; transition: background .4s, color .4s, opacity .4s; }
    .ct-sbs:is([data-step="1"], [data-step="2"]) .ct-sbs-code .y, .ct-sbs[data-step="3"] .ct-sbs-code .n { background: color-mix(in srgb, var(--ac) 22%, transparent); color: #f0f6fc; }
    .ct-sbs[data-step="4"] .ct-sbs-code > span:not(.ct-sbs-stamp) { opacity: .3; }
    .ct-sbs-stamp { position: absolute; right: 22px; bottom: 18px; padding: 8px 16px; border: 3px solid var(--ac); border-radius: 10px; background: #0d1117; color: var(--ac);
      font: 700 28px/1.2 var(--mono); transform: rotate(-6deg); opacity: 0; transition: opacity .35s .5s; }
    .ct-sbs[data-step="4"] .ct-sbs-stamp { opacity: 1; }
    @media (prefers-reduced-motion: reduce) { .ct-sbs-f, .ct-sbs-film > [data-step], .ct-sbs-go :is(kbd, b), .ct-sbs-code > span, .ct-sbs-stamp, .ct-sbs-arc :is(.ln, .tip) { transition: none; } }
  `,
  build: ({ h, kbd, head, em, at, steps }) => {
    const mini = (k, done) =>
      h(
        "div",
        { class: "ct-sbs-f", "data-k": String(k) },
        h("i", { class: "t" }),
        h("span", { class: "b" }, [0, 1].map(j => h("i", { class: j < done ? "d" : "" }))),
        h("span", { class: "p" }, [0, 1].map(j => h("i", { class: j < done ? "d" : "" })))
      );
    const frame = f => h("div", {}, f, h("span", {}));
    const go = (k, answer) => at(k, h("div", { class: "ct-sbs-go", "data-k": String(k) }, kbd("→"), h("b", {}, answer)));
    const arc = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    arc.setAttribute("class", "ct-sbs-arc");
    arc.setAttribute("viewBox", "0 0 1078 150");
    arc.setAttribute("aria-hidden", "true");
    arc.innerHTML = '<path class="ln" pathLength="1" d="M392 146C470 20 902 20 980 146"/><path class="tip" d="M961 128L980 146L986 120"/>';
    const el = h(
      "section",
      { class: "slide ct nav ct-sbs" },
      head("Navigate · steps", ["→ asks the slide ", em("first"), "; ⌘/Alt never asks"]),
      h(
        "div",
        { class: "ct-sbs-body" },
        h(
          "div",
          {
            class: "ct-sbs-film",
            role: "img",
            "aria-label":
              "A filmstrip of a slide with two steps. Each right arrow press asks the slide first: it answers true and shows step 1, true and shows step 2, then false, and only that press turns the page to the next slide. Then Command or Alt with the right arrow, pressed at step 1, arcs straight to the next slide without asking: step 2 is never shown and onNext is never called.",
          },
          frame(mini(0, 0)),
          go(1, "true"),
          at(1, frame(mini(1, 1))),
          go(2, "true"),
          at(2, frame(mini(2, 2))),
          go(3, "false"),
          at(3, frame(h("div", { class: "ct-sbs-f next", "data-k": "3" }, h("b", {}, "Next slide")))),
          arc,
          at(4, h("div", { class: "ct-sbs-jump" }, kbd("⌘/Alt"), "+", kbd("→"), h("span", {}, "never asks")))
        ),
        h(
          "pre",
          { class: "ct-code ct-sbs-code" },
          h("span", {}, h("b", {}, "onNext"), "() {"),
          h("span", { class: "n" }, "  if (i >= n) ", h("b", {}, "return false"), ";"),
          h("span", { class: "y" }, "  show(++i);"),
          h("span", { class: "y" }, "  ", h("b", {}, "return true"), ";"),
          h("span", {}, "}"),
          h("span", { class: "ct-sbs-stamp" }, "never called")
        )
      )
    );
    const st = steps(el, 4);
    return {
      id: "steps-before-slides",
      group: "move",
      notes:
        "What: One filmstrip of a slide with two steps, beside its onNext(). Each → asks the slide first: true, true, then false, and only that third press turns the page. Then ⌘ or Alt with → arcs from step 1 straight to the next slide: step 2 is never shown and onNext() is never called.\nWhy: Steps build the point one idea at a time, and the modifier means a presenter is never stuck inside a long build or a hung demo. ← and Backspace walk the steps back through onPrev(); ⌘/Alt+← skips back. Space and Enter step like →.\nWhen: Use steps for reveals and demos, one new idea per press; keep each slide's step in its own closure, reset it in enter(dir), and return [done, total] from steps() so the pips at the bottom count them, as they count this slide's own steps now.",
      el,
      enter: st.enter,
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
