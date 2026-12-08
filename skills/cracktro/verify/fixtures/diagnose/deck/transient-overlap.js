// Defect only mid-step: step 1 sweeps the badge across the static label; both ends are clear.
window.CracktroDeck.slide({
  id: "transient-overlap",
  css: `
    .to-badge { position: absolute; left: 140px; top: 400px; width: 300px; font-weight: 700; color: #79c0ff; }
    .to-label { position: absolute; left: 700px; top: 400px; width: 300px; color: #e6edf3; }
    .to-go .to-badge { animation: to-sweep 600ms linear both; }
    @keyframes to-sweep { from { transform: none; } to { transform: translateX(1100px); } }
  `,
  build: ({ h }) => {
    let step = 0;
    const el = h("section", { class: "slide fx" }, h("h2", {}, "Transient overlap"), h("div", { class: "to-badge" }, "Moving badge"), h("div", { class: "to-label" }, "Static label"));
    return {
      el,
      enter() { step = 0; el.classList.remove("to-go"); },
      onNext() { if (step) return false; step = 1; el.classList.add("to-go"); return true; },
      onPrev() { if (!step) return false; step = 0; el.classList.remove("to-go"); return true; },
      steps: () => [step, 1],
    };
  },
});
