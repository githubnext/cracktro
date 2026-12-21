// The comparison helper keeps both states visible and uses the normal slide-step hooks to move focus.
window.CracktroDeck.slide({
  id: "runtime-slide-parts",
  css: `
    .ct-rp-body { display: grid; grid-template-columns: 1fr 1.15fr; gap: 36px; align-items: start; min-height: 0; }
    .ct-rp-file { border: 1px solid #30363d; border-radius: 18px; background: #0d1117e8; overflow: hidden; }
    .ct-rp-tab { padding: 14px 20px; border-bottom: 1px solid #30363d; font: 500 20px/1.2 var(--mono); color: var(--ac); text-transform: uppercase; }
    .ct-rp-code { margin: 0; padding: 18px 20px; font: 400 22px/1.7 var(--mono); color: #c9d1d9; white-space: pre-wrap; }
    .ct-rp-code b { color: var(--ac); font-weight: 600; }
    .ct-rp-compare .cr-compare { gap: 14px; }
    .ct-rp-compare .cr-compare-side { padding: 16px; border-color: #3d444d; border-radius: 16px; background: #0d1117; }
    .ct-rp-compare .cr-compare-side[aria-current="step"] { border-color: var(--ac); }
    .ct-rp-compare .cr-card { padding: 20px; gap: 10px; }
    .ct-rp-compare .cr-card h3 { font-size: 30px; }
    .ct-rp-compare .cr-card p { font-size: 22px; }
    .ct-rp-status { display: flex; justify-content: space-between; gap: 20px; margin-top: 16px; font: 500 20px/1.4 var(--mono); }
    .ct-rp-count { color: var(--ac); }
    .ct-rp-proof { margin: 0; color: #c9d1d9; }
  `,
  build: ({ h, head, card, em, compare }) => {
    const count = h("span", { class: "ct-rp-count" });
    const proof = h("p", { class: "ct-rp-proof" });
    const preview = h("div", { class: "ct-rp-compare" });
    const extra = "Benchmark: the same eight-row batch uses one shared weight read.";
    const comparison = compare(preview, {
      sides: [
        {
          id: "before",
          label: "Before",
          summary: "Each candidate row reads its own copy of the weights.",
          art: card("Kernel", "Eight reads", h("p", {}, "One weight read for every candidate row.")),
        },
        {
          id: "after",
          label: "After",
          summary: "One weight block is loaded once and reused by all eight candidate rows.",
          art: card("Kernel", "One shared block", h("p", {}, "All candidate rows reuse the loaded weights.")),
        },
      ],
      extra: [extra],
      onStep(step, total) {
        count.textContent = `beat ${step + 1} of ${total + 1}`;
        proof.textContent = step === total ? extra : "";
      },
    });
    const code = h("div", { class: "ct-rp-file" },
      h("div", { class: "ct-rp-tab" }, "deck/runtime-slide-parts.js"),
      h("pre", { class: "ct-rp-code" },
        'const comparison = ',
        h("b", {}, "CracktroDeck.compare"),
        '(target, {\n  sides: [before, after],\n  extra: ["Benchmark evidence"],\n  onStep: showDeckOwnedBeat,\n});'));
    const el = h("section", { class: "slide ct build ct-rp" },
      head("Build · compare", ["Keep both states; ", em("step the focus")], "Use → to focus each side, then reveal the deck-owned benchmark beat."),
      h("div", { class: "ct-rp-body" },
        code,
        h("div", {}, preview, h("div", { class: "ct-rp-status" }, count, proof))));
    return {
      id: "runtime-slide-parts",
      group: "build",
      notes:
        "What: CracktroDeck.compare keeps both labeled panels visible and uses the existing slide-step hooks to move focus. The optional trailing beat shows benchmark evidence without replacing either side.\nWhy: Readers can inspect both states together, including in stills and PDF export; the helper does not hide or animate the comparison art.\nWhen: Use compare when the audience must inspect two or more states at once. Use reveal or a staged layer/data-phase change when following one object through a sequential state change.",
      el,
      stepNav: true,
      ...comparison,
    };
  },
});
