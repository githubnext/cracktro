// Every slide has a low vision mode: Tab, Enter, Enter swaps the faint, moving stage picture for its low vision reading page of large, high-contrast plain text, the drawing put into words; the reader keeps the palette they pick
window.CracktroDeck.slide({
  id: "accessibility-reading-and-voice",
  css: `
    /* Every slide has a low vision mode (#accessibility-reading-and-voice): stage mock (small, faint, moving) | reading page (large, high contrast, still); Tab Enter Enter, the page (peak), Dark palette (release) */
    .ct-rv-body { display: grid; grid-template-columns: 720px minmax(0, 1fr) 720px; gap: 12px 0; align-content: start; min-height: 0; }
    .ct-rv-lbl { position: relative; height: 26px; font: 500 20px/1.3 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: #8b949e; }
    .ct-rv-lbl span { position: absolute; inset: 0 auto auto 0; white-space: nowrap; transition: opacity .4s; }
    .ct-rv-lbl.r { grid-column: 3; }
    .ct-rv-lbl .pk, .ct-rv:is([data-step="2"], [data-step="3"]) .ct-rv-lbl .n { opacity: 0; }
    .ct-rv:is([data-step="2"], [data-step="3"]) .ct-rv-lbl .pk { opacity: 1; }
    .ct-rv:is([data-step="2"], [data-step="3"]) .ct-rv-lbl.r .pk { color: var(--ac); }
    .ct-rv-scr { position: relative; width: 720px; height: 405px; overflow: hidden; border: 1px solid #3d444d; border-radius: 16px; background: #0d1117; transition: opacity .5s, border-color .5s; }
    .ct-rv-scr.pg { border-style: dashed; background: transparent; }
    .ct-rv:is([data-step="2"], [data-step="3"]) .ct-rv-scr.pg { border: 2px solid var(--ac); }
    .ct-rv:is([data-step="2"], [data-step="3"]) .ct-rv-scr.st { opacity: .7; }
    .ct-rv-stg { position: absolute; inset: 0; display: grid; gap: 12px; align-content: start; padding: 30px 36px; background: linear-gradient(160deg, #1c2128, #0d1117 70%); }
    .ct-rv-stg > i { display: block; height: 8px; border-radius: 4px; background: #30363d; }
    .ct-rv-stg .k { width: 22%; }
    .ct-rv-stg .t { width: 70%; height: 22px; border-radius: 6px; background: #6e7681; }
    .ct-rv-stg .fig { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 8px; }
    .ct-rv-stg .fig i { height: 190px; border: 1px solid #30363d; border-radius: 10px; background: #151b23; }
    .ct-rv-stg .cc { justify-self: center; width: 60%; height: 22px; margin-top: 6px; border-radius: 6px; background: #151b23; border: 1px solid #30363d; }
    :is(.ct-rv-stg .ld, .ct-rv-stg .cc) > i, .ct-rv-blk > i { display: inline-block; height: .55em; margin-right: .35em; border-radius: .3em; background: var(--gw); vertical-align: middle; }
    .ct-rv-stg .ld { --gw: #30363d; font-size: 11px; line-height: 1.5; }
    .ct-rv-stg .cc { --gw: #3d444d; padding: 0 10px; font-size: 10px; line-height: 20px; white-space: nowrap; overflow: hidden; }
    .slide.active.ct-rv:is([data-step="0"], [data-step="1"]) .ct-rv-stg .fig i { animation: ct-rv-breathe 1.6s ease-in-out infinite alternate; }
    .slide.active.ct-rv:is([data-step="0"], [data-step="1"]) .ct-rv-stg .fig i:last-child { animation-delay: .8s; }
    @keyframes ct-rv-breathe { to { border-color: #6e7681; background: #262c36; transform: translateY(-8px); } }
    .ct-rv-launch { position: absolute; top: 10px; left: 10px; padding: 6px 10px; border: 2px solid #f0f6fc; border-radius: 6px; background: #0d1117; color: #f0f6fc; font: 700 16px/1.3 system-ui, sans-serif; outline: 3px solid #f0f6fc; outline-offset: 3px; opacity: 0; transition: opacity .35s; }
    .ct-rv[data-step="1"] .ct-rv-launch { opacity: 1; }
    .ct-rv-dlg { position: absolute; inset: 0; display: grid; place-items: center; background: #010409b0; opacity: 0; transition: opacity .35s .5s; }
    .ct-rv-dlg > div { display: grid; gap: 10px; width: 330px; padding: 16px; border: 2px solid #f0f6fc; border-radius: 8px; background: #0d1117; color: #f0f6fc; font: 700 17px/1.3 system-ui, sans-serif; }
    .ct-rv-dlg span { padding: 7px 10px; border: 2px solid currentColor; border-radius: 6px; outline: 3px solid #f0f6fc; outline-offset: 3px; }
    .ct-rv-dlg i { height: 38px; border: 2px solid #3d444d; border-radius: 6px; }
    .ct-rv[data-step="1"] .ct-rv-dlg { opacity: 1; }
    .ct-rv-mid { display: grid; place-content: center; justify-items: center; gap: 6px; font: 500 20px/1.2 var(--mono); color: #8b949e; opacity: 0; transition: opacity .4s; }
    .ct-rv-mid b { font: 700 56px/1 var(--mono); color: var(--ac); }
    .ct-rv:is([data-step="2"], [data-step="3"]) .ct-rv-mid { opacity: 1; }
    .ct-rv-page { --pf: #161616; --gw: #424a53; position: absolute; inset: 0; display: flex; flex-direction: column; padding: 14px 22px 0; background: #fff; color: var(--pf); font: 600 17px/1 system-ui, sans-serif; opacity: 0; transition: opacity .5s, background .6s, color .6s; }
    .ct-rv:is([data-step="2"], [data-step="3"]) .ct-rv-page { opacity: 1; }
    .ct-rv[data-step="3"] .ct-rv-page { --pf: #fafafa; --gw: #c9d1d9; background: #111; }
    .ct-rv-bar { display: flex; gap: 10px; align-items: center; }
    .ct-rv-bar span { padding: 4px 9px; border: 2px solid currentColor; border-radius: 4px; }
    .ct-rv-bar i { font-style: normal; }
    .ct-rv-bar .pal { margin-left: auto; }
    .ct-rv-bar .dk, .ct-rv[data-step="3"] .ct-rv-bar .lt { display: none; }
    .ct-rv[data-step="3"] .ct-rv-bar .dk { display: inline; }
    .ct-rv-doc { flex: 1; min-height: 0; overflow: hidden; margin-top: 14px; padding-left: 184px; font-size: 22px; -webkit-mask-image: linear-gradient(#000 calc(100% - 40px), transparent); mask-image: linear-gradient(#000 calc(100% - 40px), transparent); }
    .ct-rv-blk { position: relative; margin-bottom: .5em; line-height: 1.5; }
    .ct-rv-blk .tag { position: absolute; right: calc(100% + 14px); top: .15em; font: 500 14px/1.3 var(--mono); letter-spacing: .06em; text-transform: uppercase; color: #59636e; white-space: nowrap; transition: color .6s; }
    .ct-rv[data-step="3"] .ct-rv-blk .tag { color: #8b949e; }
    .ct-rv-blk.hd > i { height: 1.1em; background: var(--pf); }
    .ct-rv-blk.rd { padding-left: .5em; border-left: .2em solid var(--pf); }
    .ct-rv-keys { grid-column: 1 / -1; display: grid; grid-template-columns: 720px minmax(0, 1fr) 720px; margin-top: 18px; }
    .ct-rv-k { grid-column: 1; display: flex; gap: 14px; align-items: center; padding-top: 14px; border-top: 4px solid #30363d; transition: border-color .4s; }
    .ct-rv-k + .ct-rv-k { grid-column: 3; }
    .ct-rv-k kbd { font-size: 22px; padding: 1px 10px; }
    .ct-rv-k .sel { padding: 1px 10px; border: 2px solid #c9d1d9; border-radius: 6px; font: 600 22px/1.3 system-ui, sans-serif; color: #f0f6fc; }
    .ct-rv-k b { font: 700 28px/1.1 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; }
    :is([data-step="1"] [data-at="1"], [data-step="2"] [data-at="1"], [data-step="3"] [data-at="3"]).ct-rv-k { border-color: #c9d1d9; }
    .ct-rv-foot { grid-column: 1 / -1; margin: 6px 0 0; font: 400 22px/1.4 var(--sans); color: #6e7681; }
    .ct-rv-foot kbd { font-size: 17px; padding: 0 8px; border-bottom-width: 3px; color: #9198a1; }
    @media (prefers-reduced-motion: reduce) {
      .slide.active.ct-rv .ct-rv-stg .fig i { animation: none; }
      .ct-rv-scr, .ct-rv-lbl span, .ct-rv-launch, .ct-rv-dlg, .ct-rv-mid, .ct-rv-page, .ct-rv-blk .tag, .ct-rv-k { transition: none; }
    }
  `,
  build: ({ h, keys, kbd, head, em, at, steps }) => {
    // greek text: word widths in em, drawn small and faint on the stage, large and high-contrast on the page
    const W = [3.2, 5.1, 2.4, 6.3, 4, 2.8, 5.6, 3.5, 4.4, 2.2, 6, 3.8, 4.9, 2.6, 5.3, 3.1, 4.6, 2.9, 5.8, 3.4];
    const words = (n, from = 0) => Array.from({ length: n }, (_, i) => h("i", { style: `width:${W[(from + i * 3) % W.length]}em` }));
    const blk = (tag, cls, n, from) => h("div", { class: `ct-rv-blk ${cls}` }, h("span", { class: "tag" }, tag), ...words(n, from));
    const stage = h(
      "div",
      { class: "ct-rv-scr st" },
      h("div", { class: "ct-rv-stg" }, h("i", { class: "k" }), h("i", { class: "t" }), h("div", { class: "ld" }, ...words(10, 0)), h("div", { class: "fig" }, h("i", {}), h("i", {})), h("div", { class: "cc" }, ...words(8, 2))),
      h("span", { class: "ct-rv-launch" }, "Accessibility settings"),
      h("div", { class: "ct-rv-dlg" }, h("div", {}, h("span", {}, "Low vision reading view"), h("i", {}), h("i", {})))
    );
    const page = h(
      "div",
      { class: "ct-rv-scr pg" },
      h(
        "div",
        { class: "ct-rv-page" },
        h("div", { class: "ct-rv-bar" }, h("span", {}, "Back to stage"), h("span", { class: "pal" }, h("i", { class: "lt" }, "Light"), h("i", { class: "dk" }, "Dark"), " ▾")),
        h("div", { class: "ct-rv-doc" }, blk("heading", "hd", 4, 1), blk("summary", "", 10, 0), blk("drawing in words", "rd", 10, 5), blk("captions", "", 10, 2))
      )
    );
    const el = h(
      "section",
      { class: "slide ct show ct-rv" },
      head("Present · accessibility", ["Every slide has a ", em("low vision mode")], "Large, high-contrast plain text that holds still, with the drawing put into words."),
      h(
        "div",
        { class: "ct-rv-body" },
        h("div", { class: "ct-rv-lbl" }, h("span", { class: "n" }, "Stage"), h("span", { class: "pk" }, "Stage · small, faint, moving")),
        h("div", { class: "ct-rv-lbl r" }, h("span", { class: "n" }, "Low vision reading view"), h("span", { class: "pk" }, "Page · large, high contrast, still")),
        h(
          "div",
          { role: "img", "aria-label": "A mock-up of this slide on the stage: a faint title, small dim text lines, two moving figures and a thin caption strip on a dark background. Tab reveals an Accessibility settings button; Enter opens it with Low vision reading view focused." },
          stage
        ),
        h("div", { class: "ct-rv-mid", "aria-hidden": "true" }, h("b", {}, "→"), "Enter"),
        h(
          "div",
          { role: "img", "aria-label": "A mock-up of the same slide as its low vision reading page, its text drawn as placeholder lines: Back to stage and a Light palette, then the heading, summary, the drawing in words and the captions, as large, near-black text on white with nothing moving. In the last step the palette switches to Dark: near-white text on near-black." },
          page
        ),
        h(
          "div",
          { class: "ct-rv-keys" },
          at(1, h("div", { class: "ct-rv-k" }, keys("Tab", "Enter", "Enter"), h("b", {}, "Open the page"))),
          at(3, h("div", { class: "ct-rv-k" }, h("span", { class: "sel" }, "Dark ▾"), h("b", {}, "Pick your palette")))
        ),
        h("p", { class: "ct-rv-foot" }, "Also: kiosk voice reads these captions aloud, and ", kbd("Q"), " stills the stage's motion.")
      )
    );
    const st = steps(el, 3);
    return {
      id: "accessibility-reading-and-voice",
      group: "show",
      notes:
        "What: The low vision reading view is the deck's low vision friendly mode. Tab reveals the hidden Accessibility settings button, Enter opens it with Low vision reading view focused, and Enter again swaps the stage for a plain page: the slide's heading, summary, the drawing in words where the slide has one, and its closed captions as a transcript, in large system text with nothing moving. At the end the Color palette goes from Light to Dark; the deck remembers it. Both screens are mock-ups of this slide, with the page text drawn as placeholder lines.\nWhy: The stage is one picture sized and lit for the room; small, faint or moving text shuts out anyone with low vision. The page is text they can read at their own size, contrast and pace, and it grows with the browser's text size. Kiosk voice reads the same captions aloud, and Q stills the stage's motion.\nWhen: Try Tab, Enter, Enter on this slide now, pick a palette, then Back to stage. A link with ?view=reading opens the page directly.",
      el,
      enter: st.enter,
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
