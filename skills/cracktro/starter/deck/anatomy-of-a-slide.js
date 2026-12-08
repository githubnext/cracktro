// Every slide is two halves: deck/<id>.js draws it, slides.md describes it; a rename changes both and keeps the id
window.CracktroDeck.slide({
  id: "anatomy-of-a-slide",
  css: `
    /* Every slide is two halves (#anatomy-of-a-slide): deck/<id>.js | this slide on stage | slides.md, lit field by field */
    .ct-an-body { display: grid; grid-template-columns: 1fr 400px 1fr; gap: 22px 30px; align-items: start; min-height: 0; }
    .ct-an-file { border: 1px solid #30363d; border-radius: 18px; background: #0d1117e8; overflow: hidden; }
    .ct-an-tab { display: flex; justify-content: space-between; align-items: baseline; padding: 12px 20px; border-bottom: 1px solid #30363d; font: 500 20px/1.2 var(--mono); }
    .ct-an-tab b { color: #f0f6fc; font-weight: 600; }
    .ct-an-tab span { color: var(--ac); letter-spacing: .08em; text-transform: uppercase; font-size: 17px; }
    .ct-an-code { margin: 0; padding: 12px 0 14px; font: 400 20px/1.5 var(--mono); color: #8b949e; }
    .ct-an-ln { display: block; padding: 0 16px 0 calc(16px + 2ch); text-indent: -2ch; white-space: pre-wrap; border-left: 4px solid transparent; transition: color .4s, background .4s, border-color .4s; }
    .ct-an-ln b { font-weight: 400; color: inherit; }
    .ct-an-ln.hl { color: #f0f6fc; background: color-mix(in srgb, var(--ac) 16%, transparent); border-left-color: var(--ac); }
    .ct-an-ln.hl b, .ct-an-ln b.hl { color: var(--ac); font-weight: 600; }
    .ct-an[data-step="4"] .ct-an-ln { color: #c9d1d9; }
    .ct-an-t .n, .ct-an:is([data-step="3"], [data-step="4"]) .ct-an-t .o { display: none; }
    .ct-an:is([data-step="3"], [data-step="4"]) .ct-an-t .n { display: inline; }
    .ct-an[data-step="3"] .ct-an-t .n { color: var(--ac); }
    .ct-an-stage { display: grid; gap: 8px; }
    .ct-an-win { border: 1px solid #3d444d; border-radius: 14px; background: #0d1117; overflow: hidden; }
    .ct-an-p { border-radius: 8px; transition: box-shadow .4s, color .4s, opacity .4s; }
    .ct-an-p.hl { box-shadow: 0 0 0 3px var(--ac); }
    .ct-an-url { display: flex; justify-content: space-between; gap: 10px; margin: 6px; padding: 5px 10px; background: #151b23; font: 400 18px/1.3 var(--mono); color: #8b949e; }
    .ct-an-url em { font-style: normal; color: var(--ac); opacity: 0; }
    .ct-an-url.hl { color: #f0f6fc; }
    .ct-an-url.hl em, .ct-an[data-step="4"] .ct-an-url em { opacity: 1; }
    .ct-an-scr { aspect-ratio: 16 / 9; display: grid; align-content: start; gap: 10px; padding: 14px 20px; border-top: 1px solid #30363d;
      background: linear-gradient(160deg, color-mix(in srgb, var(--ac) 14%, #0d1117), #0d1117 70%); }
    .ct-an-kick { justify-self: start; padding: 2px 8px; font: 500 15px/1.3 var(--mono); color: #9198a1; }
    .ct-an-h { padding: 2px 8px; font: 700 26px/1.15 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; }
    .ct-an-bars { display: grid; gap: 7px; padding: 6px 8px; }
    .ct-an-bars i { height: 9px; border-radius: 5px; background: #3d444d; }
    .ct-an-bars i:nth-child(2) { width: 80%; } .ct-an-bars i:nth-child(3) { width: 55%; }
    .ct-an-dots { justify-self: end; display: flex; gap: 7px; padding: 5px 8px; }
    .ct-an-dots i { width: 11px; height: 11px; border-radius: 50%; background: #3d444d; }
    .ct-an-dots i.on { background: var(--ac); }
    .ct-an-strip { display: grid; grid-template-columns: auto 1fr; gap: 12px; align-items: center; padding: 6px 12px; border: 1px solid #30363d; background: #151b23; font-size: 21px; color: #9198a1; }
    .ct-an-strip > span:last-child { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ct-an-strip.hl { color: #f0f6fc; }
    .ct-an-strip kbd { font-size: 18px; padding: 1px 9px; }
    .ct-an-commit { grid-column: 1 / -1; display: flex; gap: 24px; align-items: center; padding: 14px 26px; border: 2px dashed var(--ac); border-radius: 16px; font-size: 28px; color: #c9d1d9; }
    .ct-an-commit code { padding: 2px 12px; border-radius: 8px; background: color-mix(in srgb, var(--ac) 22%, transparent); font-size: 24px; }
    .ct-an-commit b { margin-left: auto; color: #f0f6fc; font-weight: 600; }
  `,
  build: ({ h, kbd, keys, head, em, at, steps }) => {
    const ID = "anatomy-of-a-slide";
    const title = () => h("span", { class: "ct-an-t" }, h("span", { class: "o" }, "Anatomy of a slide"), h("span", { class: "n" }, "Every slide is two halves, changed together"));
    // source lines and stage parts, each highlighted on the steps listed in its data-s
    const parts = [];
    const lit = node => (parts.push(node), node);
    const ln = (s, ...kids) => lit(h("span", { class: "ct-an-ln", "data-s": s }, ...kids));
    const part = (s, cls, ...kids) => lit(h("div", { class: `ct-an-p ${cls}`, "data-s": s }, ...kids));
    const file = (name, role, ...lines) => h("div", { class: "ct-an-file" }, h("div", { class: "ct-an-tab" }, h("b", {}, name), h("span", {}, role)), h("pre", { class: "ct-an-code" }, ...lines));
    const deckFile = at(
      1,
      file(
        `deck/${ID}.js`,
        "draws it",
        ln("", "return {"),
        ln("3", "  id: ", h("b", {}, `"${ID}"`), ","),
        ln("1", "  group: ", h("b", {}, '"build"'), ","),
        ln("1", "  notes: ", h("b", {}, '"What: … Why: … When: …"'), ","),
        ln("1 3", '  el: h("section", …, h("h2", {},'),
        ln("1 3", '    "', title(), '")),'),
        ln("1", "  onNext() {…}, onPrev() {…},"),
        ln("", "};")
      )
    );
    const listFile = at(
      2,
      file(
        "slides.md",
        "describes it",
        ln("2 3", "### ", title(), " ", lit(h("b", { "data-s": "3", class: "ct-an-p" }, `{#${ID}}`))),
        ln("", "#### Summary"),
        ln("2", "One sentence: the takeaway."),
        ln("", "#### Keywords"),
        ln("2", "slide object, stable id, rename"),
        ln("", "#### Captions"),
        ln("2", "- What does it touch?")
      )
    );
    const stage = h(
      "div",
      { class: "ct-an-stage", role: "img", "aria-label": `This slide on stage: its link #${ID}, its band, heading and steps, plus speaker notes, search and captions.` },
      h(
        "div",
        { class: "ct-an-win" },
        part("3", "ct-an-url", h("span", {}, `talk/#${ID}`), h("em", {}, "kept")),
        h(
          "div",
          { class: "ct-an-scr" },
          part("1", "ct-an-kick", "Build · slides"),
          part("1 2 3", "ct-an-h", title()),
          part("1", "ct-an-bars", h("i", {}), h("i", {}), h("i", {})),
          part("1", "ct-an-dots", h("i", { class: "on" }), h("i", {}), h("i", {}), h("i", {}))
        )
      ),
      part("1", "ct-an-strip", kbd("N"), h("span", {}, "What · Why · When")),
      part("2", "ct-an-strip", kbd("/"), h("span", {}, "slide object → found")),
      part("2", "ct-an-strip", keys("C", "V"), h("span", {}, "“What does it touch?”"))
    );
    const el = h(
      "section",
      { class: "slide ct build ct-an" },
      head("Build · slides", ["Every slide is two halves, ", em("changed together")], "Press → to wire each half to the parts of this slide it powers."),
      h(
        "div",
        { class: "ct-an-body" },
        deckFile,
        stage,
        listFile,
        at(4, h("div", { class: "ct-an-commit" }, h("code", {}, "1 commit"), h("span", {}, "deck/<id>.js + slides.md"), h("b", {}, `the id stays, so #${ID} still opens it`)))
      )
    );
    const st = steps(el, 4);
    const paint = () => {
      const step = el.dataset.step;
      parts.forEach(p => p.classList.toggle("hl", p.getAttribute("data-s").split(" ").includes(step)));
    };
    paint();
    return {
      id: "anatomy-of-a-slide",
      group: "build",
      notes:
        "What: This slide on stage between its two halves: the deck/<id>.js file that draws it and its slides.md section that search, captions and voice read. Each step lights one half's fields and the parts of the slide they power; the peak renames the slide in both halves while its id and link stay put.\nWhy: The slide list is what agents, search and captions read; changing both halves in one commit keeps links, search and voice honest. This slide was renamed from \"Anatomy of a slide\" exactly this way.\nWhen: Every time you add, move, rename or reword a slide; keep the id when the heading changes.",
      el,
      enter(dir) {
        st.enter(CracktroDeck.reducedMotion() ? -1 : dir);
        paint();
      },
      steps: st.steps,
      onNext() {
        const moved = st.onNext();
        paint();
        return moved;
      },
      onPrev() {
        const moved = st.onPrev();
        paint();
        return moved;
      },
    };
  },
});
