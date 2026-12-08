// At double size, the page simply rewraps: Tab, Enter, Enter swaps the stage for its reading page; at 200% browser zoom the stage only refits while the page's lines double and rewrap; Q stills the stage
window.CracktroDeck.slide({
  id: "accessibility-reading-and-voice",
  css: `
    /* At double size, the page simply rewraps (#accessibility-reading-and-voice): stage mock | reading page of greek lines; Tab Enter Enter, 200% zoom (peak), Q */
    .ct-rv-body { display: grid; grid-template-columns: 720px minmax(0, 1fr) 720px; gap: 12px 0; align-content: start; min-height: 0; }
    .ct-rv-lbl { position: relative; height: 26px; font: 500 20px/1.3 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: #8b949e; }
    .ct-rv-lbl span { position: absolute; inset: 0 auto auto 0; white-space: nowrap; transition: opacity .4s; }
    .ct-rv-lbl.r { grid-column: 3; }
    .ct-rv-lbl .pk, .ct-rv[data-step="3"] .ct-rv-lbl .n, .ct-rv[data-step="4"] .ct-rv-lbl.r .n { opacity: 0; }
    .ct-rv[data-step="3"] .ct-rv-lbl .pk, .ct-rv[data-step="4"] .ct-rv-lbl.r .pk { opacity: 1; }
    .ct-rv[data-step="3"] .ct-rv-lbl.r .pk { color: var(--ac); }
    .ct-rv-scr { position: relative; width: 720px; height: 405px; overflow: hidden; border: 1px solid #3d444d; border-radius: 16px; background: #0d1117; transition: opacity .5s, border-color .5s; }
    .ct-rv-scr.pg { border-style: dashed; background: transparent; }
    .ct-rv:is([data-step="2"], [data-step="3"], [data-step="4"]) .ct-rv-scr.pg { border-style: solid; }
    .ct-rv[data-step="2"] .ct-rv-scr.st, .ct-rv[data-step="3"] .ct-rv-scr.st { opacity: .55; }
    .ct-rv[data-step="3"] .ct-rv-scr.pg { border-color: var(--ac); }
    .ct-rv[data-step="4"] .ct-rv-scr.pg { opacity: .45; }
    .ct-rv-stg { position: absolute; inset: 0; display: grid; gap: 14px; align-content: start; padding: 34px 36px; background: linear-gradient(160deg, #1c2128, #0d1117 70%); }
    .ct-rv-stg i { display: block; height: 10px; border-radius: 5px; background: #3d444d; }
    .ct-rv-stg .k { width: 22%; }
    .ct-rv-stg .t { width: 78%; height: 30px; border-radius: 8px; background: #c9d1d9; }
    .ct-rv-stg .ld { width: 56%; }
    .ct-rv-stg .fig { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 14px; }
    .ct-rv-stg .fig i { height: 180px; border: 1px solid #3d444d; border-radius: 10px; background: #151b23; }
    .slide.active.ct-rv:not([data-step="4"]) .ct-rv-stg .fig i { animation: ct-rv-breathe 1.6s ease-in-out infinite alternate; }
    .slide.active.ct-rv:not([data-step="4"]) .ct-rv-stg .fig i:last-child { animation-delay: .8s; }
    @keyframes ct-rv-breathe { to { border-color: #8b949e; background: #262c36; transform: translateY(-8px); } }
    .ct-rv-launch { position: absolute; top: 10px; left: 10px; padding: 6px 10px; border: 2px solid #f0f6fc; border-radius: 6px; background: #0d1117; color: #f0f6fc; font: 700 16px/1.3 system-ui, sans-serif; outline: 3px solid #f0f6fc; outline-offset: 3px; opacity: 0; transition: opacity .35s; }
    .ct-rv[data-step="1"] .ct-rv-launch { opacity: 1; }
    .ct-rv-dlg { position: absolute; inset: 0; display: grid; place-items: center; background: #010409b0; opacity: 0; transition: opacity .35s .5s; }
    .ct-rv-dlg > div { display: grid; gap: 10px; width: 330px; padding: 16px; border: 2px solid #f0f6fc; border-radius: 8px; background: #0d1117; color: #f0f6fc; font: 700 17px/1.3 system-ui, sans-serif; }
    .ct-rv-dlg span { padding: 7px 10px; border: 2px solid currentColor; border-radius: 6px; outline: 3px solid #f0f6fc; outline-offset: 3px; }
    .ct-rv-dlg i { height: 38px; border: 2px solid #3d444d; border-radius: 6px; }
    .ct-rv[data-step="1"] .ct-rv-dlg { opacity: 1; }
    .ct-rv-toast { position: absolute; left: 50%; bottom: 18px; padding: 10px 18px; border: 1px solid #8b949e; border-radius: 999px; background: #151b23f0; color: #f0f6fc; font: 600 20px/1 var(--sans); white-space: nowrap; opacity: 0; transform: translate(-50%, 8px); transition: opacity .35s, transform .35s; }
    .ct-rv[data-step="4"] .ct-rv-toast { opacity: 1; transform: translate(-50%, 0); }
    .ct-rv-mid { display: grid; place-content: center; justify-items: center; gap: 6px; font: 500 20px/1.2 var(--mono); color: #8b949e; opacity: 0; transition: opacity .4s; }
    .ct-rv-mid b { font: 700 56px/1 var(--mono); color: #c9d1d9; }
    .ct-rv[data-step="2"] .ct-rv-mid { opacity: 1; }
    .ct-rv-page { --pf: #161616; --gw: #8c959f; position: absolute; inset: 0; display: flex; flex-direction: column; padding: 12px 22px 0; background: #fff; color: var(--pf); font: 600 15px/1 system-ui, sans-serif; opacity: 0; transition: opacity .5s, background .6s; }
    .ct-rv:is([data-step="2"], [data-step="3"], [data-step="4"]) .ct-rv-page { opacity: 1; }
    .ct-rv:is([data-step="3"], [data-step="4"]) .ct-rv-page { --pf: #f0f6fc; --gw: #6e7681; background: #111; }
    .ct-rv-bar { display: flex; gap: 10px; align-items: center; transition: font-size .9s cubic-bezier(.2,.9,.2,1); }
    .ct-rv-bar span { padding: 3px 8px; border: 2px solid currentColor; border-radius: 4px; }
    .ct-rv-bar i { font-style: normal; }
    .ct-rv:is([data-step="3"], [data-step="4"]) .ct-rv-bar { font-size: 26px; }
    .ct-rv-bar .pal { margin-left: auto; }
    .ct-rv-bar .dk, .ct-rv:is([data-step="3"], [data-step="4"]) .ct-rv-bar .lt { display: none; }
    .ct-rv:is([data-step="3"], [data-step="4"]) .ct-rv-bar .dk { display: inline; }
    .ct-rv-doc { flex: 1; min-height: 0; overflow: hidden; margin-top: 14px; padding-left: 180px; font-size: 16px; -webkit-mask-image: linear-gradient(#000 calc(100% - 56px), transparent); mask-image: linear-gradient(#000 calc(100% - 56px), transparent); transition: font-size .9s cubic-bezier(.2,.9,.2,1), padding .9s cubic-bezier(.2,.9,.2,1); }
    .ct-rv:is([data-step="3"], [data-step="4"]) .ct-rv-doc { padding-left: 0; font-size: 32px; }
    .ct-rv-blk { position: relative; margin-bottom: .55em; line-height: 1.5; }
    .ct-rv-blk .tag { position: absolute; right: calc(100% + 14px); top: .1em; font: 500 14px/1.3 var(--mono); letter-spacing: .06em; text-transform: uppercase; color: #59636e; white-space: nowrap; transition: opacity .4s; }
    .ct-rv:is([data-step="3"], [data-step="4"]) .ct-rv-blk .tag { opacity: 0; }
    .ct-rv-blk > i { display: inline-block; height: .55em; margin-right: .35em; border-radius: .3em; background: var(--gw); vertical-align: middle; transition: background .6s; }
    .ct-rv-blk.hd > i { height: 1em; background: var(--pf); }
    .ct-rv-blk.rd { padding-left: .6em; border-left: .25em solid var(--gw); }
    .ct-rv-thumb { position: absolute; right: 6px; top: 80px; width: 7px; height: 90px; border-radius: 4px; background: #8b949e; opacity: 0; transition: opacity .4s; }
    .ct-rv:is([data-step="3"], [data-step="4"]) .ct-rv-thumb { opacity: 1; }
    .ct-rv-zoom { position: absolute; right: 20px; bottom: 16px; padding: 4px 14px; border-radius: 999px; background: var(--ac); color: #0d1117; font: 700 18px/1.3 var(--mono); white-space: nowrap; opacity: 0; transition: opacity .4s; }
    .ct-rv[data-step="3"] .ct-rv-zoom { opacity: 1; }
    .ct-rv-keys { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 40px; margin-top: 18px; }
    .ct-rv-k { display: flex; gap: 14px; align-items: center; padding-top: 14px; border-top: 4px solid #30363d; }
    .ct-rv-k kbd { font-size: 22px; padding: 1px 10px; }
    .ct-rv-k b { font: 700 28px/1.1 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; }
    :is([data-step="1"] [data-at="1"], [data-step="2"] [data-at="1"], [data-step="3"] [data-at="3"], [data-step="4"] [data-at="4"]).ct-rv-k { border-color: #c9d1d9; }
    @media (prefers-reduced-motion: reduce) {
      .slide.active.ct-rv .ct-rv-stg .fig i { animation: none; }
      .ct-rv-scr, .ct-rv-lbl span, .ct-rv-launch, .ct-rv-dlg, .ct-rv-toast, .ct-rv-mid, .ct-rv-page, .ct-rv-bar, .ct-rv-doc, .ct-rv-blk .tag, .ct-rv-blk > i, .ct-rv-thumb, .ct-rv-zoom { transition: none; }
    }
  `,
  build: ({ h, keys, head, em, at, steps }) => {
    // greek text: word widths in em, so the same words rewrap for real when the page's font size doubles
    const W = [3.2, 5.1, 2.4, 6.3, 4, 2.8, 5.6, 3.5, 4.4, 2.2, 6, 3.8, 4.9, 2.6, 5.3, 3.1, 4.6, 2.9, 5.8, 3.4];
    const words = (n, from = 0) => Array.from({ length: n }, (_, i) => h("i", { style: `width:${W[(from + i * 3) % W.length]}em` }));
    const blk = (tag, cls, n, from) => h("div", { class: `ct-rv-blk ${cls}` }, h("span", { class: "tag" }, tag), ...words(n, from));
    const stage = h(
      "div",
      { class: "ct-rv-scr st" },
      h("div", { class: "ct-rv-stg" }, h("i", { class: "k" }), h("i", { class: "t" }), h("i", { class: "ld" }), h("div", { class: "fig" }, h("i", {}), h("i", {}))),
      h("span", { class: "ct-rv-launch" }, "Accessibility settings"),
      h("div", { class: "ct-rv-dlg" }, h("div", {}, h("span", {}, "Low vision reading view"), h("i", {}), h("i", {}))),
      h("div", { class: "ct-rv-toast" }, "Animations off")
    );
    const page = h(
      "div",
      { class: "ct-rv-scr pg" },
      h(
        "div",
        { class: "ct-rv-page" },
        h("div", { class: "ct-rv-bar" }, h("span", {}, "Back to stage"), h("span", { class: "pal" }, h("i", { class: "lt" }, "Light"), h("i", { class: "dk" }, "Dark"), " ▾")),
        h("div", { class: "ct-rv-doc" }, blk("heading", "hd", 4, 1), blk("summary", "", 16, 0), blk("drawing in words", "rd", 14, 5), blk("captions", "", 18, 2))
      ),
      h("i", { class: "ct-rv-thumb" }),
      h("div", { class: "ct-rv-zoom" }, "200% browser zoom")
    );
    const step = (n, ks, name) => at(n, h("div", { class: "ct-rv-k" }, keys(...ks), h("b", {}, name)));
    const el = h(
      "section",
      { class: "slide ct show ct-rv" },
      head("Present · accessibility", ["At double size, the page simply ", em("rewraps")], "Tab, Enter, Enter swaps the stage picture for a page."),
      h(
        "div",
        { class: "ct-rv-body" },
        h("div", { class: "ct-rv-lbl" }, h("span", { class: "n" }, "Stage"), h("span", { class: "pk" }, "Stage · refits, same size")),
        h("div", { class: "ct-rv-lbl r" }, h("span", { class: "n" }, "Reading view"), h("span", { class: "pk" }, "Page · twice the size, nothing cut off")),
        h(
          "div",
          { role: "img", "aria-label": "A mock-up of this slide on the stage. Tab reveals an Accessibility settings button; Enter opens it with Low vision reading view focused. At 200% browser zoom the stage only refits to the window. At the end, Q turns animations off." },
          stage
        ),
        h("div", { class: "ct-rv-mid", "aria-hidden": "true" }, h("b", {}, "→"), "Enter"),
        h(
          "div",
          { role: "img", "aria-label": "A mock-up of the same slide as a reading page, its text drawn as grey placeholder lines: Back to stage and a Light or Dark palette, then the heading, summary, the drawing in words and the captions. At 200% browser zoom the page turns dark, the lines double in size and rewrap down the page, and nothing is cut off at the side." },
          page
        ),
        h("div", { class: "ct-rv-keys" }, step(1, ["Tab", "Enter", "Enter"], "Open the page"), step(3, ["⌘/Ctrl", "+"], "Zoom it"), step(4, ["Q"], "Still the stage"))
      )
    );
    const st = steps(el, 4);
    return {
      id: "accessibility-reading-and-voice",
      group: "show",
      notes:
        "What: Tab reveals the hidden Accessibility settings button, Enter opens it with Low vision reading view focused, and Enter again swaps the stage for a plain page: the slide's heading, summary, the drawing in words and closed captions, in a Light or Dark palette. At the peak, 200% browser zoom (an illustrative level): the stage only refits to the window, while the page's text doubles and rewraps with nothing cut off. Back on stage, Q stills every animation; the deck remembers the palette and the motion choice. Both screens are mock-ups of this slide, with the page text drawn as placeholder lines.\nWhy: The stage is one fixed picture sized for the room; the page lets each viewer choose size, contrast and pace, and stillness serves anyone motion bothers. Kiosk voice reads the same captions aloud for those who would rather listen.\nWhen: Try Tab, Enter, Enter on this slide now, then ⌘ or Ctrl plus, Back to stage and Q. A link with ?view=reading opens the page directly.",
      el,
      enter: st.enter,
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
