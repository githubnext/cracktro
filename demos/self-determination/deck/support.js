window.CracktroDeck.slide({
  id:"support",
  scope:true,
  build({ h, stepper, sdtHead, sdtFoot }) {
    const supports = [
      ["Autonomy", "Choose how to give the handover", "Explain what the checklist prevents. Let people choose a written or spoken format."],
      ["Competence", "Make a good handover visible", "Show a worked example and point out which details the next shift can act on."],
      ["Relatedness", "Make the next shift a partner", "Pair coworkers for a handover and give them a chance to respond to one another."],
    ];
    const buttons = supports.map(([need]) => h("button", { type:"button", "aria-pressed":"false" }, need));
    const needle = h("span", { class:"sdt-needle", "aria-hidden":"true" });
    const out = h("div", { class:"sdt-support-output", "aria-live":"polite" });
    const el = h("section", { class:"slide sdt" },
      sdtHead(h, "Change the setting / Fictional", "Keep the handover. Change the support.",
        "Choose a support, or press Right to compare them."),
      h("div", { class:"sdt-setting" },
        h("div", { class:"sdt-choice", role:"group", "aria-label":"Support to try" }, ...buttons, needle),
        h("div", { class:"sdt-plate" },
          h("p", { class:"sdt-label" }, "Requirement stays"),
          h("h3", {}, "Leave a usable handover."), out)),
      sdtFoot(h, "Autonomy: volition · Competence: feeling capable · Relatedness: feeling connected"));
    const read = ([need, heading, body]) => `${need}: ${heading}. ${body}`;
    const nav = stepper(supports.length-1, { el,
      describe:supports.slice(1).map(read),
      onStep(i, total, { instant }) {
        const [need, heading, body] = supports[i];
        buttons.forEach((button,j) => button.setAttribute("aria-pressed", String(j === i)));
        needle.style.transform = `translateY(${i * 98}px)`;
        out.replaceChildren(h("div", { class:instant ? "" : "sdt-type" },
          h("p", { class:"sdt-label" }, need), h("h3", {}, heading), h("p", {}, body)));
      },
    });
    buttons.forEach((button, target) => button.addEventListener("click", () => {
      const direction = Math.sign(target - nav.current());
      const deck = window.CracktroDeck.deck();
      for (let remaining = Math.abs(target - nav.current()); remaining > 0; remaining--) {
        if (!deck.step(direction)) break;
      }
    }));
    return { group:"context", el, ...nav, stepNav:true,
      notes:"What: Try different illustrative supports with the requirement held fixed.\nWhy: Autonomy is volition, not working alone. Feedback can support competence; being welcomed or heard can support relatedness.\nWhen: Compare a change you can implement with the distinct question of how people will experience it.",
    };
  },
});
