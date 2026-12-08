// Preview and publish: one layout file wires the same static files through scaffold, preview and publish
window.CracktroDeck.slide({
  id: "preview-and-publish",
  css: `
    /* Preview and publish: layout keys wired down into scaffold → preview → publish, then the loop back */
    .ct-pp { display: grid; gap: 34px; align-content: start; }
    .ct-pp-file, .ct-pp-run { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 64px; }
    .ct-pp-file { gap: 12px 64px; padding: 18px 0 20px; border: 1px solid #3d444d; border-radius: 18px; background: #0d1117e8; }
    .ct-pp-name { grid-column: 1 / -1; display: flex; gap: 22px; align-items: baseline; padding: 0 26px; }
    .ct-pp-keys { padding: 0 10px; }
    .ct-pp-name code { font: 500 24px/1.2 var(--mono); color: #f0f6fc; }
    .ct-pp-name span { font: 500 18px/1.2 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: #9198a1; }
    .ct-pp-keys { display: grid; gap: 6px; align-content: start; }
    .ct-pp-key { padding: 4px 12px; border-radius: 8px; font: 400 17px/1.5 var(--mono); color: #9198a1; white-space: nowrap; transition: background .4s, color .4s; }
    .ct-pp-key b { font-weight: 600; color: #c9d1d9; }
    :is([data-step="1"] .ct-pp-key[data-k~="1"], [data-step="2"] .ct-pp-key[data-k~="2"], [data-step="3"] .ct-pp-key[data-k~="3"], [data-step="4"] .ct-pp-key[data-k~="4"]) {
      background: color-mix(in srgb, var(--ac) 22%, transparent); color: #f0f6fc; }
    :is([data-step="1"] .ct-pp-key[data-k~="1"], [data-step="2"] .ct-pp-key[data-k~="2"], [data-step="3"] .ct-pp-key[data-k~="3"], [data-step="4"] .ct-pp-key[data-k~="4"]) b { color: var(--ac); }
    .ct-pp-st { position: relative; gap: 10px; padding: 20px 26px 22px; }
    .ct-pp-st::before { content: ""; position: absolute; left: 50%; top: -35px; height: 34px; border-left: 3px dashed #3d444d; }
    .ct-pp-st.on::before { border-color: var(--ac); }
    .ct-pp-st:not(:last-child)::after { content: "→"; position: absolute; right: -50px; top: 50%; transform: translateY(-50%); font: 700 36px/1 var(--mono); color: var(--ac); }
    .ct-pp-st h3 { font-size: 36px; }
    .ct-pp-st p { font-size: 24px; line-height: 1.3; }
    .ct-pp-st p b { font-weight: 600; color: var(--ac); }
    .ct-pp-cmd { margin: 0; padding: 10px 16px; border-radius: 10px; background: #010409; border: 1px solid #30363d; font: 400 20px/1.45 var(--mono); color: #c9d1d9; white-space: pre; }
    .ct-pp-cmd b { font-weight: 500; color: var(--ac); }
    .ct-pp-bar { display: flex; gap: 10px; align-items: center; padding: 8px 12px 8px 18px; border-radius: 999px; background: #010409; border: 1px solid #3d444d; font: 400 18px/1.3 var(--mono); color: #e6edf3; white-space: nowrap; }
    .ct-pp-bar em { margin-left: auto; padding: 2px 10px; white-space: nowrap; border-radius: 999px; background: color-mix(in srgb, var(--ac) 22%, transparent); color: var(--ac); font: 600 16px/1.4 var(--mono); font-style: normal; letter-spacing: .08em; text-transform: uppercase; }
    [data-step="3"] .ct-pp-st.peak { background: color-mix(in srgb, var(--ac) 12%, #151b23); box-shadow: 0 0 0 3px var(--ac), 0 18px 60px #000a; }
    .ct-pp-loop { position: relative; height: 62px; margin: -34px calc((100% - 128px) / 6) 0; border: 3px dashed var(--ac); border-top: 0; border-radius: 0 0 26px 26px; }
    .ct-pp-loop::before { content: "▲"; position: absolute; left: -14px; top: -4px; font: 700 22px/1 var(--mono); color: var(--ac); }
    .ct-pp-loop span { position: absolute; left: 0; right: 0; bottom: 10px; text-align: center; font-size: 26px; line-height: 1.2; color: #e6edf3; }
    .ct-pp-loop span b { color: var(--ac); font-weight: 600; }
  `,
  build: ({ h, head, em, at, steps }) => {
    // data-k lists the steps at which a layout key lights: the stage that reads it, and the loop back (4).
    const key = (k, value, on) => h("div", { class: "ct-pp-key", "data-k": on }, h("b", {}, `${k}:`), " ", value);
    const bar = (url, tag) => h("div", { class: "ct-pp-bar" }, h("span", {}, url), h("em", {}, tag));
    const stage = (n, cls, label, title, ...body) => at(n, h("div", { class: `ct-card ct-pp-st${cls}` }, h("div", { class: "ct-lbl" }, label), h("h3", {}, title), ...body));
    const el = h(
      "section",
      { class: "slide ct build" },
      head("Build · ship", ["One ", em("layout file"), " ships the deck"], "Static files, no build step: every stage reads its paths from this one file."),
      h(
        "div",
        { class: "ct-pp" },
        h(
          "div",
          { class: "ct-pp-file" },
          h("div", { class: "ct-pp-name" }, h("code", {}, ".github/cracktro.md"), h("span", {}, "written once by setup.md · example paths")),
          h("div", { class: "ct-pp-keys" }, key("deck", "docs/public/cracktro", "1 4"), key("slides", "docs/public/cracktro/slides.md", "1 4")),
          h("div", { class: "ct-pp-keys" }, key("serve", "docs/public", "2")),
          h("div", { class: "ct-pp-keys" }, key("url", "https://OWNER.github.io/REPO/cracktro/", "3"))
        ),
        h(
          "div",
          { class: "ct-pp-run" },
          stage(
            1,
            "",
            "1 · Scaffold",
            "Engine in, talk kept",
            h("pre", { class: "ct-pp-cmd" }, "node scaffold.mjs"),
            h("p", {}, h("b", {}, "↻ "), "runtime.js · fonts/"),
            h("p", {}, h("b", {}, "✓ "), "index.html · deck.js · slides.md")
          ),
          stage(
            2,
            "",
            "2 · Preview",
            "Serve the folder",
            bar("127.0.0.1:4329/cracktro/", "no build"),
            h("pre", { class: "ct-pp-cmd" }, "python3 -m http.server 4329\n  --directory ", h("b", {}, "docs/public"))
          ),
          stage(
            3,
            " peak",
            "3 · Publish",
            "Same files, live",
            bar("OWNER.github.io/REPO/cracktro/", "live"),
            h("p", {}, "The layout's ", h("b", {}, "Before publishing"), " steps"),
            h("p", {}, "Canonical + Open Graph → ", h("b", {}, "url")),
            h("p", {}, "PR: a 16:9 capture per changed slide")
          )
        ),
        at(4, h("div", { class: "ct-pp-loop" }, h("span", {}, h("b", {}, "Engine update?"), " Rerun the scaffold: runtime.js refreshes, your talk stays.")))
      )
    );
    const st = steps(el, 4);
    return {
      id: "preview-and-publish",
      group: "build",
      notes:
        "What: One layout file, .github/cracktro.md, wired into each stage of shipping: deck and slides tell the scaffold where to write, serve is the local preview root, url is the published address. The paths are example values.\nWhy: Every repository hosts docs differently, so the skill records the layout once instead of guessing; the deck is static files, so the preview needs no build, and the scaffold refreshes the engine without overwriting your talk.\nWhen: Rerun the scaffold to update the engine; follow the layout's Before publishing steps for each change, with a 16:9 capture of each changed slide in the pull request.",
      el,
      enter: st.enter,
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
