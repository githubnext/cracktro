window.CracktroDeck.slide({
  id: "citation-software",
  css: `
    .ct-software-preview { position: absolute; left: 420px; top: 350px; width: 820px; height: 330px; opacity: 0; pointer-events: none; }
  `,
  build: ({ h, s, hbib, head, em }) => {
    const preview = s("svg", {
      class: "ct-software-preview", viewBox: "0 0 820 330", "aria-hidden": "true",
      "data-cr-preview": "visual",
    },
      s("g", { fill: "none", stroke: "currentColor", "stroke-width": 7, "stroke-linecap": "round", "stroke-linejoin": "round" },
        s("rect", { x: 45, y: 32, width: 240, height: 265, rx: 12 }),
        s("path", { d: "M130 105 L105 135 L130 165 M200 105 L225 135 L200 165 M180 95 L150 175 M95 220 H235" }),
        s("path", { d: "M285 165 H440 M418 143 L440 165 L418 187", stroke: "var(--ac)" }),
        s("rect", { x: 500, y: 32, width: 240, height: 265, rx: 12 }),
        s("path", { d: "M535 85 H705 M535 120 H705 M535 155 H675 M535 190 H690" }),
        s("circle", { cx: 605, cy: 157, r: 60, stroke: "var(--ac)" }),
        s("path", { d: "M648 200 L705 257", stroke: "var(--ac)" })));
    const el = h("section", { class: "slide ct cite" },
      head("Cite sources · software", ["What counts as ", em("support?")], "ALCE scores citation quality separately from correctness."),
      preview,
      h("div", { class: "ct-cols" },
        h("div", { class: "ct-steps" },
          h("div", {}, h("div", {},
            h("p", {}, "Find the references"),
            h("p", {}, "A sentence gets no credit for support if citations are missing or point outside the document set."))),
          h("div", {}, h("div", {},
            h("p", {}, "Check the passages"),
            h("p", { id: "alce-evaluator" }, "The evaluator checks the cited passages together against the sentence.")))),
        h("div", { class: "ct-body" },
          h("pre", { class: "ct-code" },
            h("b", {}, "#### Bibliography"), "\n\n- ref: alce-code\n  role: implementation\n  locator: lines 355–376\n  display: inline\n  element: alce-evaluator"),
          h("footer", { class: "ct-note" }, "Open the inline citation for the code. Compare it with ", hbib("alce", "Gao et al. (2023)"), "."))));
    return {
      id: "citation-software",
      group: "cite",
      notes: "What: The ALCE evaluator checks cited passages together after rejecting missing or out-of-range references.\nWhy: The paper explains the metric, but the code shows how the evaluator handles an invalid reference.\nWhen: Open the inline citation for the pinned implementation, then compare its annotation with the paper’s in the footer.",
      el,
    };
  },
});
