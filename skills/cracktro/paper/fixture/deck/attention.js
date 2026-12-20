window.CracktroDeck.slide({
  id: "attention",
  scope: true,
  css: `
    .experiment { height: 100%; box-sizing: border-box; padding: 94px 130px; color: #edf5ff; background: #101d31; font: 36px/1.35 system-ui; }
    .experiment h1 { font-size: 74px; margin: 0 0 14px; }
    .experiment p { margin: 0; }
    .experiment .actions { display: flex; align-items: center; gap: 40px; margin: 40px 0; }
    .experiment button { font: bold 36px system-ui; border: 0; border-radius: 12px; padding: 22px 36px;
      background: #7af0cb; color: #101d31; cursor: pointer; }
    .experiment button:focus-visible { outline: 6px solid white; outline-offset: 6px; }
    .experiment table { width: 100%; text-align: left; border-collapse: collapse; table-layout: fixed; }
    .experiment th, .experiment td { padding: 12px 20px; border-bottom: 2px solid #48617f; }
    .experiment th { font-size: 32px; color: #bed4ee; }
    .experiment td { font: 46px monospace; }
    .experiment .sum { margin: 32px 0 24px; font: 46px monospace; color: #7af0cb; }
  `,
  build: ({ h }) => {
    const guided = new URLSearchParams(location.search).get("variant") === "guided";
    const dots = [6, 2];
    const values = [2, 10];
    const dimension = 16;
    const toggle = h("button", { type: "button" });
    const cue = h("p", {});
    const result = h("div", { "aria-live": "polite", "aria-atomic": "true" });
    let scaled = false;

    function render() {
      const logits = dots.map(dot => dot / (scaled ? Math.sqrt(dimension) : 1));
      const exp = logits.map(Math.exp);
      const weights = exp.map(x => x / (exp[0] + exp[1]));
      const output = weights[0] * values[0] + weights[1] * values[1];
      const [a, b] = weights.map(x => x.toFixed(4));
      toggle.textContent = guided ? (scaled ? "Restore raw logits" : "Scale logits by 1/4") : "Switch";
      cue.textContent = scaled ? "Observe: which key gained weight?" : "Predict: will scaling raise or lower the output?";
      result.replaceChildren(
        h("table", {},
          h("thead", {}, h("tr", {}, ...["Key", "Raw q · k", scaled ? "Scaled logits" : "Raw logits", "Softmax weight", "Scalar value"]
            .map(title => h("th", { scope: "col" }, title)))),
          h("tbody", {}, ...dots.map((dot, i) => h("tr", {},
            h("th", { scope: "row" }, i ? "B" : "A"),
            ...[dot, logits[i], weights[i].toFixed(4), values[i]].map(x => h("td", {}, String(x))))))),
        h("p", { class: "sum" }, `Output ≈ ${a} × ${values[0]} + ${b} × ${values[1]} ≈ ${output.toFixed(3)}`),
        h("p", {}, scaled
          ? "The logit gap fell from 4 to 1. Softmax gives B more weight, pulling the output toward 10."
          : "Raw comparison: softmax turns the logits into probabilities. Each probability weights its value."));
    }

    toggle.addEventListener("click", () => {
      scaled = !scaled;
      render();
    });
    render();
    return {
      group: "Attention",
      notes: `What: Ask for a prediction before switching modes. With these synthetic inputs, watch B’s weight climb from 1.8% to 26.9% and the output rise from 2.144 to 4.152.
Why: Equation (1) divides the scores by √16 before softmax, not the values. A smaller gap gives B more weight. Its larger value pulls the result up. Swapping the values would reverse that direction.
When: Debug an attention implementation with this two-key example. Check the divisor and verify that softmax runs across keys before multiplying by the values.`,
      el: h("section", { class: "slide" }, h("div", { class: "experiment" },
        h("h1", {}, "How does scaling change attention?"),
        h("p", {}, "Synthetic inputs · One query · Two unmasked keys · Fixed dₖ = 16 · √dₖ = 4"),
        h("div", { class: "actions" }, toggle, guided ? cue : null),
        result)),
    };
  },
});
