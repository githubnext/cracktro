window.CracktroDeck.slide({
  id:"same-task",
  scope:true,
  build({ h, s, stepper, sdtHead, sdtFoot, sdtCheck, sdtReveal }) {
    const top = name => h("div", { class:"sdt-ticket-top" },
      h("div", {}, h("p", { class:"sdt-label" }, name), h("h3", {}, "Checklist done")), sdtCheck(s));
    const drawer = (tone, label, quote) => h("div", { class:"sdt-drawer", "data-tone":tone, "aria-hidden":"true" },
      h("p", { class:"sdt-label" }, label), h("blockquote", {}, quote));
    const a = drawer("warm", "Pressure", "I needed to avoid a warning.");
    const b = drawer("cool", "Personal value", "I want the next shift to catch mistakes.");
    const el = h("section", { class:"slide sdt" },
      sdtHead(h, "The handover / Fictional", "A checkmark can hide the reason", "Two coworkers complete the same required shift checklist."),
      h("div", { class:"sdt-compare" },
        h("div", { class:"sdt-ticket" }, top("Jules"), a),
        h("div", { class:"sdt-ticket" }, top("Sam"), b)),
      sdtFoot(h, "Same requirement · Same action · Different stated reasons"));
    return {
      group:"reasons", el,
      ...stepper(2, { el, onStep(i) { sdtReveal(a,i >= 1); sdtReveal(b,i >= 2); },
        describe:["Jules filled it in to avoid a warning.", "Sam filled it in because catching errors on the next shift matters to them."] }),
      notes:"What: In this illustrative case, hold the visible behavior and requirement constant.\nWhy: One person reacts to a penalty; the other values the outcome. Neither reason is enjoyment.\nWhen: Ask what changing the reason changed about the completed form.",
    };
  },
});
