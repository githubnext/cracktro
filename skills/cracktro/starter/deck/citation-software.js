window.CracktroDeck.slide({
  id: "citation-software",
  build: ({ h, hbib, head, em }) => {
    const el = h("section", { class: "slide ct cite" },
      head("Cite sources · software", ["What counts as ", em("support?")], "ALCE scores citation quality separately from correctness."),
      h("div", { class: "ct-cols" },
        h("div", { class: "ct-steps" },
          h("div", {}, h("div", {},
            h("p", {}, "Find the references"),
            h("p", {}, "A sentence gets no credit for support if citations are missing or point outside the document set."))),
          h("div", {}, h("div", {},
            h("p", {}, "Check the passages"),
            h("p", { id: "alce-evaluator" }, "The evaluator checks the cited passages together against the sentence.")))),
        h("div", { class: "ct-body" },
          h("pre", { class: "ct-code", "data-cr-preview": "visual" },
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
