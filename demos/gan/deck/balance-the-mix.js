window.CracktroDeck.slide({
  id: "balance-the-mix",
  scope: true,
  css: `
    .mix-bench { width:100%; height:100%; display:grid; grid-template-rows:minmax(0,1fr) auto; gap:10px; }
    .mix-plot { width:100%; height:100%; }
    .mix-plot .mix-mark { transform-origin:0 0; transition:transform 520ms cubic-bezier(.2,.8,.25,1); }
    .mix-controls { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr);
      align-items:center; gap:50px; padding:0 18px; }
    .mix-control label { display:block; font-size:23px; color:var(--gan-model); }
    .mix-range { display:grid; align-items:center; grid-template-columns:auto minmax(0,1fr) auto;
      gap:16px; color:var(--gan-muted); font-size:21px; }
    .mix-range input { box-sizing:border-box; width:100%; min-width:0; height:40px; margin:0; cursor:pointer; }
    .mix-prediction { min-height:84px; border-left:3px solid var(--gan-gold); padding-left:22px; }
    .mix-prediction .mix-mode { color:var(--gan-gold); font-size:21px; }
    .mix-prediction .mix-prompt { font-size:28px; line-height:1.16; }
    .cr-still .mix-mark, html.motion-off .mix-mark { transition:none; }
    @media (prefers-reduced-motion:reduce) { .mix-plot .mix-mark { transition:none; } }
  `,
  build: ({ h, s, stepper, uid, frame, inks }) => {
    const START = 450, TRACK = 990, MID = START + TRACK / 2;
    const ink = "var(--gan-ink)", muted = "var(--gan-muted)", data = "var(--gan-data)";
    const model = "var(--gan-model)", gold = "var(--gan-gold)", rule = "var(--gan-rule)";
    const bg = "var(--gan-bg)";
    const text = (x, y, value, fill, size, attrs = {}) => s("text", {
      x, y, fill, class:"gan-mono", style:`font-size:${size}px`, ...attrs,
    }, value);
    const lane = (y, category, shape) => {
      const generated = text(263, y+40, "", model, 25);
      const score = text(28, 15, "", gold, 35, { "font-weight":750 });
      const mark = s("g", { class:"mix-mark", "data-cr-chart-mark":"" },
        s("path", { d:shape, fill:gold, stroke:bg, "stroke-width":4 }), score);
      return { generated, score, mark, el: s("g", {},
        text(24, y+4, `CATEGORY ${category}`, ink, 32, { "font-weight":750 }),
        text(24, y+40, "DATA 50%", data, 25), generated,
        s("path", { d:`M${START} ${y}H${START+TRACK}`, stroke:rule, "stroke-width":5 }),
        s("g", { transform:`translate(${START} ${y})` }, mark)) };
    };
    const lanes = [lane(199, "A", "M-17 -17 H17 V17 H-17Z"),
      lane(314, "B", "M0 -23 L23 0 0 23 -23 0Z")];
    const plot = s("svg", {
      class:"gan-art mix-plot", viewBox:"0 0 1600 466", role:"img", "data-cr-chart":"",
    },
      s("rect", { x:18, y:6, width:175, height:39, rx:4, fill:gold }),
      text(32, 34, "SYNTHETIC", bg, 24),
      text(212, 34, "EQUAL CHANCE OF REAL OR GENERATED", muted, 24),
      text(1582, 34, "EXACT CALCULATION · NO TRAINING", muted, 24, { "text-anchor":"end" }),
      text(24, 124, "INPUT MIXES", muted, 24),
      text(START, 94, "OPTIMAL REAL SCORE", gold, 25),
      s("rect", { x:MID-13, y:104, width:26, height:255, fill:gold, opacity:.15 }),
      ...lanes.map(({ el }) => el),
      s("path", { d:`M${MID} 107V360`, stroke:gold, "stroke-width":3, "stroke-dasharray":"5 8" }),
      ...[0, 50, 100].map(at => text(START + TRACK * at / 100, 395, `${at}%`, at === 50 ? gold : muted, 27, { "text-anchor":"middle" })),
      text(18, 455, "D* = DATA SHARE / (DATA SHARE + GENERATOR SHARE)", gold, 25));

    const sliderId = uid("generator-share");
    const slider = h("input", { id:sliderId, type:"range", min:0, max:100, step:1, value:75 });
    const mode = h("div", { class:"gan-mono mix-mode" });
    const prompt = h("div", { class:"mix-prompt" });
    const bench = h("div", { class:"mix-bench" }, plot,
      h("div", { class:"mix-controls" },
        h("div", { class:"mix-control" },
          h("label", { for:sliderId, class:"gan-mono" }, "Generator mix · A share (B gets the rest)"),
          h("div", { class:"gan-mono mix-range" },
            h("span", { "aria-hidden":"true" }, "0%"), slider, h("span", { "aria-hidden":"true" }, "100%"))),
        h("div", { class:"mix-prediction" }, mode, prompt)));
    const el = frame(
      "BEST RESPONSE / TWO CATEGORIES",
      "Match the mixes and both scores land at 50%.",
      "The same ruler shows what the optimal judge can infer from each category.",
      bench,
      "Goodfellow et al. · Fig. 1(b,d) · Eq. 2 (Prop. 1) & Thm. 1, pp. 3–5",
    );

    const percent = fraction => `${Number((100 * fraction).toFixed(1))}%`;
    let mix;
    const paint = (a, state) => {
      const shares = [a, 100 - a];
      mix = { "--ink-a": shares[0] / 100, "--ink-b": shares[1] / 100 };
      const scores = shares.map(share => 50 / (50 + share));
      lanes.forEach((lane, i) => {
        lane.generated.textContent = `GEN. ${shares[i]}%`;
        lane.score.textContent = percent(scores[i]);
        lane.mark.style.transform = `translateX(${TRACK * scores[i]}px)`;
      });
      const result = `Generated A ${shares[0]}%, B ${shares[1]}%. Optimal real scores: A ${percent(scores[0])}, B ${percent(scores[1])}.`;
      slider.value = String(a);
      slider.setAttribute("aria-valuetext", result);
      plot.setAttribute("aria-label", `Synthetic example with equal source priors and fixed 50/50 data. ${result}`);
      mode.textContent = state === "initial" ? "PREDICT" : state === "balanced" ? "MATCHED MIX" : "EXPLORE";
      prompt.textContent = state === "initial"
        ? "Will the scores meet, and at what value?"
        : a === 50 ? "On the matched support, optimal D scores ½ for both."
        : `Category ${a > 50 ? "B" : "A"} is rarer in generated data, so it gets the higher real score.`;
    };
    slider.addEventListener("input", () => paint(slider.valueAsNumber, "explore"));
    slider.addEventListener("keydown", event => {
      // Leave range commands to the browser instead of letting the deck navigate.
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(event.key)) {
        event.stopPropagation();
      }
    });
    return {
      el, group:"game", stepNav:true,
      experience: { soundtrack: inks },
      ambientInputs: () => mix,
      ...stepper(1, {
        el,
        describe:["Match the generator to the 50/50 data mix. Both optimal real scores become 50 percent."],
        onStep(i) { paint(i === 0 ? 75 : 50, i === 0 ? "initial" : "balanced"); },
      }),
      notes:"What: In this synthetic example with equal source priors, optimal D scores each category using its real share divided by the sum of both source shares.\nWhy: A generated surplus makes A less likely to be real; matching the mixes eliminates that signal on their support.\nWhen: Ask for a prediction at 75/25, then advance to 50/50. Use the slider to explore. This is arithmetic, not a demonstration of neural training or convergence.",
    };
  },
});
