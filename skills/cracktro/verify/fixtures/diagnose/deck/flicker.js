// Defect only mid-step: a delayed fade without fill backwards shows the text, drops it at the delay, then fades in.
window.CracktroDeck.slide({
  id: "flicker",
  css: `
    .fl-pop { position: absolute; left: 140px; top: 400px; }
    .fl-go .fl-pop { animation: fl-fade 400ms 200ms linear; }
    @keyframes fl-fade { from { opacity: 0; } to { opacity: 1; } }
  `,
  build: ({ h }) => {
    let step = 0;
    const el = h("section", { class: "slide fx" }, h("h2", {}, "Flicker"), h("p", { class: "fl-pop" }, "Blinking text"));
    return {
      el,
      enter() { step = 0; el.classList.remove("fl-go"); },
      onNext() { if (step) return false; step = 1; el.classList.add("fl-go"); return true; },
      onPrev() { if (!step) return false; step = 0; el.classList.remove("fl-go"); return true; },
      steps: () => [step, 1],
    };
  },
});
