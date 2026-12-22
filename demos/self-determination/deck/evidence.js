window.CracktroDeck.slide({
  id:"evidence",
  scope:true,
  build({ h, s, stepper, sdtHead, sdtFoot, sdtReveal }) {
    const node = (label, x, fill) => s("g", {},
      s("rect", { x, y:14, width:246, height:62, rx:10, fill }),
      s("text", { x:x+123, y:52, "text-anchor":"middle", fill:"#272d29", "font-family":"system-ui",
        "font-size":24, "font-weight":700 }, label));
    const method = (a,b,experiment) => s("svg", { class:"sdt-method", viewBox:"0 0 640 90", "aria-hidden":"true" },
      node(a,0,"#f6dfd1"), node(b,394,"#e1e9d8"),
      s("path", { d:experiment ? "M259 45h118m-14-14 14 14-14 14" : "M259 45h118", fill:"none",
        stroke:"#204b3c", "stroke-width":5, "stroke-linecap":"round", "stroke-dasharray":experiment ? "none" : "6 10" }));
    const result = (diagram, heading, finding, limit) => h("div", { class:"sdt-reveal", "aria-hidden":"true" },
      diagram, h("h3", {}, heading), h("p", {}, finding), h("p", { class:"sdt-study-limit" }, limit));
    const lab = result(method("Supportive setup","Taking on a reason",true), "More internalization",
      "A rationale and a more supportive setup helped participants take on the reason for an uninteresting lab task.",
      "A combined lab finding, not proof that one technique works by itself or lasts.");
    const diary = result(method("Needs met","Well-being",false), "Better days went together",
      "People tended to report better well-being on days when their needs were better met.",
      "A within-person association, not a test of a particular intervention.");
    const el = h("section", { class:"slide sdt" },
      sdtHead(h, "Reported in the review / Two designs", "A lab result isn't a promise",
        "What was changed in the lab is not the same as what was observed in daily life."),
      h("div", { class:"sdt-papers" },
        h("article", { class:"sdt-study sdt-ticket" }, h("p", { class:"sdt-label" }, "Lab / Changed the task setup"), lab),
        h("article", { class:"sdt-study sdt-ticket" }, h("p", { class:"sdt-label" }, "Daily life / Observed variation"), diary)),
      sdtFoot(h, "Ryan & Deci (2000), pp. 74–76 · Review of existing studies, not new data"));
    return {
      group:"context", el,
      ...stepper(2, { el, onStep(i) { sdtReveal(lab,i >= 1); sdtReveal(diary,i >= 2); },
        describe:["The review cites a lab study that found greater internalization under combined supportive conditions.",
          "Daily studies linked need satisfaction and well-being within the same person; they did not test a particular intervention."] }),
      notes:"What: Two examples of evidence summarized by the review.\nWhy: Experimental contrasts and observational links support different conclusions. No numbers or lasting effects are inferred here.\nWhen: Name one thing you would measure before claiming a practical support helped.",
    };
  },
});
