window.CracktroDeck.slide({
  id: "citation-research",
  css: `
    .ct-citation-stat { color: var(--ac); font: 700 156px/1 var(--display); }
    .ct-citation-finding { margin: 0; font-size: 40px; }
    .ct-citation-field { background: linear-gradient(var(--ac), var(--ac)) left bottom / 100% 2px no-repeat; }
    @keyframes ct-citation-in {
      from { opacity: 0; transform: translateY(14px); }
    }
    @keyframes ct-citation-trace {
      from { background-size: 0 2px; }
    }
    @media (prefers-reduced-motion: no-preference) {
      .slide.active .ct-citation-stat { animation: ct-citation-in 450ms ease-out both; }
      .slide.active .ct-citation-field { animation: ct-citation-trace 450ms ease-out 550ms both; }
      .slide.active .ct-citation-scope { animation-delay: 1100ms; }
      .slide.active .ct-citation-page { animation-delay: 1650ms; }
      .slide.active .ct-citation-prompt { animation: ct-citation-in 450ms ease-out 2200ms both; }
    }
  `,
  build: ({ h, head, em }) => {
    const el = h("section", { class: "slide ct cite" },
      head("Cite sources · research", ["A citation can ", em("leave gaps")], "How often did the best models in the ALCE study lack complete citation support on ELI5?"),
      h("div", { class: "ct-cols" },
        h("div", { class: "ct-body" },
          h("strong", { class: "ct-citation-stat" }, "50%"),
          h("p", { class: "ct-citation-finding" }, "Half the time, the sources didn’t back up the whole answer."),
          h("p", { class: "ct-note" }, "Missing support doesn’t mean the answer was false.")),
        h("div", { class: "ct-body" },
          h("pre", { class: "ct-code" },
            h("b", {}, "#### Bibliography"), "\n\n- ref: ",
            h("span", { class: "ct-citation-field" }, "alce"),
            "\n  role: supporting\n  note: The result is specific to ",
            h("span", { class: "ct-citation-field ct-citation-scope" }, "ELI5"),
            ".\n  locator: ", h("span", { class: "ct-citation-field ct-citation-page" }, "page 6465"),
            "\n  display: footer"),
          h("p", { class: "ct-note ct-citation-prompt" }, "Open the footer citation to check the scope of the finding."))));
    return {
      id: "citation-research",
      group: "cite",
      notes: "What: Gao and colleagues report a gap in citation support on ELI5, one of the datasets in their 2023 ALCE study.\nWhy: A missing citation is not a factual error. The annotation keeps the result tied to the dataset the authors tested.\nWhen: Open the footer citation and point out the locator before moving to the code.",
      el,
    };
  },
});
