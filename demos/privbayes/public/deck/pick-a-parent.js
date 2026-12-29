window.CracktroDeck.slide({
  id: "pick-a-parent",
  scope: true,
  css: `
    .pp-art { width:100%; height:566px; display:grid; grid-template-columns:1100px 1fr; gap:44px; }
    .pp-art > svg { width:100%; height:566px; display:block; }
    .pp-wedge { transform-box:fill-box; transform-origin:center; transition:transform .7s ease, stroke-dasharray .7s ease; }
    .pp-arm { transform-box:fill-box; transform-origin:center; transition:transform .5s cubic-bezier(.15,.75,.25,1); }
    .pp-dot { transform-box:fill-box; transform-origin:center; transition:opacity .3s ease, transform .3s ease; }
    .pp-fwheel { transition:opacity .6s ease; }
    .pp-fwheel[data-hidden] { opacity:0; }
    .pp-side { display:grid; grid-template-rows:auto auto; gap:34px; align-content:center; min-width:0; }
    .pp-sens { width:100%; height:190px; display:block; }
    .pp-bar { transform-box:fill-box; transform-origin:left center; transition:transform .8s ease; }
    .pp-reveal { transition:opacity .6s ease; }
    .pp-reveal[data-hidden] { opacity:0; }
    .pp-punch { margin:0; border-inline-start:6px solid var(--blue); padding:4px 0 4px 18px; font:500 27px/1.32 var(--sans); color:var(--ink); }
    .pp-punch b { color:var(--blue); }
  `,
  build({ h, s, svgLabel, stepper, frame, mathButton, uid, paperUrl }) {
    const n = 21574, d = 16;
    const log2 = v => Math.log(v) / Math.LN2;
    const cands = [
      { name: "A", p: [[.45, .05], [.05, .45]], color: "var(--blue)", line: "var(--blue)", ink: "var(--blue)", text: "white" },
      { name: "B", p: [[.35, .15], [.15, .35]], color: "var(--muted)", line: "var(--muted)", ink: "var(--muted)", text: "white" },
      { name: "C", p: [[.25, .25], [.25, .25]], color: "#d3dae1", line: "var(--muted)", ink: "var(--ink)", text: "var(--ink)" },
    ];
    const mi = p => {
      const px = p.map(r => r[0] + r[1]), pp = [p[0][0] + p[1][0], p[0][1] + p[1][1]];
      let sum = 0;
      p.forEach((r, x) => r.forEach((v, c) => { if (v > 0) sum += v * log2(v / (px[x] * pp[c])); }));
      return sum;
    };
    const fScore = p => {
      let best = Infinity;
      for (let mask = 0; mask < 4; mask++) {
        let k0 = 0, k1 = 0;
        [0, 1].forEach(c => { if (mask >> c & 1) k1 += p[1][c]; else k0 += p[0][c]; });
        best = Math.min(best, Math.max(0, .5 - k0) + Math.max(0, .5 - k1));
      }
      return -best;
    };
    cands.forEach(c => { c.I = mi(c.p); c.F = fScore(c.p); });
    const sensI = (1 / n) * log2(n) + ((n - 1) / n) * log2(n / (n - 1));
    const sensF = 1 / n;
    const ratio = sensI / sensF;
    const probs = (eps, key, sens) => {
      const delta = 2 * (d - 1) * sens / eps;
      const top = Math.max(...cands.map(o => o[key]));
      const w = cands.map(c => Math.exp((c[key] - top) / (2 * delta)));
      const total = w.reduce((a, b) => a + b, 0);
      return { delta, p: w.map(v => v / total) };
    };
    const pct = v => v >= .9995 ? ">99.9%" : v < .0005 ? "<0.1%" : `${(v * 100).toFixed(1)}%`;
    const sup = e => String(e).replace(/-/g, "⁻").replace(/\d/g, c => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]);
    const sci = v => { const e = Math.floor(Math.log10(v)); return `${(v / 10 ** e).toFixed(1)} × 10${sup(e)}`; };
    const fmtScore = v => (Math.abs(v) < .0005 ? "0" : v.toFixed(2).replace(/^(-?)0\./, "$1.")).replace("-", "−");

    // Stratified draws: one uniform per 1/24 slice of the wheel, visited in a seeded order,
    // shared by both wheels so the final tallies track the exact odds.
    const DRAWS = 24, PERIOD = 650;
    let seed = 20140622;
    const rand = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    const order = Array.from({ length: DRAWS }, (_, i) => i);
    for (let i = DRAWS - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const us = order.map(k => (k + .5) / DRAWS);

    const R = 118, X0 = 424, PITCH = 24.4;
    const head = svgLabel({ fill: "var(--ink)", "font-size": 28, "font-weight": 750 });
    const lab = svgLabel({ "font-size": 30, "font-weight": 800, "text-anchor": "middle" });
    const small = svgLabel({ "font-size": 23, "font-weight": 650 });
    const wheel = (top, heading, key, sens) => {
      const cx = 130, cy = top + 146;
      const wedges = cands.map(c => s("circle", { cx, cy, r: R / 2, fill: "none", stroke: c.color, "stroke-width": R,
        pathLength: 100, class: "pp-wedge cr-motion", "data-cr-chart-mark": "" }));
      const inner = cands.map(c => lab(cx, cy, "", { fill: c.text }));
      const ball = s("circle", { cx, cy: cy - R + 19, r: 12, fill: "white", stroke: "var(--ink)", "stroke-width": 4 });
      const arm = s("g", { class: "pp-arm cr-motion", "data-cr-chart-mark": "" },
        s("circle", { cx, cy, r: R, fill: "none", stroke: "none" }), ball);
      const rows = cands.map((c, j) => {
        const y = top + 96 + j * 58;
        const dots = Array.from({ length: DRAWS }, (_, i) => s("circle", { cx: X0 + i * PITCH, cy: y, r: 10, fill: c.color,
          stroke: c.line, "stroke-width": 2, class: "pp-dot cr-motion", "data-cr-chart-mark": "" }));
        const slots = Array.from({ length: DRAWS }, (_, i) => s("circle", { cx: X0 + i * PITCH, cy: y, r: 10, fill: "none",
          stroke: "var(--rule)", "stroke-width": 2 }));
        const odds = small(1100, y + 8, "", { fill: c.ink, "text-anchor": "end", "font-weight": 750 });
        const g = s("g", {}, small(300, y + 9, c.name, { fill: c.ink, "font-size": 28, "font-weight": 800 }),
          small(330, y + 8, `${key} ${fmtScore(c[key])}`, { fill: "var(--muted)" }), slots, dots, odds);
        return { g, dots, odds };
      });
      const tally = small(300, top + 262, "", { fill: "var(--muted)" });
      const g = s("g", {}, head(300, top + 40, heading), wedges,
        s("circle", { cx, cy, r: R, fill: "none", stroke: "var(--ink)", "stroke-width": 3 }), inner, arm,
        rows.map(r => r.g), tally);
      let spins = 0, shown = -1, cur = null, epsText = "";
      return {
        g,
        set(e) {
          cur = probs(e, key, sens);
          epsText = `ε = ${e}`;
          let start = 0;
          cur.p.forEach((p, j) => {
            wedges[j].style.strokeDasharray = `${p * 100} 100`;
            wedges[j].style.transform = `rotate(${-90 + start * 360}deg)`;
            const mid = (start + p / 2) * 2 * Math.PI;
            inner[j].setAttribute("x", (cx + Math.sin(mid) * R * .48).toFixed(1));
            inner[j].setAttribute("y", (cy - Math.cos(mid) * R * .48 + 11).toFixed(1));
            inner[j].textContent = p >= .1 ? cands[j].name : "";
            rows[j].odds.textContent = pct(p);
            start += p;
          });
        },
        draw(k) {
          if (k !== shown) { spins += 1; shown = k; }
          const counts = [0, 0, 0];
          for (let i = 0; i <= k; i++) {
            let acc = 0, j = 0;
            while (j < 2 && us[i] >= acc + cur.p[j]) { acc += cur.p[j]; j++; }
            counts[j]++;
          }
          rows.forEach((r, j) => r.dots.forEach((dot, i) => {
            const on = i < counts[j];
            dot.style.opacity = on ? 1 : 0;
            dot.style.transform = `scale(${on ? 1 : .3})`;
          }));
          arm.style.transform = `rotate(${spins * 360 + us[k] * 360}deg)`;
          tally.textContent = `${epsText} · ${k + 1} of ${DRAWS} draws`;
          return counts;
        },
      };
    };
    const wi = wheel(0, "Scored by I (mutual information)", "I", sensI);
    const wf = wheel(290, "Scored by the paper’s F", "F", sensF);
    const fGroup = s("g", { class: "pp-fwheel cr-motion", "data-cr-chart-mark": "" }, wf.g);
    const description = s("desc", { id: uid("desc") });
    const wheels = s("svg", { viewBox: "0 0 1100 566", role: "img", "aria-labelledby": uid("title"), "aria-describedby": uid("desc"),
      "data-cr-chart": "", "data-cr-preview": "visual" },
      s("title", { id: uid("title") }, "Two lottery wheels with 24-draw strips: exponential-mechanism odds of picking each candidate parent pair"),
      description, wi.g, fGroup);

    const W = 560, barMax = 470;
    const sl = svgLabel({ fill: "var(--ink)", "font-size": 24, "font-weight": 650 });
    const barI = s("rect", { x: 0, y: 66, width: barMax, height: 36, rx: 5, fill: "var(--amber)", class: "pp-bar cr-motion", "data-cr-chart-mark": "" });
    const barF = s("rect", { x: 0, y: 146, width: barMax / ratio, height: 36, rx: 5, fill: "var(--amber)", class: "pp-bar cr-motion", "data-cr-chart-mark": "" });
    const sensBlock = s("g", { class: "pp-reveal cr-motion", "data-cr-chart-mark": "" },
      sl(0, 24, "One row moves the score by…", { "font-weight": 750 }),
      sl(0, 58, `I: ${sci(sensI)}`), barI,
      sl(0, 138, `F: 1/n = ${sci(sensF)}`), barF,
      sl(barMax - 10, 93, `${ratio.toFixed(1)}×`, { fill: "white", "text-anchor": "end", "font-size": 26, "font-weight": 800 }));
    const sens = s("svg", { class: "pp-sens", viewBox: `0 0 ${W} 190`, role: "img", "aria-label": `Sensitivity of I is ${ratio.toFixed(1)} times that of F`, "data-cr-chart": "" }, sensBlock);
    const pI05 = probs(.05, "I", sensI).p[0], pF05 = probs(.05, "F", sensF).p[0], pI4 = probs(.4, "I", sensI).p[0];
    const punch = h("p", { class: "pp-punch pp-reveal" },
      "So I’s lottery gets 15.8× wider noise. At ε = 0.05, F still picks A ", h("b", {}, pct(pF05)), "; I needs 8× the ε to match.");
    const art = h("figure", { class: "pp-art" }, wheels, h("div", { class: "pp-side" }, sens, punch));

    let step = 0, start = 0, draw = 0;
    const epsOf = st => st >= 3 ? .05 : .1;
    function paint() {
      const eps = epsOf(step);
      wi.set(eps); wf.set(eps);
      fGroup.toggleAttribute("data-hidden", step < 1);
      sensBlock.toggleAttribute("data-hidden", step < 2);
      barI.style.transform = barF.style.transform = `scaleX(${step >= 2 ? 1 : 0})`;
      punch.toggleAttribute("data-hidden", step < 3);
      drawBalls();
    }
    function drawBalls() {
      const ci = wi.draw(draw), cf = wf.draw(draw);
      const eps = epsOf(step), ri = probs(eps, "I", sensI), rf = probs(eps, "F", sensF);
      description.textContent = `At ε = ${eps}, the I wheel gives pair A ${pct(ri.p[0])}, B ${pct(ri.p[1])}, C ${pct(ri.p[2])}; ` +
        (step >= 1 ? `the F wheel gives A ${pct(rf.p[0])}. After ${draw + 1} draws, I picked A ${ci[0]} times and F ${cf[0]} times.` : `the F wheel is hidden. After ${draw + 1} draws, I picked A ${ci[0]} times.`) +
        " Synthetic candidates; n and d from NLTCS.";
    }
    paint();

    const math = mathButton("Why F's wheel stays lopsided", () => {
      const eps = epsOf(step), ri = probs(eps, "I", sensI), rf = probs(eps, "F", sensF);
      return [
        { text: `At ε = ${eps}, the wheels give Pair A ${pct(ri.p[0])} with I and ${pct(rf.p[0])} with F.` },
        { text: "The exponential mechanism samples each candidate with probability proportional to exp(score / 2Δ). Each of the d − 1 picks gets ε/2(d − 1), so Δ = 2(d − 1)·S/ε, where S is the score’s sensitivity (PDF p. 6, §4.2).",
          math: "Pr[pick] ∝ exp(score / 2Δ),  Δ = 2(d − 1) · S / ε" },
        { text: "Lemma 1 gives the sensitivity of mutual information for a binary attribute; Theorem 2 gives F’s (PDF pp. 6–7). Logs are base 2.",
          math: `S(I) = (1/n)·log₂ n + ((n − 1)/n)·log₂(n/(n − 1)) = ${sensI.toExponential(3)};  S(F) = 1/n = ${sensF.toExponential(3)}` },
        { text: `The ratio is n·S(I) = log₂ n + (n − 1)·log₂(n/(n − 1)) ≈ log₂ n + 1/ln 2 = ${ratio.toFixed(2)} at n = ${n}, so Δ_I is ${ratio.toFixed(1)} times Δ_F.`,
          math: `Δ_I = ${ri.delta.toFixed(4)},  Δ_F = ${rf.delta.toFixed(4)}  (d = ${d}, ε = ${eps})` },
        { text: `At ε = 0.05, I gives Pair A ${pct(pI05)}; it needs ε = 0.4 to reach ${pct(pI4)}, which F reaches (${pct(pF05)}) at ε = 0.05.` },
        { text: "F = −½ · (L1 distance to the nearest joint distribution with maximal mutual information) (Eq. 7, PDF p. 7). Scores beside each strip: A " +
          `I ${cands[0].I.toFixed(3)}, F ${cands[0].F.toFixed(1)}; B I ${cands[1].I.toFixed(3)}, F ${cands[1].F.toFixed(1)}; C I 0, F ${cands[2].F.toFixed(1)}. ` +
          "Both scores rank the pairs the same way and span similar ranges, so the smaller sensitivity is what makes F’s differences dominate the noise." },
        { text: `The three 2×2 pairs are synthetic; a real run compares every attribute–parent combination. The ${DRAWS} ball draws per step are stratified (one per 1/${DRAWS} slice of the wheel, in a seeded order) and shared by both wheels, so each strip’s final tally tracks its odds. Figure 2 (PDF p. 9) reports that networks built with F have higher total mutual information than with I in almost all settings.` },
      ];
    });

    const el = frame("Private learning / Exponential mechanism · SYNTHETIC",
      "With I, the strong parent wins about half the draws; with F, nearly all",
      "Each ball is one private pick; % are exact odds at NLTCS size (n = 21,574, d = 16).",
      art, [math, h("span", { class: "pb-tag" }, "SYNTHETIC CANDIDATES · PAPER'S FORMULAS"),
        h("a", { class: "pb-source", href: paperUrl(6) }, "SIGMOD 2014 · PDF pp. 6–7, 9 · Lem. 1, Thm. 2, Fig. 2")]);

    const st = stepper(3, {
      el,
      describe: [
        "F's wheel appears at ε = 0.1: Pair A fills more than 99.9% of it and takes all 24 draws, against 59.1% and 14 draws on the I wheel.",
        `The cause: one row moves I ${ratio.toFixed(1)} times more than F, so I's lottery gets ${ratio.toFixed(1)} times wider noise.`,
        "Halve ε to 0.05: I's strong pair falls to 46.0% (11 of 24 draws), while F still picks A 97.3% of the time (23 of 24); I needs ε = 0.4 to match.",
      ],
      onStep(next) { step = next; start = window.CracktroDeck.now(); draw = 0; paint(); },
    });
    return {
      graph: { stepMs: 800, stillMs: 0 },
      group: "private", el, stepNav: true,
      notes: "Synthetic candidates, paper's formulas. What: Two lottery wheels whose wedges are the exponential mechanism's exact odds for three synthetic parent pairs, scored with mutual information I and with the paper's F at NLTCS's size; each ball landing stacks a dot on that pair's 24-draw strip.\nWhy: The mechanism's noise is set by each score's sensitivity. One row moves I about 15.8 times more than F at n = 21,574, so the strong pair wins only about half of I's draws while it wins almost all of F's.\nWhen: Let the I ball land a few times and ask for a prediction, reveal F, show the sensitivity bars as the cause, then halve ε for the punchline.",
      ...st,
      enter(dir) { start = window.CracktroDeck.now(); draw = 0; st.enter(dir); },
      tick(t) {
        if (window.CracktroDeck.reducedMotion()) { if (draw !== DRAWS - 1) { draw = DRAWS - 1; drawBalls(); } return; }
        const next = Math.max(0, Math.min(DRAWS - 1, Math.floor((t - start) / PERIOD)));
        if (next !== draw) { draw = next; drawBalls(); }
      },
      still() { draw = DRAWS - 1; drawBalls(); },
    };
  },
});
