// Your talk replaces this tutorial; the engine stays: the live deck's band rows collapse into one blank slide,
// the prompt types in and titles it, and the engine side shows what a scaffold rerun refreshes (CSS in .ct-miy-*).
window.CracktroDeck.slide({
  id: "make-it-yours",
  css: `
    /* Your talk replaces this tutorial (#make-it-yours): live band tiles collapse into one blank slide; the engine side stays */
    .ct-miy { gap: 26px; padding-bottom: 60px; }
    .ct-miy h1 { font-size: 80px; max-width: 1700px; }
    .ct-miy-board { position: relative; display: grid; grid-template-columns: 1000px 520px; gap: 24px; text-align: left; }
    .ct-miy-talk, .ct-miy-stays { position: relative; height: 420px; border: 1px solid #3d444d; border-radius: 18px; background: #0d1117e8; }
    .ct-miy-lbl { position: absolute; left: 28px; top: 20px; font: 600 17px/1.2 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: #8b949e; }
    .ct-miy-lbl b { color: #e6edf3; font-weight: 600; }
    .ct-miy-lbl > span { transition: opacity .4s ease; }
    .ct-miy-lbl .now { position: absolute; left: 0; top: 0; white-space: nowrap; color: #8cf2a6; opacity: 0; }
    .ct-miy:not([data-step="0"]) .ct-miy-lbl .was { opacity: 0; }
    .ct-miy:not([data-step="0"]) .ct-miy-lbl .now { opacity: 1; }
    .ct-miy-field { position: absolute; left: 28px; top: 60px; width: 944px; height: 300px; }
    .ct-miy-row { position: absolute; left: 0; transform: translateY(-50%); font: 500 16px/1 var(--mono); letter-spacing: .06em; text-transform: uppercase; color: #8b949e; transition: opacity .4s ease; }
    .ct-miy-t { position: absolute; border: 1px solid #3d444d; border-radius: 5px; background: #21262d; transition: transform .7s cubic-bezier(.6,0,.3,1) calc(var(--k) * 12ms), opacity .5s ease calc(.2s + var(--k) * 12ms); }
    .ct-miy-t.hd { background: #30363d; }
    .ct-miy-t.me { border: 2px solid #e6edf3; }
    .ct-miy:not([data-step="0"]) .ct-miy-row { opacity: 0; }
    .ct-miy:not([data-step="0"]) .ct-miy-t { transform: translate(var(--dx), var(--dy)) scale(.2); opacity: 0; }
    .ct-miy-blank { position: absolute; left: 500px; top: 210px; width: 400px; height: 225px; display: grid; align-content: center; justify-items: center; gap: 12px;
      border: 2px solid #8cf2a6; border-radius: 12px; background: #0d1117; transform: translate(-50%, -50%) scale(.3); opacity: 0; transition: transform .6s cubic-bezier(.2,.9,.2,1) .5s, opacity .4s ease .5s; }
    .ct-miy-blank span { font: 500 15px/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: #8b949e; }
    .ct-miy-blank strong { font: 700 34px/1.1 var(--display); color: #5fed83; opacity: 0; transition: opacity .4s ease; }
    .ct-miy:not([data-step="0"]) .ct-miy-blank { transform: translate(-50%, -50%); opacity: 1; }
    .ct-miy[data-step="2"] .ct-miy-blank strong, .ct-miy[data-step="3"] .ct-miy-blank strong { opacity: 1; transition-delay: 1.5s; }
    .ct-miy-talk .ct-miy-note { position: absolute; left: 28px; right: 28px; bottom: 22px; text-align: center; }
    .ct-miy .ct-miy-note { margin: 0; max-width: none; font: 400 23px/1.35 var(--sans); color: #c9d1d9; }
    .ct-miy .ct-miy-note b { color: #e6edf3; font-weight: 600; }
    .ct-miy-stays { display: grid; align-content: start; gap: 12px; padding: 60px 28px 20px; }
    .ct-miy-keep { display: grid; gap: 2px; padding: 10px 18px; border: 1px solid #30363d; border-radius: 12px; background: #161b22; }
    .ct-miy-keep code { font: 500 24px/1.2 var(--mono); color: #e6edf3; }
    .ct-miy-keep span { font: 400 20px/1.3 var(--sans); color: #8b949e; }
    .ct-miy-stays .ct-miy-note { margin-top: 4px; font-size: 21px; }
    .ct .ct-miy-prompt.cr-reveal-future { opacity: 0; transform: none; }
    .ct-miy-prompt { position: relative; width: 1544px; box-sizing: border-box; text-align: left; font-size: 27px; padding: 20px 28px; }
    .ct-miy-type { display: inline-block; }
    .ct-miy-prompt:is(.cr-reveal-current, .cr-reveal-previous) .ct-miy-type { animation: ct-miy-type 1.3s steps(var(--n), end) .15s both; }
    .ct-miy.snap .ct-miy-type, html.motion-off .ct-miy-type { animation: none !important; }
    .ct-miy.snap :is(.ct-miy-t, .ct-miy-blank, .ct-miy-blank strong, .ct-miy-row) { transition: none !important; }
    @keyframes ct-miy-type { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
    @media (prefers-reduced-motion: reduce) { .ct-miy-type { animation: none !important; } .ct-miy :is(.ct-miy-t, .ct-miy-blank, .ct-miy-blank strong, .ct-miy-row, .ct-miy-lbl > span) { transition: none; } }
  `,
  build: ({ h, letters, resetIndex, W, H, BANDS, at, steps }) => {
    resetIndex();
    const ID = "make-it-yours";
    const PROMPT = ["Use the cracktro skill to replace the tutorial with a talk about ", "<your topic>", "."];
    const field = h("div", { class: "ct-miy-field", "aria-hidden": "true" });
    const count = h("b", {}, "");
    const blank = h("div", { class: "ct-miy-blank", "aria-hidden": "true" }, h("span", {}, "Slide 1"), h("strong", {}, PROMPT[1]));
    const talk = h(
      "div",
      { class: "ct-miy-talk", role: "img" },
      h("div", { class: "ct-miy-lbl" }, h("span", { class: "was" }, "This tutorial · ", count), h("span", { class: "now" }, "Your talk · deck/ slides + slides.md")),
      field,
      blank,
      at(1, h("p", { class: "ct-miy-note" }, "Delete each slide with its slides.md section; keep one as a reference if you like."))
    );
    const keep = (name, text) => h("div", { class: "ct-miy-keep" }, h("code", {}, name), h("span", {}, text));
    const stays = h(
      "div",
      { class: "ct-miy-stays" },
      h("div", { class: "ct-miy-lbl" }, "Stays"),
      keep("runtime.js", "keys, map, kiosk, voice"),
      keep("SKINS · THEME", "in deck.js, beside the slide files"),
      keep("cracktro skill", "writes your next slide"),
      at(3, h("p", { class: "ct-miy-note" }, h("b", {}, "↻ Rerun the scaffold:"), " runtime.js refreshes; deck.js and slides.md are never overwritten."))
    );
    const prompt = at(2, h("pre", { class: "ct-code ct-miy-prompt" }, h("span", { class: "ct-miy-type", "--n": PROMPT.join("").length }, PROMPT[0], h("b", {}, PROMPT[1]), PROMPT[2])));
    const el = h(
      "section",
      { class: "slide ct ct-title home ct-miy" },
      h("div", { class: "kicker" }, "Your turn"),
      h("h1", {}, letters("Your talk replaces this tutorial;", "l-grad"), h("br"), letters("the engine stays", "l-grad")),
      h("div", { class: "ct-miy-board" }, talk, stays),
      prompt
    );
    let n = 0;
    const aria = () =>
      [
        `A miniature of this tutorial: ${n} slides, one row per band, one tile per slide; this closing slide is outlined. Beside it, what stays: runtime.js, the SKINS and THEME data in deck.js, and the cracktro skill.`,
        "The tutorial's tiles collapse into one blank slide while runtime.js, SKINS, THEME and the skill stay. Delete each slide with its slides.md section; keep one as a reference if you like.",
        "Peak: the prompt types in, Use the cracktro skill to replace the tutorial with a talk about your topic, and the blank slide takes your topic as its title.",
        "Release: rerunning the scaffold refreshes runtime.js and never overwrites deck.js or slides.md, so your talk stays while the engine updates.",
      ][Number(el.dataset.step)];
    // Built on first entry from the running deck, so the rows follow whatever bands and slides this deck has.
    const build = () => {
      const deck = window.CracktroDeck.deck?.();
      if (!deck || field.childElementCount) return;
      const list = deck.list();
      const rows = [];
      for (const s of list) (rows.at(-1)?.group === s.group ? rows.at(-1).items : (rows.push({ group: s.group, items: [] }), rows.at(-1).items)).push(s);
      const cols = Math.max(...rows.map(r => r.items.length));
      const L = 250,
        W = 1000 - 56 - L,
        H = 300;
      const tw = Math.min(54, Math.floor(W / cols) - 8),
        rh = Math.min(50, Math.floor(H / rows.length));
      const th = Math.min(Math.round(tw * 0.5625), rh - 12);
      let k = 0;
      rows.forEach((r, y) => {
        field.append(h("span", { class: "ct-miy-row", style: { top: `${y * rh + rh / 2}px` } }, BANDS[r.group]?.[0] ?? r.group[0].toUpperCase() + r.group.slice(1)));
        r.items.forEach((s, x) => {
          const cx = L + x * (tw + 8) + tw / 2,
            cy = y * rh + rh / 2;
          field.append(h("i", { class: `ct-miy-t${s.header ? " hd" : ""}${s.id === ID ? " me" : ""}`, style: { left: `${cx - tw / 2}px`, top: `${cy - th / 2}px`, width: `${tw}px`, height: `${th}px`, "--dx": `${(W + L) / 2 - cx}px`, "--dy": `${H / 2 - cy}px`, "--k": k++ } }));
        });
      });
      n = list.length;
      count.textContent = `${n} slides in deck/ + slides.md`;
    };
    const st = steps(el, 3);
    const paint = () => talk.setAttribute("aria-label", aria());
    paint();
    return {
      id: "make-it-yours",
      group: "finale",
      notes:
        "What: The hand-off. A miniature of this tutorial, read live from the deck, collapses into one blank slide while runtime.js, the skins and themes, and the skill stay; the prompt then types in and titles that slide.\nWhy: The tutorial is scaffolding: the engine, skins and skill stay, and only the content is yours to write. The scaffold writes deck.js, deck/ and slides.md only when they are missing, so rerunning it updates the engine without touching your talk.\nWhen: Keep a slide or two as a reference, delete the rest (their deck/<id>.js files and script tags) together with their slide list sections, and ask the skill for your first real slide with the prompt on screen.",
      el,
      enter(dir) {
        build();
        el.classList.toggle("snap", true);
        st.enter(dir);
        paint();
      },
      tick: build,
      steps: st.steps,
      onNext() {
        el.classList.toggle("snap", false);
        const moved = st.onNext();
        paint();
        return moved;
      },
      onPrev() {
        el.classList.toggle("snap", false);
        const moved = st.onPrev();
        paint();
        return moved;
      },
    };
  },
});
