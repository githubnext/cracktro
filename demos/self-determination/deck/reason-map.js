window.CracktroDeck.slide({
  id:"reason-map",
  scope:true,
  build({ h, stepper, sdtHead, sdtFoot }) {
    const cases = [
      ["Non-regulation", "No sense of agency", "I go through the motions.", "No real intention; I don't see what this will accomplish."],
      ["External", "External demand", "I need to avoid a warning.", "A requirement, reward, or penalty supplies the reason."],
      ["Introjected", "Felt pressure", "I'd feel like a bad teammate if I skipped it.", "Guilt comes from within, but it can still feel controlling."],
      ["Identified", "Personal importance", "I want the next shift to catch mistakes.", "I see why the outcome matters, even if the form isn't fun."],
      ["Integrated", "Fits wider values", "Leaving a reliable handover is part of how I work.", "I own the reason; it's still about a result beyond filling in the form."],
      ["Intrinsic", "Inherent interest", "I like making a messy log make sense.", "The task itself is enjoyable. That's different from valuing its outcome."],
    ];
    const cursor = h("div", { class:"sdt-cursor", "aria-hidden":"true" });
    const cells = cases.map(([name,source]) => h("div", { class:"sdt-category" },
      h("strong", {}, name), h("p", {}, source)));
    const readout = h("div", { class:"sdt-readout" });
    const el = h("section", { class:"slide sdt" },
      sdtHead(h, "Figure 1 / Conceptual redrawing", "Valuing the result isn't the same as liking the task",
        "Compare where the reason feels like it comes from."),
      h("div", { class:"sdt-map" },
        h("div", { class:"sdt-groups sdt-label" }, h("span", {}, "Amotivation"),
          h("span", {}, "Extrinsic · a separate outcome"), h("span", {}, "Intrinsic")),
        h("div", { class:"sdt-categories" }, ...cells, cursor), readout),
      sdtFoot(h, "Less to more self-determined · Categories, not steps or scores · Fictional examples"));
    return {
      group:"reasons", el,
      ...stepper(cases.length-1, { el,
        describe:cases.slice(1).map(([name,,quote,meaning]) => `${name}: ${quote} ${meaning}`),
        onStep(i, total, { instant }) {
          cursor.style.transform = `translateX(calc(${i * 100}% + ${i * 10}px))`;
          const [, ,quote,meaning] = cases[i];
          readout.replaceChildren(h("div", { class:instant ? "" : "sdt-type" }, h("strong", {}, quote), h("p", {}, meaning)));
        },
      }),
      notes:"What: Figure 1 orders kinds of reasons by how self-determined they feel; the handover examples are illustrative.\nWhy: Pressure need not come from somebody else, and an endorsed purpose is not the same as enjoyment.\nWhen: Trace the labels as examples, never as stages someone must pass through.",
    };
  },
});
