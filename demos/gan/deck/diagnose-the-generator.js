window.CracktroDeck.slide({
  id: "diagnose-the-generator",
  scope: true,
  css: `
    .gan-diagnose-art .dg-panel { fill:#211337; stroke:#594572; stroke-width:2; }
    .gan-diagnose-art .dg-strip { fill:#1a102f; stroke:#594572; stroke-width:2; }
    .gan-diagnose-art .dg-rule { fill:none; stroke:#65517e; stroke-width:2; }
    .gan-diagnose-art .dg-midline { stroke:#65517e; stroke-width:2; stroke-dasharray:3 7; }
    .gan-diagnose-art .dg-trace {
      fill:none; stroke:currentColor; stroke-width:4; stroke-linecap:round; stroke-linejoin:round;
    }
    .gan-diagnose-art[data-beat="1"] .dg-trace {
      stroke-dasharray:1; animation:dg-scan 740ms cubic-bezier(.15,.55,.3,1) both;
    }
    .gan-diagnose-art .dg-gap { opacity:.45; }
    .gan-diagnose-art[data-coverage] .dg-gap { opacity:1; transition:opacity 520ms ease-out; }
    .gan-diagnose-art[data-coverage] .dg-steady { stroke:currentColor; stroke-width:3; }
    .gan-diagnose-art .dg-label { font-size:22px; }
    .gan-diagnose-art .dg-name { font-size:39px; font-weight:800; }
    .gan-diagnose-art .dg-mode { font-size:26px; font-weight:650; }
    .gan-diagnose-art .dg-score { font-size:123px; font-weight:850; letter-spacing:-.06em; }
    .gan-diagnose-art .dg-headline { font-size:41px; font-weight:800; }
    .gan-diagnose-art .dg-detail { font-size:29px; }
    .gan-diagnose-art .dg-instruction { visibility:hidden; }
    .gan-diagnose-art .dg-instruction[data-current] { visibility:visible; }
    .gan-diagnose-art .dg-fresh { visibility:hidden; }
    .gan-diagnose-art[data-fresh-judge] .dg-fresh { visibility:visible; }
    .gan-diagnose-art[data-fresh-judge] .dg-probe { visibility:hidden; }
    .gan-diagnose-art[data-fresh-judge] .dg-judge-panel { stroke:var(--gan-gold); }
    .gan-diagnose-art .dg-test-wire { stroke:var(--gan-gold); stroke-width:3; fill:none; }
    .gan-diagnose-art[data-beat="2"] .dg-test-wire { stroke-dasharray:1; animation:dg-scan 620ms ease-out both; }
    .gan-diagnose-art [data-current] .dg-takeaway { animation:dg-register 460ms ease-out both; }
    @keyframes dg-scan { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    @keyframes dg-register { from { transform:translateY(12px); opacity:.2; } to { transform:none; opacity:1; } }
    :is(.cr-still,.still,.motion-off) .gan-diagnose-art :is(.dg-trace,.dg-test-wire,.dg-gap,.dg-takeaway) {
      animation:none !important; transition:none !important; stroke-dasharray:none;
    }
    @media (prefers-reduced-motion: reduce) {
      .gan-diagnose-art :is(.dg-trace,.dg-test-wire,.dg-gap,.dg-takeaway) {
        animation:none !important; transition:none !important; stroke-dasharray:none;
      }
    }
    .gan-diagnose-source { display:flex; flex-wrap:wrap; gap:.3em 1em; align-items:baseline; }
  `,
  build: ({ h, s, stepper, uid, url, frame }) => {
    const text = (x, y, label, cls, anchor = "start") =>
      s("text", { x, y, class: cls, "text-anchor": anchor }, label);
    const mono = (x, y, label, color = "", anchor = "start") =>
      text(x, y, label, `gan-mono dg-label ${color}`, anchor);
    const samples = [
      [[44, 44, 40, 43, 41, 46, 43, 44, 41, 42, 44, 45, 41, 43, 40, 45, 44, 42, 44],
        [44, 45, 43, 39, 13, 30, 39, 43, 44, 42, 46, 38, 9, 20, 33, 39, 43, 44, 43],
        [44, 42, 45, 41, 45, 32, 12, 24, 37, 43, 43, 39, 16, 25, 34, 41, 43, 44, 42]],
      [[45, 42, 42, 43, 45, 41, 43, 42, 42, 45, 43, 46, 44, 41, 43, 44, 40, 43, 43],
        [44, 45, 37, 12, 25, 37, 40, 44, 40, 44, 45, 40, 28, 8, 24, 35, 40, 43, 44],
        [44, 43, 45, 45, 34, 8, 20, 26, 39, 43, 44, 43, 44, 32, 17, 26, 38, 42, 43]],
    ];
    const traces = [
      s("path", { class: "dg-trace", "data-cr-chart-mark": "", pathLength: 1 }),
      s("path", { class: "dg-trace", "data-cr-chart-mark": "", pathLength: 1 }),
      s("path", { class: "dg-trace", "data-cr-chart-mark": "", pathLength: 1 }),
    ];
    const gapLabel = mono(325, 45, "NONE SHOWN", "gan-model", "middle");
    const collectionLabels = [mono(26, 41, "01 / REAL", "gan-data"), mono(26, 41, "02 / GENERATED", "gan-model")];
    const bank = (index, label, color, steady, bursty) => s("g", {
      transform: `translate(${16 + 554 * index} 12)`, "data-cr-chart": "",
    },
      s("path", { class: "dg-panel", d: "M0 0H510L530 20V334H0Z" }),
      collectionLabels[index],
      text(26, 88, label, "dg-name"),
      s("path", { class: "dg-rule", d: "M26 109H504" }),
      ...[["Steady", 129, steady], ["Bursty", 213, bursty]].map(([mode, y, trace], row) =>
        s("g", { transform: `translate(0 ${y})` },
          text(27, 45, mode, "dg-mode"),
          s("rect", { x: 150, width: 350, height: 70, rx: 5, class: `dg-strip ${color}${row === 0 ? " dg-steady" : ""}` }),
          trace ? s("g", { class: color, transform: "translate(162 0)" },
            s("path", { d: "M0 44H324", class: "dg-midline" }), trace)
            : s("g", {}, s("rect", { class: "dg-gap", x: 152, y: 2, width: 346, height: 66, rx: 4, fill: url("empty-regime") }),
              gapLabel))),
      mono(26, 313, "SAME AMPLITUDE SCALE", "gan-muted"),
      mono(500, 313, "TIME →", "gan-muted", "end"));
    const judge = s("g", { transform: "translate(1124 12)" },
      s("path", { class: "dg-panel dg-judge-panel", d: "M0 0H440L460 20V334H0Z" }),
      mono(26, 41, "03 / TRAINING DISCRIMINATOR", "gan-gold"),
      text(21, 166, "≈50%", "gan-gold dg-score"),
      mono(28, 207, "ACCURACY · BALANCED TEST", "gan-muted"),
      s("path", { class: "dg-rule", d: "M26 228H434" }),
      s("g", { class: "dg-probe" },
        text(27, 271, "Near chance.", "dg-detail"),
        text(27, 307, "Is it missing something?", "dg-detail gan-muted")),
      s("g", { class: "dg-fresh" },
        mono(27, 269, "TRAIN A FRESH D", "gan-gold"),
        s("path", { class: "dg-test-wire", d: "M28 306H77l-8 -7m8 7l-8 7", pathLength: 1 }),
        mono(91, 314, "NEW BALANCED HOLDOUT", "gan-gold")));
    const instructions = [
      s("g", { class: "dg-instruction" },
        mono(43, 415, "PREDICT / SYNTHETIC TELEMETRY", "gan-gold"),
        text(42, 470, "Which check exposes a missing regime without trusting D?", "dg-headline"),
        text(44, 526, "A · Check regime coverage", "dg-detail gan-data"),
        text(582, 526, "B · Test a fresh discriminator", "dg-detail gan-gold")),
      s("g", { class: "dg-instruction" },
        mono(43, 415, "01 / COVERAGE TEST", "gan-data"),
        text(42, 467, "Count steady and bursty runs without D.", "dg-headline"),
        text(44, 513, "Compare many fresh G samples with held-out real data. Use the same rule to label both.", "dg-detail"),
        text(44, 550, "If steady runs still don’t show up in G, that’s evidence of low diversity.", "dg-detail gan-model")),
      s("g", { class: "dg-instruction" },
        mono(43, 415, "02 / JUDGE TEST", "gan-gold"),
        text(42, 467, "Score a fresh discriminator on a new balanced holdout.", "dg-headline"),
        text(44, 513, "Reliably above chance? The old judge missed a difference between the sources.", "dg-detail"),
        text(44, 550, "Still at chance? That doesn’t establish coverage. Both problems can coexist.", "dg-detail gan-muted")),
      s("g", { class: "dg-instruction" },
        mono(43, 415, "03 / TAKE HOME", "gan-gold"),
        ...[
          [43, "Sampling", "gan-model", "Forward pass; no Markov chain"],
          [583, "Coverage", "gan-data", "Check regimes against real data"],
          [1110, "Likelihood", "gan-gold", "No explicit density to score"],
        ].map(([x, title, color, detail]) => s("g", { class: "dg-takeaway" },
          text(x, 482, title, `dg-headline ${color}`), text(x, 530, detail, "dg-detail"))),
        text(532, 482, "≠", "dg-headline gan-muted", "middle"),
        text(1058, 482, "≠", "dg-headline gan-muted", "middle")),
    ];
    const art = s("svg", { class: "gan-art gan-diagnose-art", viewBox: "0 0 1600 580", role: "img" },
      s("defs", {}, s("pattern", { id: uid("empty-regime"), width: 14, height: 14, patternUnits: "userSpaceOnUse" },
        s("path", { d: "M-2 2L2 -2 M0 14L14 0 M12 16L16 12", stroke: "var(--gan-model)", "stroke-width": 2, opacity: .36 }))),
      bank(0, "Real telemetry", "gan-data", traces[0], traces[1]),
      bank(1, "Generator samples", "gan-model", null, traces[2]),
      judge,
      s("path", { class: "dg-panel", d: "M16 371H1564L1584 391V567H16Z" }),
      s("path", { d: "M17 372V566", stroke: "var(--gan-gold)", "stroke-width": 5 }),
      ...instructions);
    const el = frame("TRANSFER / SYNTHETIC TELEMETRY", "A chance score can’t diagnose the generator",
      "Real traces include steady runs and bursts. The generated bursts look plausible. What do you check next?", art,
      h("div", { class: "gan-diagnose-source" },
        h("span", {}, "Chance: a matched mix with optimal D, or a weak judge."),
        h("a", { href: "https://arxiv.org/pdf/1406.2661v1#page=5", target: "_blank", rel: "noopener noreferrer",
          "aria-label": "Goodfellow et al. (2014), Theorem 1, PDF page 5 (opens in a new tab)" }, "Thm. 1, p. 5"),
        h("a", { href: "https://arxiv.org/pdf/1406.2661v1#page=7", target: "_blank", rel: "noopener noreferrer",
          "aria-label": "Goodfellow et al. (2014), Table 2, PDF page 7 (opens in a new tab)" }, "Table 2, p. 7")));
    const scenario = "Synthetic telemetry: real steady and bursty traces, generated plausible bursts but no steady examples shown. The training discriminator scores about 50 percent on a balanced test.";
    const describe = [
      "Check coverage independently of D. Label many fresh generator samples and held-out real runs by the same regime rule. Missing steady runs suggest low diversity.",
      "Train a fresh discriminator and test it on a separate balanced holdout of real and generated samples. Reliably above chance suggests the old judge missed a difference; chance does not establish coverage.",
      "Sampling, coverage, and likelihood are different. A GAN samples via a forward pass without a Markov chain and supplies no explicit likelihood. Check coverage separately.",
    ];
    return {
      el, group: "evidence",
      experience: { soundtrack: false },
      notes: "What: Apply the lesson to synthetic telemetry with steady and bursty regimes.\nWhy: A weak judge and missing diversity can coexist; chance accuracy does not tell them apart.\nWhen: Pause for a prediction; reveal the coverage test, a held-out test of a fresh judge, then the three distinct questions.",
      ...stepper(3, { el, describe, onStep(i) {
        art.dataset.beat = String(i);
        art.toggleAttribute("data-coverage", i >= 1);
        art.toggleAttribute("data-fresh-judge", i >= 2);
        instructions.forEach((instruction, index) => instruction.toggleAttribute("data-current", index === i));
        collectionLabels[0].textContent = i ? "01 / HELD-OUT REAL" : "01 / REAL";
        collectionLabels[1].textContent = i ? "02 / FRESH OUTPUT" : "02 / GENERATED";
        gapLabel.textContent = i ? "CHECK THIS GAP" : "NONE SHOWN";
        samples[i ? 1 : 0].forEach((trace, index) => {
          traces[index].setAttribute("d", trace.map((y, x) => `${x ? "L" : "M"}${x * 18} ${y}`).join(" "));
        });
        art.setAttribute("aria-label", `${scenario} ${i ? describe[i - 1] :
          "Predict: which check exposes a missing regime without trusting the discriminator, a coverage check or a fresh judge?"}`);
      } }),
    };
  },
});
