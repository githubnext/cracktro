window.CracktroDeck.slide({
  id: "balance-the-mix",
  scope: true,
  css: `
    .mix-bench { width:100%; height:100%; display:grid; grid-template-rows:minmax(0,1fr) auto; gap:10px; }
    .mix-plot { width:100%; height:100%; }
    .mix-plot .mix-number { font-variant-numeric:tabular-nums; }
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
    const TRACK = 232;
    const ink = "var(--gan-ink)", muted = "var(--gan-muted)", data = "var(--gan-data)";
    const model = "var(--gan-model)", gold = "var(--gan-gold)", rule = "var(--gan-rule)";
    const bg = "var(--gan-bg)", panel = "var(--gan-panel)";
    const text = (x, y, value, fill, size, attrs = {}) => s("text", {
      x, y, fill, class:"gan-mono", style:`font-size:${size}px`, ...attrs,
    }, value);
    const track = sY => s("rect", { y:sY - 5, width:TRACK, height:10, rx:5, fill:rule });
    const bar = (sY, color, movable = true) => s("rect", {
      y:sY - 5, width:movable ? TRACK : TRACK / 2, height:10, rx:5, fill:color,
      ...(movable ? { class:"mix-mark", "data-cr-chart-mark":"" } : {}),
    });
    const endpoint = (d, color) => s("path", {
      d, fill:color, stroke:panel, "stroke-width":3,
      class:"mix-mark", "data-cr-chart-mark":"",
    });
    const card = (x, category) => {
      const generated = text(719, 190, "", model, 34, { class:"gan-mono mix-number", "text-anchor":"end" });
      const score = text(719, 282, "", gold, 54, { class:"gan-mono mix-number", "text-anchor":"end" });
      const fakeBar = bar(0, model);
      const fakeMark = endpoint("M0 -15 L15 0 L0 15 L-15 0 Z", model);
      const scoreBar = bar(0, gold);
      const scoreMark = endpoint("M-12 -12 H12 V12 H-12 Z", gold);
      const el = s("g", { transform:`translate(${x} 65)` },
        s("path", { d:"M0 0 H708 L758 50 V350 H0 Z", fill:panel, stroke:rule, "stroke-width":2 }),
        s("path", { d:"M708 0 V50 H758 M30 78 H724 M30 222 H724",
          fill:"none", stroke:rule, "stroke-width":2 }),
        text(32, 54, `CATEGORY ${category}`, ink, 37),
        s("circle", { cx:46, cy:119, r:14, fill:data }),
        text(75, 129, "DATA SHARE", data, 24),
        s("g", { transform:"translate(286 119)" },
          track(0), bar(0, data, false),
          s("circle", { cx:TRACK / 2, cy:0, r:14, fill:data, stroke:panel, "stroke-width":3 })),
        text(719, 130, "50%", data, 34, { "text-anchor":"end" }),
        s("path", { d:"M46 164 L61 179 L46 194 L31 179 Z", fill:model }),
        text(75, 189, "GEN. SHARE", model, 24),
        s("g", { transform:"translate(286 179)" }, track(0), fakeBar, fakeMark),
        generated,
        text(32, 271, "D* REAL SCORE", gold, 25),
        s("g", { transform:"translate(286 263)" },
          track(0), scoreBar, scoreMark,
          ...[0, 50, 100].map(at => text(TRACK * at / 100, 47, `${at}%`, muted, 20, { "text-anchor":"middle" }))),
        score);
      return { el, generated, score, fakeBar, fakeMark, scoreBar, scoreMark };
    };
    const cards = [card(18, "A"), card(824, "B")];
    const plot = s("svg", {
      class:"gan-art mix-plot", viewBox:"0 0 1600 466", role:"img", "data-cr-chart":"",
    },
      s("rect", { x:18, y:6, width:175, height:39, rx:4, fill:gold }),
      text(32, 34, "SYNTHETIC", bg, 24),
      text(212, 34, "EQUAL CHANCE OF REAL OR GENERATED", muted, 24),
      text(1582, 34, "EXACT CALCULATION · NO TRAINING", muted, 24, { "text-anchor":"end" }),
      ...cards.map(({ el }) => el),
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
      "Balance the mix",
      "What does the optimal judge score when the data and generator mixes match?",
      bench,
      "Goodfellow et al. · Fig. 1(b,d) · Eq. 2 (Prop. 1) & Thm. 1, pp. 3–5",
    );

    const percent = fraction => `${Number((100 * fraction).toFixed(1))}%`;
    let mix;
    const paint = (a, state) => {
      const shares = [a, 100 - a];
      mix = { "--ink-a": shares[0] / 100, "--ink-b": shares[1] / 100 };
      const scores = shares.map(share => 50 / (50 + share));
      cards.forEach((card, i) => {
        const share = shares[i] / 100;
        const score = scores[i];
        card.generated.textContent = `${shares[i]}%`;
        card.score.textContent = percent(score);
        card.fakeBar.style.transform = `scaleX(${share})`;
        card.fakeMark.style.transform = `translateX(${TRACK * share}px)`;
        card.scoreBar.style.transform = `scaleX(${score})`;
        card.scoreMark.style.transform = `translateX(${TRACK * score}px)`;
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
