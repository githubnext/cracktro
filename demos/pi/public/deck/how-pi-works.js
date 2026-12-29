window.CracktroDeck.slide({
  id: "how-pi-works",
  scope: true,
  css: `
    .opening h1 { font-size: 82px; letter-spacing: -.02em; }
    .opening p { margin-top: 18px; max-width: none; }
    .proof { margin-top: 24px; background: var(--surface); border-block: 3px solid var(--pi-ink); }
    .proof-row {
      display: grid; grid-template-columns: 1fr 1fr; gap: 72px;
      align-items: center; padding: 56px 48px;
    }
    .proof-row + .proof-row { border-top: 2px solid var(--pi-rule); }
    .proof .pi-label { display: block; margin-bottom: 24px; }
    .issue { text-wrap: balance; font: 700 70px/1.08 var(--display); }
    .forms { display: flex; gap: 40px; text-align: center; }
    .forms > div { flex: 1; }
    .submit {
      display: block; padding: 24px; border-radius: 16px;
      background: var(--pi-ink); color: var(--surface); font: 650 62px/1.15 var(--sans);
    }
    .prompt { text-transform: none; letter-spacing: .02em; }
    .response { display: grid; border-left: 8px solid var(--pi-return); padding-left: 40px; }
    .response > div { grid-area: 1 / 1; --cr-tween: opacity .25s ease; }
    .response [aria-hidden="true"] { opacity: 0; visibility: hidden; }
    .response .pi-label { color: var(--pi-return); }
    .response p { font-weight: 650; }
  `,
  build: ({ h, stepper, TITLE }) => {
    const form = name => h("div", {},
      h("span", { class: "pi-label" }, name),
      h("span", { class: "submit" }, "Submit"));
    const question = h("div", { class: "cr-motion" },
      h("span", { class: "pi-label" }, "Your turn"),
      h("p", {}, "What would you tell the issue author?"));
    const comment = "“Submit” matches both forms, so the edit had two targets.";
    const draft = h("div", { class: "cr-motion" },
      h("span", { class: "pi-label" }, "Proposed comment · not posted"),
      h("p", {}, comment));
    const el = h("section", { class: "slide pi-slide" },
      h("div", { class: "opening" },
        h("h1", {}, TITLE),
        h("p", {}, "How can Pi, a coding agent, draft an issue comment without a terminal?")),
      h("div", { class: "proof" },
        h("div", { class: "proof-row" },
          h("div", {},
            h("span", { class: "pi-label" }, "Hypothetical GitHub issue"),
            h("p", { class: "issue" }, "“Which Submit button?”")),
          h("div", { class: "forms" }, form("Login"), form("Sign-up"))),
        h("div", { class: "proof-row" },
          h("div", {},
            h("span", { class: "pi-label prompt" }, "gh-aw prompt → headless Pi"),
            h("p", {}, "“Explain why the edit was ambiguous.”")),
          h("div", { class: "response" }, question, draft))));
    return {
      group: "title",
      notes: "What: A hypothetical issue asks why an edit was ambiguous.\nWhy: A workflow can ask Pi for an explanation without giving the agent a direct GitHub write.\nWhen: Let the audience explain the duplicate labels before revealing one possible comment.",
      el,
      ...stepper(1, {
        el,
        onStep(step) {
          question.setAttribute("aria-hidden", String(step === 1));
          draft.setAttribute("aria-hidden", String(step === 0));
        },
        describe: ["Proposed comment, not posted: " + comment],
      }),
    };
  },
});
