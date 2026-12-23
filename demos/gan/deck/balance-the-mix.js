window.CracktroDeck.slide({
  id: "balance-the-mix",
  scope: true,
  css: `
    .mix-bench { width:100%; height:100%; display:grid; grid-template-rows:minmax(0,1fr) auto; gap:8px; }
    .mix-plot { width:100%; height:100%; }
    .mix-plot :is(.mix-beam,.mix-pan,.mix-stack) { transform-origin:0 0;
      transition:transform 680ms cubic-bezier(.2,.8,.25,1); }
    .mix-controls { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr);
      align-items:center; gap:50px; padding:0 18px; }
    .mix-control label { display:block; font-size:23px; color:var(--gan-model); }
    .mix-range { display:grid; align-items:center; grid-template-columns:auto minmax(0,1fr) auto;
      gap:16px; color:var(--gan-muted); font-size:21px; }
    .mix-range input { box-sizing:border-box; width:100%; min-width:0; height:40px; margin:0; cursor:pointer; }
    .mix-prediction { min-height:84px; border-left:3px solid var(--gan-gold); padding-left:22px; }
    .mix-prediction .mix-mode { color:var(--gan-gold); font-size:21px; }
    .mix-prediction .mix-prompt { font-size:28px; line-height:1.16; }
    .mix-slide.active[data-match="true"] h2 { animation:mix-answer 440ms ease-out both; }
    @keyframes mix-answer { from { opacity:.25; transform:translateY(12px); } }
    .cr-still .mix-plot *, html.motion-off .mix-plot * { transition:none !important; }
    .cr-still.mix-slide h2, html.motion-off .mix-slide h2 { animation:none !important; }
    @media (prefers-reduced-motion:reduce) {
      .mix-plot * { transition:none !important; }
      .mix-slide h2 { animation:none !important; }
    }
  `,
  build({ h, s, stepper, uid, url, frame, inks }) {
    const ink = "var(--gan-ink)", muted = "var(--gan-muted)", data = "var(--gan-data)";
    const model = "var(--gan-model)", gold = "var(--gan-gold)", rule = "var(--gan-rule)";
    const bg = "var(--gan-bg)", panel = "var(--gan-panel)";
    const text = (x, y, value, fill, size, attrs = {}) => s("text", {
      x, y, fill, class:"gan-mono", style:`font-size:${size}px`, ...attrs,
    }, value);
    const centered = { "text-anchor":"middle" };
    const pan = (offset, category, symbol) => {
      const generated = text(-73, 176, "", model, 23, centered);
      const score = text(127, 243, "", gold, 48, { ...centered, "font-weight":800 });
      const stack = s("g", { class:"mix-stack" },
        s("rect", { x:-108, y:-86, width:70, height:86, rx:4, fill:model }),
        s("rect", { x:-108, y:-86, width:70, height:86, fill:url("ticket-edges") }));
      const moving = s("g", { class:"mix-pan" },
        s("path", { d:"M0 0 L-170 137 M0 0 L170 137", fill:"none", stroke:rule, "stroke-width":4 }),
        s("path", { d:"M-185 135 H185 L160 191 H-160 Z", fill:panel, stroke:gold, "stroke-width":3 }),
        s("g", { transform:"translate(0 136)" }, stack,
          s("rect", { x:38, y:-43, width:70, height:43, rx:4, fill:data }),
          s("rect", { x:38, y:-43, width:70, height:43, fill:url("ticket-edges") })),
        s("path", { d:symbol, fill:ink, transform:"translate(0 165)" }),
        generated, text(78, 176, "REAL 50%", data, 23, centered),
        s("path", { d:"M-124 191 V202 M124 191 V202 M-207 202 H207 V260 H-207 Z",
          fill:panel, stroke:rule, "stroke-width":3 }),
        text(-186, 226, `TICKET ${category}`, ink, 21),
        text(-186, 248, "CHANCE IT'S REAL", muted, 17), score,
        s("circle", { r:11, fill:gold }));
      return { generated, stack, moving, score,
        suspended:s("g", { transform:`translate(${offset} 0)` }, moving) };
    };
    const pans = [pan(-440, "A", "M-9 -9 H9 V9 H-9 Z"), pan(440, "B", "M0 -12 L12 0 0 12 -12 0 Z")];
    const beam = s("g", { class:"mix-beam", "data-cr-chart-mark":"" },
      s("path", { d:"M-440 0 H440", stroke:gold, "stroke-width":12, "stroke-linecap":"round" }),
      ...pans.map(({ suspended }) => suspended));
    const plot = s("svg", {
      class:"gan-art mix-plot", viewBox:"0 0 1600 478", role:"img", "data-cr-chart":"",
    },
      s("defs", {}, s("pattern", { id:uid("ticket-edges"), width:70, height:11, patternUnits:"userSpaceOnUse" },
        s("path", { d:"M0 10 H70", stroke:bg, opacity:.55 }))),
      s("rect", { x:18, y:8, width:175, height:39, rx:4, fill:bg, stroke:gold, "stroke-width":2 }),
      text(32, 36, "SYNTHETIC", gold, 24),
      text(1582, 36, "EQUAL PRIORS · EXACT, NO TRAINING", muted, 23, { "text-anchor":"end" }),
      s("path", { d:"M800 120 L713 381 H887 Z", fill:panel, stroke:rule, "stroke-width":4 }),
      s("path", { d:"M665 384 H935", stroke:gold, "stroke-width":5, "stroke-linecap":"round" }),
      s("g", { transform:"translate(800 120)" }, beam, s("circle", { r:17, fill:bg, stroke:gold, "stroke-width":5 })),
      text(800, 452, "REAL SHARE ÷ (REAL SHARE + GENERATED SHARE)", gold, 25, centered));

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
    const question = "Which ticket gives the fake away?";
    const answer = "When the mixes match, the judge can only guess.";
    const el = frame(
      "BEST RESPONSE / TWO CATEGORIES",
      question,
      "An overprinted ticket is more likely to be fake.",
      bench,
      "Goodfellow et al. · Fig. 1(b,d) · Eq. 2 (Prop. 1) & Thm. 1, pp. 3–5",
    );
    el.classList.add("mix-slide");
    const title = el.querySelector("h2"), lead = el.querySelector(".gan-lead");
    const leads = ["An overprinted ticket is more likely to be fake.", "Neither ticket shape gives the fake away any more."];

    const percent = fraction => `${Number((100 * fraction).toFixed(1))}%`;
    let mix;
    const paint = (a, state) => {
      const shares = [a, 100 - a];
      const scores = shares.map(share => 50 / (50 + share));
      const tilt = (50 - a) * .19;
      mix = { "--ink-a": shares[0] / 100, "--ink-b": shares[1] / 100 };
      el.dataset.match = String(a === 50);
      if (title.textContent !== (a === 50 ? answer : question)) title.textContent = a === 50 ? answer : question;
      lead.textContent = leads[a === 50 ? 1 : 0];
      beam.style.transform = `rotate(${tilt}deg)`;
      pans.forEach(({ generated, score, moving, stack }, i) => {
        generated.textContent = `FAKE ${shares[i]}%`;
        score.textContent = percent(scores[i]);
        moving.style.transform = `rotate(${-tilt}deg)`;
        stack.style.transform = `scaleY(${shares[i] / 100})`;
      });
      const result = `Generated A ${shares[0]}%, B ${shares[1]}%. Optimal real scores: A ${percent(scores[0])}, B ${percent(scores[1])}.`;
      slider.value = String(a);
      slider.setAttribute("aria-valuetext", result);
      plot.setAttribute("aria-label", `Synthetic example with equal source priors and fixed 50/50 data. ${result}`);
      mode.textContent = state === "initial" ? "PREDICT" : a === 50 ? "MATCHED MIX" : "EXPLORE";
      prompt.textContent = state === "initial"
        ? "What happens to the scores when we level the scale?"
        : a === 50 ? "Each ticket is now a coin flip: ½ real, ½ fake."
        : `Ticket ${a > 50 ? "B" : "A"} is rarer in the fake batch, so it gets the higher real score.`;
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
        describe:["Level the scale by matching the generator to the 50/50 data mix. Both optimal real scores become 50 percent."],
        onStep(i) { paint(i === 0 ? 75 : 50, i === 0 ? "initial" : "balanced"); },
      }),
      notes:"What: In this synthetic example with equal source priors, optimal D scores a ticket using its real share divided by the sum of both source shares.\nWhy: The heavier pan has more generated tickets and the lower real score. When the mixes match, neither ticket tells the judge which source it came from.\nWhen: Ask for a prediction at 75/25, advance to 50/50, then explore with the slider. This is arithmetic, not neural-network training.",
    };
  },
});
