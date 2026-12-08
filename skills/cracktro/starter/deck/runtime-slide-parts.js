// Runtime slide parts: head, card and keys draw a preview; data-lit lights each part with its line, onStep counts the steps
window.CracktroDeck.slide({
  id: "runtime-slide-parts",
  css: `
    /* The markup names the step (#runtime-slide-parts): code | preview built from runtime parts, lit line by line */
    .ct-rp-body { display: grid; grid-template-columns: 1.2fr 1fr; gap: 36px; align-items: start; min-height: 0; }
    .ct-rp-file { border: 1px solid #30363d; border-radius: 18px; background: #0d1117e8; overflow: hidden; }
    .ct-rp-tab { display: flex; justify-content: space-between; align-items: baseline; padding: 12px 20px; border-bottom: 1px solid #30363d; font: 500 20px/1.2 var(--mono); }
    .ct-rp-tab b { color: #f0f6fc; font-weight: 600; }
    .ct-rp-tab span { color: var(--ac); letter-spacing: .08em; text-transform: uppercase; font-size: 17px; }
    .ct-rp-code { margin: 0; padding: 14px 0 16px; font: 400 22px/1.55 var(--mono); color: #8b949e; }
    .ct-rp-ln { display: block; padding: 0 18px 0 calc(18px + 2ch); text-indent: -2ch; white-space: pre-wrap; border-left: 4px solid transparent; transition: color .4s, background .4s, border-color .4s; }
    .ct-rp-ln b { font-weight: 400; color: #c9d1d9; }
    .ct-rp-ln.cr-reveal-lit { color: #f0f6fc; background: color-mix(in srgb, var(--ac) 16%, transparent); border-left-color: var(--ac); }
    .ct-rp-ln.cr-reveal-lit b { color: var(--ac); font-weight: 600; }
    .ct-rp-win { display: grid; gap: 16px; padding: 22px 26px; border: 1px solid #3d444d; border-radius: 18px; background: #0d1117; }
    .ct-rp-part { padding: 8px; border-radius: 14px; transition: opacity .4s, box-shadow .4s; }
    .ct-rp-part.cr-reveal-lit { box-shadow: 0 0 0 3px var(--ac); }
    .ct-rp:is([data-step="1"], [data-step="2"], [data-step="3"]) .ct-rp-part:not(.cr-reveal-lit) { opacity: .35; }
    .ct-rp-win .kicker { font-size: 17px; }
    .ct-rp-win .cr-head { gap: 10px; }
    .ct-rp-win .cr-head h2 { font-size: 44px; }
    .ct-rp-win .cr-lede { font-size: 24px; }
    .ct-rp-win .cr-card { padding: 18px 24px; gap: 10px; }
    .ct-rp-win .cr-card h3 { font-size: 28px; }
    .ct-rp-win .cr-card p { font-size: 22px; }
    .ct-rp-count { justify-self: end; padding: 4px 14px; border: 1px solid #30363d; border-radius: 999px; font: 500 22px/1.3 var(--mono); color: #9198a1; transition: color .4s, border-color .4s; }
    .ct-rp-count.cr-reveal-lit { color: var(--ac); border-color: var(--ac); }
  `,
  build: ({ h, head, card, keys, em, steps }) => {
    const N = 4;
    // each code line and the preview part it builds carry the same data-lit steps; reveal toggles cr-reveal-lit on both
    const ln = (s, ...kids) => h("span", { class: "ct-rp-ln", "data-lit": s }, ...kids);
    const part = (s, ...kids) => h("div", { class: "ct-rp-part", "data-lit": s }, ...kids);
    const code = h(
      "div",
      { class: "ct-rp-file" },
      h("div", { class: "ct-rp-tab" }, h("b", {}, "deck/runtime-slide-parts.js"), h("span", {}, "runtime parts")),
      h(
        "pre",
        { class: "ct-rp-code" },
        ln("1", 'part("1", ', h("b", {}, 'head("Kicker", "A title", "A lede")'), "),"),
        ln("2", 'part("2", ', h("b", {}, 'card("Label", "A card", body)'), "),"),
        ln("3", 'part("3", ', h("b", {}, 'keys("Shift", "→")'), "),"),
        ln("", "// part(s, …) = a div with data-lit = s"),
        ln("4", "reveal(el, 4, {"),
        ln("4", "  ", h("b", {}, "onStep"), ": s => (count.textContent = `step ${s} of 4`),"),
        ln("4", "});")
      )
    );
    const count = h("div", { class: "ct-rp-count", "data-lit": "4", "aria-live": "polite" });
    const preview = h(
      "div",
      { class: "ct-rp-win" },
      part("1", head("Kicker", "A title", "A lede under it")),
      part("2", card("Label", "A card", h("p", {}, "Its body: any nodes."))),
      part("3", keys("Shift", "→")),
      count
    );
    const el = h(
      "section",
      { class: "slide ct build ct-rp" },
      head("Build · runtime parts", ["The markup names the step; ", em("the runtime lights it")], "Press → to light each part with the line that builds it."),
      h("div", { class: "ct-rp-body" }, code, preview)
    );
    const st = steps(el, N, { onStep: s => (count.textContent = `step ${s} of ${N}`) });
    return {
      id: "runtime-slide-parts",
      group: "build",
      notes:
        "What: A code listing beside the preview it builds. head, card and keys come from the runtime; each line and its part share a data-lit list, so reveal lights both on that step. The last step lights reveal's onStep, which has been updating the step counter all along.\nWhy: The step lives in the markup, so a slide needs no paint function to keep highlights and steps in sync, and every deck gets the same heading, card and key caps.\nWhen: Use head, card and keys for any slide's heading, cards and shortcuts; use data-lit for highlights tied to steps and onStep for anything else that follows the step.",
      el,
      enter(dir) {
        st.enter(CracktroDeck.reducedMotion() ? -1 : dir);
      },
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
