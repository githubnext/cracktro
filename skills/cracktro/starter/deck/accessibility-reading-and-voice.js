// Every slide is also a page: Tab, Enter, Enter turns this slide's stage into its reading page, zoom rewraps it, Q stills the stage
window.CracktroDeck.slide({
  id: "accessibility-reading-and-voice",
  css: `
    /* Every slide is also a page (#accessibility-reading-and-voice): this slide on stage | as its reading page; Tab Enter Enter, zoom, Q */
    .ct-rv { gap: 36px; }
    .ct-rv-body { display: grid; grid-template-columns: 720px minmax(0, 1fr) 720px; gap: 10px 0; align-content: start; min-height: 0; }
    .ct-rv-lbl { font: 500 18px/1.2 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: #8b949e; }
    .ct-rv-lbl.r { grid-column: 3; }
    .ct-rv-scr { position: relative; width: 720px; height: 405px; overflow: hidden; border: 1px solid #3d444d; border-radius: 16px; background: #0d1117; transition: opacity .5s, border-color .5s; }
    .ct-rv-scr.pg { border-style: dashed; background: transparent; }
    .ct-rv:not([data-step="0"], [data-step="1"], [data-step="2"]) .ct-rv-scr.pg { border-style: solid; }
    .ct-rv-stg { position: absolute; inset: 0; display: grid; gap: 12px; align-content: start; padding: 32px 34px; background: linear-gradient(160deg, color-mix(in srgb, var(--ac) 12%, #0d1117), #0d1117 70%); }
    .ct-rv-stg .k { font: 500 14px/1 var(--mono); color: #9198a1; }
    .ct-rv-stg .t { font: 700 36px/1.1 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; }
    .ct-rv-stg .t em { font-style: normal; color: var(--ac); }
    .ct-rv-stg .ld { width: 64%; height: 10px; border-radius: 5px; background: #3d444d; }
    .ct-rv-stg .fig { display: grid; grid-template-columns: 1fr 40px 1fr; align-items: center; margin-top: 10px; text-align: center; }
    .ct-rv-stg .fig i { height: 190px; border: 1px solid #3d444d; border-radius: 10px; background: #151b23; }
    .ct-rv-stg .fig b { font: 700 24px/1 var(--mono); color: var(--ac); }
    .ct-rv-stg .row { display: flex; gap: 10px; margin-top: 8px; }
    .ct-rv-stg .row i { flex: 1; height: 24px; border-top: 3px solid #30363d; }
    .slide.active.ct-rv:not([data-step="5"]) .ct-rv-stg .fig i { animation: ct-rv-breathe 1.6s ease-in-out infinite alternate; }
    .slide.active.ct-rv:not([data-step="5"]) .ct-rv-stg .fig i:last-child { animation-delay: .8s; }
    @keyframes ct-rv-breathe { to { border-color: var(--ac); background: color-mix(in srgb, var(--ac) 22%, #151b23); transform: translateY(-6px); } }
    .ct-rv-launch { position: absolute; top: 10px; left: 10px; padding: 6px 10px; border: 2px solid #f0f6fc; border-radius: 6px; background: #0d1117; color: #f0f6fc; font: 700 16px/1.3 system-ui, sans-serif; outline: 3px solid #f0f6fc; outline-offset: 3px; opacity: 0; transition: opacity .35s; }
    .ct-rv:is([data-step="1"], [data-step="2"]) .ct-rv-launch { opacity: 1; }
    .ct-rv-dlg { position: absolute; inset: 0; display: grid; place-items: center; background: #010409b0; opacity: 0; transition: opacity .35s; }
    .ct-rv-dlg > div { display: grid; gap: 10px; width: 330px; padding: 16px; border: 2px solid #f0f6fc; border-radius: 8px; background: #0d1117; color: #f0f6fc; font: 400 16px/1.3 system-ui, sans-serif; }
    .ct-rv-dlg b { font-size: 21px; }
    .ct-rv-dlg span { padding: 7px 10px; border: 2px solid currentColor; border-radius: 6px; font-weight: 700; }
    .ct-rv-dlg span.f { outline: 3px solid var(--ac); outline-offset: 3px; color: var(--ac); }
    .ct-rv-dlg i { margin-left: 6px; padding: 0 5px; border: 1px solid; border-radius: 4px; font-style: normal; font-weight: 400; }
    .ct-rv[data-step="2"] .ct-rv-dlg { opacity: 1; }
    .ct-rv-toast { position: absolute; left: 50%; bottom: 16px; display: flex; gap: 10px; align-items: baseline; padding: 9px 16px; border: 1px solid var(--ac); border-radius: 999px; background: #151b23f0; color: #f0f6fc; font: 600 18px/1 var(--sans); white-space: nowrap; opacity: 0; transform: translate(-50%, 8px); transition: opacity .35s, transform .35s; }
    .ct-rv-toast small { color: #9198a1; font: 400 14px/1 var(--mono); }
    .ct-rv[data-step="5"] .ct-rv-toast { opacity: 1; transform: translate(-50%, 0); }
    .ct-rv-mid { display: grid; place-content: center; justify-items: center; }
    .ct-rv-mid span { display: none; justify-items: center; gap: 6px; font: 500 18px/1.2 var(--mono); color: var(--ac); text-align: center; }
    .ct-rv-mid b { font: 700 56px/1 var(--mono); }
    .ct-rv:is([data-step="3"], [data-step="4"]) .ct-rv-mid .go, .ct-rv[data-step="5"] .ct-rv-mid .back { display: grid; }
    .ct-rv-page { --pf: #161616; position: absolute; inset: 0; display: flex; flex-direction: column; padding: 12px 22px 0; background: #fff; color: var(--pf); font: 400 17px/1.45 system-ui, sans-serif; opacity: 0; transition: opacity .5s, background .6s, color .6s; }
    .ct-rv-bar { display: flex; gap: 10px; align-items: center; font-size: 14px; }
    .ct-rv-bar span { padding: 3px 8px; border: 2px solid currentColor; border-radius: 4px; font-weight: 600; }
    .ct-rv-bar em { margin-left: 8px; font-style: normal; }
    .ct-rv-bar .dk, .ct-rv:is([data-step="4"], [data-step="5"]) .ct-rv-bar .lt { display: none; }
    .ct-rv:is([data-step="4"], [data-step="5"]) .ct-rv-bar .dk { display: inline; }
    .ct-rv-bar i { font-style: normal; }
    .ct-rv-doc { flex: 1; min-height: 0; overflow: hidden; -webkit-mask-image: linear-gradient(#000 calc(100% - 72px), transparent); mask-image: linear-gradient(#000 calc(100% - 72px), transparent); margin-top: 10px; padding-left: 104px; font-size: 17px; transition: font-size .8s cubic-bezier(.2,.9,.2,1), padding .8s cubic-bezier(.2,.9,.2,1); }
    .ct-rv-blk { position: relative; margin-bottom: .4em; }
    .ct-rv-blk .tag { position: absolute; right: calc(100% + 14px); top: .25em; font: 500 13px/1.2 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: #59636e; white-space: nowrap; transition: opacity .4s; }
    .ct-rv-blk.rd .tag { color: #7d4e00; }
    .ct-rv-blk h4 { margin: 0; font: 700 1.6em/1.15 system-ui, sans-serif; }
    .ct-rv-blk h5 { margin: 0 0 .15em; font: 700 1.1em/1.2 system-ui, sans-serif; }
    .ct-rv-blk p { margin: 0 0 .25em; }
    .ct-rv-blk.rd p { padding-left: 10px; border-left: 4px solid #9a6700; }
    .ct-rv:not([data-step="0"], [data-step="1"], [data-step="2"]) .ct-rv-page { opacity: 1; }
    .ct-rv:is([data-step="4"], [data-step="5"]) .ct-rv-page { --pf: #fafafa; background: #111; }
    .ct-rv:is([data-step="4"], [data-step="5"]) .ct-rv-doc { padding-left: 0; font-size: 34px; }
    .ct-rv:is([data-step="4"], [data-step="5"]) .ct-rv-blk .tag { opacity: 0; }
    .ct-rv:is([data-step="4"], [data-step="5"]) .ct-rv-blk.rd p { border-left-color: var(--ac); }
    .ct-rv[data-step="5"] .ct-rv-scr.pg { opacity: .3; }
    .ct-rv-peak, .ct-rv-zoom { position: absolute; border-radius: 999px; font: 600 19px/1.3 var(--mono); opacity: 0; transition: opacity .4s; }
    .ct-rv-peak { left: 0; right: 0; bottom: 0; padding: 44px 20px 16px; border-radius: 0; background: linear-gradient(#11111100, #111 55%); color: var(--ac); text-align: center; }
    .ct-rv-zoom { top: 10px; right: 16px; padding: 4px 14px; background: var(--ac); color: #0d1117; }
    .ct-rv[data-step="4"] :is(.ct-rv-peak, .ct-rv-zoom) { opacity: 1; }
    .ct-rv-scr.pg::after { content: ""; position: absolute; right: 5px; top: 52px; width: 7px; height: 70px; border-radius: 4px; background: #8b949e; opacity: 0; transition: opacity .4s; }
    .ct-rv:is([data-step="4"], [data-step="5"]) .ct-rv-scr.pg::after { opacity: 1; }
    .ct-rv-keys { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 24px; margin-top: 14px; }
    .ct-rv-k { display: grid; gap: 6px; align-content: start; padding-top: 12px; border-top: 4px solid #30363d; transition: border-color .4s, opacity .45s, transform .45s; }
    .ct-rv-k > div { display: flex; gap: 10px; align-items: center; }
    .ct-rv-k kbd { font-size: 20px; padding: 1px 9px; }
    .ct-rv-k b { font: 700 26px/1.1 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; transition: color .4s; }
    .ct-rv-k p { margin: 0; font-size: 21px; line-height: 1.3; color: #c9d1d9; }
    :is([data-step="1"] [data-at="1"], [data-step="2"] [data-at="2"], [data-step="3"] [data-at="3"], [data-step="4"] [data-at="4"], [data-step="5"] [data-at="5"]).ct-rv-k { border-color: var(--ac); }
    :is([data-step="1"] [data-at="1"], [data-step="2"] [data-at="2"], [data-step="3"] [data-at="3"], [data-step="4"] [data-at="4"], [data-step="5"] [data-at="5"]).ct-rv-k b { color: var(--ac); }
    @media (prefers-reduced-motion: reduce) {
      .slide.active.ct-rv .ct-rv-stg .fig i { animation: none; }
      .ct-rv-scr, .ct-rv-launch, .ct-rv-dlg, .ct-rv-toast, .ct-rv-page, .ct-rv-doc, .ct-rv-blk .tag, .ct-rv-peak, .ct-rv-zoom, .ct-rv-scr.pg::after, .ct-rv-k { transition: none; }
    }
  `,
  build: ({ h, keys, head, em, at, steps }) => {
    // mock-ups of this very slide; the page text mirrors its Summary, Reading and Captions in slides.md
    const SUMMARY = "Tab, Enter, Enter turns any slide into a low vision reading page: its heading, summary, drawing in words and captions, in Light or Dark, rewrapping at any browser zoom. Back on stage, Q turns animations off.";
    const READING = "On the left, a miniature of this slide sits on the fixed stage; on the right, the same slide as its reading page.";
    const CAPS = [
      "Slides are made for the room, at the room's size. What about someone who needs the text twice as big, or still?",
      "Behind every slide sits a plain page: the same words, and the drawing told in a sentence.",
    ];
    const title = () => ["Every slide is also ", em("a page")];
    const stage = h(
      "div",
      { class: "ct-rv-scr" },
      h(
        "div",
        { class: "ct-rv-stg" },
        h("span", { class: "k" }, "Present · accessibility"),
        h("b", { class: "t" }, ...title()),
        h("i", { class: "ld" }),
        h("div", { class: "fig" }, h("i", {}), h("b", {}, "→"), h("i", {})),
        h("div", { class: "row" }, h("i", {}), h("i", {}), h("i", {}), h("i", {}), h("i", {}))
      ),
      h("span", { class: "ct-rv-launch" }, "Accessibility settings"),
      h(
        "div",
        { class: "ct-rv-dlg" },
        h("div", {}, h("b", {}, "Accessibility settings"), h("span", { class: "f" }, "Low vision reading view"), h("span", {}, "Disable animations ", h("i", {}, "Off")), h("span", {}, "Close"))
      ),
      h("div", { class: "ct-rv-toast" }, "Animations off", h("small", {}, "Q toggles"))
    );
    const blk = (tag, cls, ...kids) => h("div", { class: `ct-rv-blk ${cls}` }, h("span", { class: "tag" }, tag), ...kids);
    const page = h(
      "div",
      { class: "ct-rv-scr pg" },
      h(
        "div",
        { class: "ct-rv-page" },
        h("div", { class: "ct-rv-bar" }, h("span", {}, "Back to stage"), h("em", {}, "Color palette"), h("span", {}, h("i", { class: "lt" }, "Light"), h("i", { class: "dk" }, "Dark"), " ▾")),
        h(
          "div",
          { class: "ct-rv-doc" },
          blk("Heading", "", h("h4", {}, "Every slide is also a page")),
          blk("Summary", "", h("p", {}, SUMMARY)),
          blk("Reading", "rd", h("p", {}, READING)),
          blk("Captions", "", h("h5", {}, "Closed captions"), ...CAPS.map(c => h("p", {}, c)))
        )
      ),
      h("div", { class: "ct-rv-peak" }, "Twice the size: the lines rewrap, nothing is cut off"),
      h("div", { class: "ct-rv-zoom" }, "Zoom 200%")
    );
    const step = (n, ks, name, text) => at(n, h("div", { class: "ct-rv-k" }, h("div", {}, keys(...ks), h("b", {}, name)), h("p", {}, ...[].concat(text))));
    const el = h(
      "section",
      { class: "slide ct show ct-rv" },
      head("Present · accessibility", title(), "Three keys turn the stage into a page in your colours, size and pace."),
      h(
        "div",
        { class: "ct-rv-body" },
        h("div", { class: "ct-rv-lbl" }, "Stage · a fixed 16:9 picture"),
        h("div", { class: "ct-rv-lbl r" }, "Low vision reading view · a page"),
        h(
          "div",
          { class: "ct-rv-shot", role: "img", "aria-label": "A miniature of this slide on the fixed stage. Tab reveals an Accessibility settings button; Enter opens the settings with Low vision reading view focused." },
          stage
        ),
        h("div", { class: "ct-rv-mid", "aria-hidden": "true" }, h("span", { class: "go" }, h("b", {}, "→"), "Enter"), h("span", { class: "back" }, h("b", {}, "←"), "Back to stage")),
        h(
          "div",
          { class: "ct-rv-shot", role: "img", "aria-label": "The same slide as a reading page: Back to stage and Color palette controls, then its heading, summary, the drawing described in words, and closed captions. At the peak the page turns dark and doubles in size; the lines rewrap and nothing is cut off." },
          page
        ),
        h(
          "div",
          { class: "ct-rv-keys" },
          step(1, ["Tab"], "Settings", "A hidden Accessibility settings button appears"),
          step(2, ["Enter"], "Reading view", "Low vision reading view is already focused"),
          step(3, ["Enter"], "A page", "Heading, summary, the drawing in words, captions"),
          step(4, ["⌘/Ctrl", "+"], "Your size", "Light or Dark; browser zoom rewraps the text"),
          step(5, ["Q"], "Stillness", "Back on stage, animations off; both choices are remembered")
        )
      )
    );
    const st = steps(el, 5);
    return {
      id: "accessibility-reading-and-voice",
      group: "show",
      notes:
        "What: Tab, Enter, Enter opens Low vision reading view: a plain page with this slide's heading, summary, reading text (the drawing in words) and closed captions, in a Light or Dark palette, rewrapping at any browser zoom. Back to stage, Q (or Disable animations in Accessibility settings) turns animations off; the deck remembers both choices. The two screens are mock-ups of this slide.\nWhy: The stage is a fixed 16:9 picture scaled to the window; a page lets each viewer choose size, contrast and pace, and stillness serves anyone motion bothers. Kiosk voice reads the same captions aloud for those who would rather listen.\nWhen: Try Tab, Enter, Enter on this slide now, then Ctrl or ⌘ plus to zoom, Back to stage and Q. A link with ?view=reading opens the page directly.",
      el,
      enter: st.enter,
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
