// Accessibility defect only mid-step: a "Saving" toast exists only during step 1's animation, so neither the settled
// DOM nor the step announcement ("Saved") tells a screen-reader user it happened.
window.CracktroDeck.slide({
  id: "transient-text",
  css: `
    .tt-toast { position: absolute; left: 140px; top: 400px; opacity: 0; }
    .tt-done { position: absolute; left: 140px; top: 520px; opacity: 0; }
    .tt-go .tt-toast { animation: tt-toast 1000ms linear; }
    .tt-go .tt-done { animation: tt-show 300ms 1000ms linear both; }
    @keyframes tt-toast { 0% { opacity: 0; } 10%, 90% { opacity: 1; } 100% { opacity: 0; } }
    @keyframes tt-show { from { opacity: 0; } to { opacity: 1; } }
  `,
  build: ({ h }) => {
    let step = 0;
    const el = h("section", { class: "slide fx" }, h("h2", {}, "Transient text"), h("p", { class: "tt-toast" }, "Saving draft"), h("p", { class: "tt-done" }, "Draft saved"));
    return {
      el,
      enter() { step = 0; el.classList.remove("tt-go"); },
      onNext() { if (step) return false; step = 1; el.classList.add("tt-go"); return true; },
      onPrev() { if (!step) return false; step = 0; el.classList.remove("tt-go"); return true; },
      steps: () => [step, 1],
    };
  },
});
