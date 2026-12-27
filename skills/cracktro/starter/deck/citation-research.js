window.CracktroDeck.slide({
  id: "citation-research",
  css: `
    .ct-citation-stat { color: var(--ac); font: 700 156px/1 var(--display); }
    .ct-citation-finding { margin: 0; font-size: 40px; }
    .ct-citation-field { background: linear-gradient(var(--ac), var(--ac)) left bottom / 100% 2px no-repeat; }
    @media (prefers-reduced-motion: no-preference) {
      .slide.active.ct-heading-loop .ct-citation-stat {
        opacity: var(--citation-stat, 0);
        transform: translateY(calc(14px * (1 - var(--citation-stat, 0))));
      }
      .slide.active.ct-heading-loop .ct-citation-field { background-size: calc(100% * var(--citation-field, 0)) 2px; }
      .slide.active.ct-heading-loop .ct-citation-scope { background-size: calc(100% * var(--citation-scope, 0)) 2px; }
      .slide.active.ct-heading-loop .ct-citation-page { background-size: calc(100% * var(--citation-page, 0)) 2px; }
      .slide.active.ct-heading-loop .ct-citation-prompt {
        opacity: var(--citation-prompt, 0);
        transform: translateY(calc(14px * (1 - var(--citation-prompt, 0))));
      }
    }
  `,
  build: ({ h, hbib, head, em, entryGraph }) => {
    const cue = delay => ({ delay, duration: 450, bezier: [0, 0, .58, 1] });
    const el = h("section", { class: "slide ct cite" },
      head("Cite sources · research", ["A citation can ", em("leave gaps")], "How often did the best models in the ALCE study lack complete citation support on ELI5?"),
      h("div", { class: "ct-cols" },
        h("div", { class: "ct-body" },
          h("strong", { class: "ct-citation-stat", "data-cr-preview": "visual" }, "50%"),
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
          h("footer", { class: "ct-note ct-citation-prompt" }, "Check the scope: ", hbib("alce", "Gao et al. (2023)"), ", page 6465."))));
    return {
      id: "citation-research",
      group: "cite",
      notes: "What: Gao and colleagues report a gap in citation support on ELI5, one of the datasets in their 2023 ALCE study.\nWhy: A missing citation is not a factual error. The annotation keeps the result tied to the dataset the authors tested.\nWhen: Open the footer citation and point out the locator before moving to the code.",
      el,
      graph: entryGraph(el, {
        "citation-stat": cue(0),
        "citation-field": cue(550),
        "citation-scope": cue(1100),
        "citation-page": cue(1650),
        "citation-prompt": cue(2200),
      }),
    };
  },
});
