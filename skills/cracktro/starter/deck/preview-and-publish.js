// Preview and publish: the deck folder's path stays put while only the address in front of it changes
window.CracktroDeck.slide({
  id: "preview-and-publish",
  css: `
    /* Preview and publish: layout keys → scaffolded folder → preview address that morphs into the live one */
    .ct-pp { display: grid; grid-template-columns: 660px minmax(0, 1fr); gap: 0 56px; align-items: start; }
    .ct-pp [data-step] { --cr-tween: opacity .45s ease, transform .45s cubic-bezier(.2,.9,.2,1), visibility 0s linear 0s; }
    .ct-pp .cr-reveal-item.cr-reveal-future { opacity: 0; visibility: hidden; transform: translateY(12px); --cr-tween: opacity .3s ease, transform .3s ease, visibility 0s linear .3s; }
    .ct-pp-col { display: grid; gap: 26px; align-content: start; }
    .ct-pp-box { padding: 20px 26px 22px; border: 1px solid #3d444d; border-radius: 18px; background: #0d1117e8; display: grid; gap: 6px; }
    .ct-pp-name { display: flex; gap: 18px; align-items: baseline; margin-bottom: 6px; }
    .ct-pp-name code { font: 500 24px/1.2 var(--mono); color: #f0f6fc; }
    .ct-pp-name span { font: 500 16px/1.2 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: #9198a1; }
    .ct-pp-key, .ct-pp-ln { padding: 2px 12px; border-radius: 8px; font: 400 21px/1.55 var(--mono); color: #9198a1; white-space: nowrap; --cr-tween: background .4s, color .4s; }
    .ct-pp-ln { font-size: 19px; }
    .ct-pp-key b, .ct-pp-ln b { font-weight: 600; color: #c9d1d9; --cr-tween: color .4s; }
    .ct-pp-seg { --cr-tween: color .4s; }
    :is([data-step="2"], [data-step="3"], [data-step="4"]) .ct-pp-seg { color: var(--ac); }
    :is([data-step="1"] [data-k~="1"], [data-step="2"] [data-k~="2"], [data-step="3"] [data-k~="3"], [data-step="4"] [data-k~="4"]) {
      background: color-mix(in srgb, var(--ac) 20%, transparent); color: #f0f6fc; }
    :is([data-step="1"] [data-k~="1"], [data-step="2"] [data-k~="2"], [data-step="3"] [data-k~="3"], [data-step="4"] [data-k~="4"]) b { color: var(--ac); }
    .ct-pp-run { padding: 0 12px 6px; font: 400 20px/1.4 var(--mono); color: #9198a1; }
    .ct-pp-ln { display: grid; grid-template-columns: 1fr auto; gap: 16px; align-items: baseline; }
    .ct-pp .cr-reveal-future .ct-pp-ln { animation: none !important; }
    .ct-pp-ln i { font: 500 15px/1.4 var(--mono); font-style: normal; letter-spacing: .08em; text-transform: uppercase; color: #9198a1; }
    .ct-pp-ln s { text-decoration: none; display: none; }
    [data-step="4"] .ct-pp-ln s { display: inline; }
    [data-step="4"] .ct-pp-ln i.ct-pp-tag { display: none; }
    .ct-pp-ln s.keep { color: #c9d1d9; }
    .ct-pp-ln s.new { color: var(--ac); }
    .ct-pp-win { padding: 26px 28px 28px; border: 1px solid #3d444d; border-radius: 22px; background: #151b23e0; display: grid; gap: 0; }
    .ct-pp-bar { display: flex; align-items: center; padding: 14px 18px 14px 28px; border-radius: 999px; background: #010409; border: 1px solid #3d444d;
      font: 400 36px/1.2 var(--mono); color: #e6edf3; white-space: nowrap; }
    .ct-pp-o, .ct-pp-p { position: relative; display: inline-flex; }
    .ct-pp-mo > span { display: inline-block; overflow: hidden; vertical-align: bottom; --cr-tween: max-width .8s cubic-bezier(.6,0,.2,1), opacity .5s ease; }
    .ct-pp-mo > .pre { max-width: 15ch; color: #9198a1; }
    .ct-pp-mo > .live { max-width: 0; opacity: 0; color: #9198a1; }
    :is([data-step="3"], [data-step="4"]) .ct-pp-mo > .pre { max-width: 0; opacity: 0; }
    :is([data-step="3"], [data-step="4"]) .ct-pp-mo > .live { max-width: 21ch; opacity: 1; }
    .ct-pp-p { color: var(--ac); font-weight: 600; }
    .ct-pp-lab { position: absolute; left: 0; right: 0; top: calc(100% + 18px); padding-top: 10px; border: 2px solid #3d444d; border-bottom: 0; height: 0;
      font: 500 17px/1.3 var(--mono); letter-spacing: .06em; text-transform: uppercase; color: #9198a1; white-space: nowrap; }
    .ct-pp-lab > span { position: absolute; left: 0; top: 12px; --cr-tween: opacity .5s ease; }
    .ct-pp-p .ct-pp-lab { border-color: var(--ac); color: var(--ac); }
    .ct-pp-o .ct-pp-lab .live, [data-step="2"] .ct-pp-o .ct-pp-lab .live { opacity: 0; }
    :is([data-step="3"], [data-step="4"]) .ct-pp-o .ct-pp-lab .pre { opacity: 0; }
    :is([data-step="3"], [data-step="4"]) .ct-pp-o .ct-pp-lab .live { opacity: 1; }
    .ct-pp-bar em { display: grid; justify-items: center; margin-left: auto; padding: 4px 14px; border-radius: 999px; background: color-mix(in srgb, var(--ac) 22%, transparent);
      color: var(--ac); font: 600 18px/1.4 var(--mono); font-style: normal; letter-spacing: .08em; text-transform: uppercase; }
    .ct-pp-bar em span, .ct-pp-body > div { grid-area: 1 / 1; --cr-tween: opacity .5s ease; }
    .ct-pp-bar em .live, .ct-pp-body .live { opacity: 0; }
    :is([data-step="3"], [data-step="4"]) :is(.ct-pp-bar em, .ct-pp-body) .pre { opacity: 0; }
    :is([data-step="3"], [data-step="4"]) :is(.ct-pp-bar em, .ct-pp-body) .live { opacity: 1; }
    [data-step="3"] .ct-pp-win { border-color: var(--ac); box-shadow: 0 0 0 2px var(--ac), 0 18px 60px #000a; }
    .ct-pp-body { display: grid; margin-top: 92px; }
    .ct-pp-body > div { display: grid; gap: 14px; align-content: start; }
    .ct-pp-cmd { margin: 0; padding: 12px 18px; border-radius: 12px; background: #010409; border: 1px solid #30363d; font: 400 21px/1.45 var(--mono); color: #c9d1d9; white-space: pre; }
    .ct-pp-cmd b { font-weight: 500; color: var(--ac); }
    .ct-pp-body p { margin: 0; font-size: 26px; line-height: 1.35; color: #c9d1d9; }
    .ct-pp-body p b, .ct-pp-loop b { font-weight: 600; color: #f0f6fc; }
    .ct-pp-loop { margin: 0; padding: 0 6px; font-size: 26px; line-height: 1.35; color: #c9d1d9; }
    .ct-pp-loop::before { content: "↻ "; color: var(--ac); font-weight: 700; }
    .ct-pp-preview { position: absolute; left: 27.5%; top: 32%; width: 45%; height: 35%; opacity: 0; pointer-events: none; }
    .ct-pp-preview text { fill: #f0f6fc; font: 600 26px var(--mono); }
    @media (prefers-reduced-motion: reduce) {
      .ct-pp .ct-pp-ln { animation: none !important; }
      .ct-pp [data-step], .ct-pp .cr-reveal-item.cr-reveal-future, .ct-pp-mo > span, .ct-pp-lab > span, .ct-pp-bar em span, .ct-pp-body > div { --cr-tween: none; transform: none; }
    }
  `,
  build: ({ h, s, head, em, at, steps, preview }) => {
    // data-k lists the steps at which a line lights: 1 scaffold, 2 preview, 3 publish, 4 engine update.
    const seg = t => h("span", { class: "ct-pp-seg" }, t);
    const key = (k, on, ...value) => h("div", { class: "ct-pp-key", "data-k": on }, h("b", {}, `${k}:`), " ", ...value);
    const ln = (depth, on, file, tag, after) =>
      h("div", { class: "ct-pp-ln ct-mark-enter", "data-cr-chart-mark": "", "data-k": on, style: `--ct-delay: ${depth * 100}ms` },
        h("span", {}, ...[].concat(file)), h("span", {}, h("i", { class: "ct-pp-tag" }, tag), after || null));
    const two = (cls, pre, live) => h("span", { class: cls }, h("span", { class: "pre" }, pre), h("span", { class: "live" }, live));
    const el = h(
      "section",
      { class: "slide ct build" },
      head("Build · ship", ["You preview ", em("the folder"), " that goes live"], "No build step: one layout file names the folder, and only the address changes."),
      h(
        "div",
        { class: "ct-pp" },
        h(
          "div",
          { class: "ct-pp-col" },
          h(
            "div",
            { class: "ct-pp-box" },
            h("div", { class: "ct-pp-name" }, h("code", {}, ".github/cracktro.md"), h("span", {}, "excerpt · example paths")),
            key("deck", "1", "docs/public/", seg("cracktro")),
            key("serve", "2", "docs/public"),
            key("url", "3", "https://OWNER.github.io/REPO/", seg("cracktro/"))
          ),
          at(
            1,
            h(
              "div",
              { class: "ct-pp-box", "data-cr-chart": "tree" },
              h("div", { class: "ct-pp-run" }, "$ node scaffold.mjs"),
              ln(0, "2", h("b", {}, "docs/public/"), "serve"),
              ln(1, "1", ["└ ", h("b", {}, seg("cracktro/"))], "deck"),
              ln(2, "", "  ├ index.html · deck.js · deck/ · slides/", "talk", h("s", { class: "keep" }, "✓ kept")),
              ln(2, "4", "  └ runtime.js · pdf.js · fonts/", "engine", h("s", { class: "new" }, "↻ recopied"))
            )
          )
        ),
        h(
          "div",
          { class: "ct-pp-col" },
          at(
            2,
            h(
              "div",
              { class: "ct-pp-win" },
              h(
                "div",
                { class: "ct-pp-bar" },
                h("span", { class: "ct-pp-o" }, two("ct-pp-mo", "127.0.0.1:4329/", "OWNER.github.io/REPO/"), h("span", { class: "ct-pp-lab" }, h("span", { class: "pre" }, "serve root"), h("span", { class: "live" }, "published base"))),
                h("span", { class: "ct-pp-p" }, "cracktro/", h("span", { class: "ct-pp-lab" }, h("span", {}, "same folder"))),
                h("em", {}, h("span", { class: "pre" }, "no build"), h("span", { class: "live" }, "live"))
              ),
              h(
                "div",
                { class: "ct-pp-body" },
                h(
                  "div",
                  { class: "pre" },
                  h("pre", { class: "ct-pp-cmd" }, "$ node ", h("b", {}, "<skill-dir>/serve.mjs")),
                  h("p", {}, "Run from the repository root and open the printed URL.")
                ),
                h(
                  "div",
                  { class: "live" },
                  h("p", {}, "Your docs deploy publishes ", h("b", {}, "docs/public"), ", deck inside: the same files, no deck build."),
                  h("p", {}, "The layout's ", h("b", {}, "Before publishing"), " steps check trigger paths, canonical and Open Graph links.")
                )
              )
            )
          ),
          at(4, h("p", { class: "ct-pp-loop" }, h("b", {}, "Engine update?"), " Rerun the scaffold: it recopies the engine and never overwrites a talk file."))
        )
      )
    );
    el.append(preview(s("svg", {
      class: "ct-pp-preview", viewBox: "0 0 620 270",
      role: "img", "aria-label": "The same deck folder moves from local preview to the published site.",
    },
      s("g", { fill: "#151b23", stroke: "#9198a1", "stroke-width": 4 },
        s("rect", { x: 10, y: 30, width: 240, height: 190, rx: 18 }),
        s("rect", { x: 370, y: 30, width: 240, height: 190, rx: 18 })
      ),
      s("path", { d: "M10 73h240M370 73h240", fill: "none", stroke: "#9198a1", "stroke-width": 4 }),
      s("g", { fill: "none", stroke: "var(--ac)", "stroke-width": 7, "stroke-linecap": "round", "stroke-linejoin": "round" },
        s("path", { d: "M65 120h48l12 12h70v55H65z M425 120h48l12 12h70v55H425z" }),
        s("path", { d: "M275 135h70m-20-20 20 20-20 20" })
      ),
      s("text", { x: 130, y: 258, "text-anchor": "middle" }, "PREVIEW"),
      s("text", { x: 490, y: 258, "text-anchor": "middle" }, "PUBLISHED")
    ), "visual", [.04, .35, .92, .6]));
    const st = steps(el, 4);
    return {
      id: "preview-and-publish",
      group: "build",
      notes:
        "What: The layout file .github/cracktro.md names the deck folder (deck) and the folder serve.mjs serves (serve); scaffold.mjs writes the deck there, serve.mjs previews it at /cracktro/ with no build, and the published url keeps the same /cracktro/ path behind a different origin. The paths are example values.\nWhy: The deck is static files inside a folder your docs site already publishes, so what you preview is what ships; the layout records the paths once instead of guessing them per repository.\nWhen: Follow the layout's Before publishing steps for each change; for an engine update, rerun the scaffold: it recopies runtime.js, pdf.js and fonts/ and writes talk files (index.html, deck.js, deck/, slides/, slides.md) only when they are missing.",
      el,
      enter: st.enter,
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
