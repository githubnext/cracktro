window.CracktroDeck.slide({
  id:"finale",
  scope:true,
  build({ h, s, stepper, sdtHead, sdtFoot, sdtReveal }) {
    const motive = h("div", { class:"sdt-reveal", "aria-hidden":"true" },
      h("p", { class:"sdt-label" }, "Reason / Personally endorsed"),
      h("p", {}, "The volunteer cares about the outcome. That doesn't mean sorting is fun."));
    const support = h("div", { class:"sdt-reveal", "aria-hidden":"true" },
      h("p", { class:"sdt-label" }, "Barrier / Competence"),
      h("p", {}, "Mark the shelf and show one worked example. Keep the sorting requirement."));
    const guide = s("g", { class:"sdt-reveal", "aria-hidden":"true" },
      s("rect", { x:362, y:61, width:258, height:69, rx:11, fill:"#204b3c" }),
      s("text", { x:491, y:104, fill:"#fffbef", "font-family":"monospace", "font-size":26,
        "text-anchor":"middle" }, "NEXT SHIFT"));
    const art = s("svg", { class:"sdt-transfer-art", viewBox:"0 0 760 480", "aria-hidden":"true" },
      s("circle", { cx:412, cy:240, r:222, fill:"#e1e9d8" }),
      s("path", { d:"M356 157h282v240H356zM356 263h282", fill:"none", stroke:"#204b3c",
        "stroke-width":12, "stroke-linecap":"round", "stroke-linejoin":"round" }),
      s("path", { d:"M192 316C255 316 271 226 421 226", class:"sdt-route", pathLength:1,
        fill:"none", stroke:"#903d2d", "stroke-width":9, "stroke-linecap":"round" }),
      s("g", { class:"sdt-crate" },
        s("rect", { x:123, y:295, width:144, height:61, rx:9, fill:"#903d2d" }),
        s("path", { d:"M151 318h87m-87 17h87", fill:"none", stroke:"#fffbef", "stroke-width":5, "stroke-linecap":"round" })),
      guide);
    const el = h("section", { class:"slide sdt" },
      sdtHead(h, "Your turn / Fictional pantry", "Fix the missing step, not the motive",
        "The pantry requires sorted supplies. What would help this volunteer?"),
      h("div", { class:"sdt-transfer" },
        h("div", { class:"sdt-plate" },
          h("blockquote", {}, "I want the next shift to find what it needs. But I can't tell which shelf is which."),
          motive, support), art),
      sdtFoot(h, "Ask why they act. Find what's in the way. Change one condition."));
    return {
      group:"finale", el,
      ...stepper(2, { el, onStep(i) { sdtReveal(motive,i >= 1); sdtReveal(support,i >= 2); sdtReveal(guide,i >= 2); },
        describe:["The volunteer values the outcome, so this is a personally endorsed extrinsic reason.",
          "Labels and a worked example target competence. The requirement and the volunteer's purpose are unchanged."] }),
      notes:"What: Give readers time to name the reason and the barrier before revealing this illustrative example.\nWhy: Adding a prize or more choice does not explain where supplies belong.\nWhen: Ask for an alternative that still targets the missing knowledge. This is a proposed support, not a measured result.",
    };
  },
});
