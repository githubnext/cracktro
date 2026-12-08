// Control for transient-text: the same mid-step toast, described by the slide's describe() hook.
window.CracktroDeck.slide({
  id: "described",
  css: `
    .ds-toast { position: absolute; left: 140px; top: 400px; opacity: 0; }
    .ds-done { position: absolute; left: 140px; top: 520px; opacity: 0; }
    .ds-go .ds-toast { animation: tt-toast 1000ms linear; }
    .ds-go .ds-done { animation: tt-show 300ms 1000ms linear both; }
  `,
  build: ({ h }) => {
    let step = 0;
    const el = h("section", { class: "slide fx" }, h("h2", {}, "Described"), h("p", { class: "ds-toast" }, "Saving draft"), h("p", { class: "ds-done" }, "Draft saved"));
    return {
      el,
      enter() { step = 0; el.classList.remove("ds-go"); },
      onNext() { if (step) return false; step = 1; el.classList.add("ds-go"); return true; },
      onPrev() { if (!step) return false; step = 0; el.classList.remove("ds-go"); return true; },
      steps: () => [step, 1],
      describe: k => (k === 1 ? "A Saving draft notice flashes, then Draft saved appears." : undefined),
    };
  },
});
