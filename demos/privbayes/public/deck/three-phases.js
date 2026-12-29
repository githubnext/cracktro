window.CracktroDeck.slide({
  id: "three-phases",
  scope: true,
  css: `
    .tp-art { width:100%; height:566px; }
    .tp-art > svg { display:block; width:100%; height:100%; }
    .tp-art .tp-tank-fill { transform-box:fill-box; transform-origin:center bottom;
      --cr-tween:transform 1600ms linear; transition:var(--cr-tween); }
    .tp-art .tp-edge { fill:none; stroke:var(--blue); stroke-width:5;
      --cr-tween:stroke-dashoffset 650ms ease var(--d, 0ms), opacity 300ms ease var(--d, 0ms); transition:var(--cr-tween); }
    .tp-art .tp-cand { fill:none; stroke:var(--muted); stroke-width:2.5; stroke-dasharray:4 7; transition:opacity 500ms ease; }
    .tp-art .tp-node circle { fill:white; stroke:var(--ink); stroke-width:3; }
    .tp-art .tp-bar { transform-box:fill-box; transform-origin:center bottom;
      --cr-tween:transform 900ms cubic-bezier(.2,.7,.2,1); transition:var(--cr-tween); }
    .tp-art .tp-dot { --cr-tween:transform 220ms linear, opacity 420ms ease; transition:var(--cr-tween); }
    .tp-art .tp-fade { --cr-tween:opacity 420ms ease; transition:var(--cr-tween); }
    .tp-art .tp-handle { transform-box:fill-box; transform-origin:center;
      --cr-tween:transform 500ms ease; transition:var(--cr-tween); }
  `,
  build({ h, s, svgLabel, stepper, frame, mathButton, uid, url, paperUrl }) {
    const n = 200, eps = 1, d = 4, k = 2, MAX = 600, RATE = 40;
    const CHIP_EVERY = 3, TRAVEL = 1100, POOL = 10;
    const scale = 4 * (d - k) / (n * eps);
    const trueABC = [46, 14, 10, 30, 12, 8, 20, 60].map(v => v / n);
    const trueACD = [40, 16, 30, 14, 10, 22, 18, 50].map(v => v / n);
    let seed = 20140622;
    const rand = () => {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    const laplace = b => { const u = rand() - .5; return -b * Math.sign(u) * Math.log(1 - 2 * Math.abs(u)); };
    const noisy = table => {
      const raw = table.map(v => Math.max(0, v + laplace(scale)));
      const sum = raw.reduce((a, b) => a + b, 0);
      return raw.map(v => v / sum);
    };
    const pABC = noisy(trueABC), pACD = noisy(trueACD);
    const pick = p => rand() < p ? 1 : 0;
    const cond = (p, fixed, bit) => {
      let num = 0, den = 0;
      p.forEach((v, i) => {
        const bits = [i >> 2 & 1, i >> 1 & 1, i & 1];
        if (fixed.every(([pos, val]) => bits[pos] === val)) { den += v; if (bits[bit]) num += v; }
      });
      return den ? num / den : .5;
    };
    const rows = [];
    for (let i = 0; i < MAX; i++) {
      const a = pick(cond(pABC, [], 0));
      const b = pick(cond(pABC, [[0, a]], 1));
      const c = pick(cond(pABC, [[0, a], [1, b]], 2));
      const dd = pick(cond(pACD, [[0, a], [1, c]], 2));
      rows.push([a, b, c, dd]);
    }
    // Prefix tallies so any sample count m is an O(8) lookup.
    const tallyABC = [new Array(8).fill(0)], tallyACD = [new Array(8).fill(0)];
    rows.forEach(([a, b, c, dd], i) => {
      const x = tallyABC[i].slice(), y = tallyACD[i].slice();
      x[a * 4 + b * 2 + c]++; y[a * 4 + c * 2 + dd]++;
      tallyABC.push(x); tallyACD.push(y);
    });

    const small = svgLabel({ fill: "var(--muted)", "font-size": 19, "font-weight": 600 });
    const head = svgLabel({ fill: "var(--ink)", "font-size": 23, "font-weight": 740 });
    const center = { "text-anchor": "middle" };
    const mark = (el, cls) => { el.setAttribute("class", `${cls} cr-motion`); el.setAttribute("data-cr-chart-mark", ""); return el; };
    const fadeIn = (el, on) => { el.style.opacity = on ? "1" : "0"; };

    // Upstream: the real data and the ε tank.
    const cyl = s("g", {},
      s("path", { d: "M25 34 V128 A70 16 0 0 0 165 128 V34", fill: "var(--wash)", stroke: "var(--ink)", "stroke-width": 3 }),
      s("ellipse", { cx: 95, cy: 34, rx: 70, ry: 16, fill: "white", stroke: "var(--ink)", "stroke-width": 3 }),
      head(95, 90, "real data", center), small(95, 118, `n = ${n}`, center));
    const TX = 35, TW = 120, TY = 225, TH = 280;
    const tankFill = mark(s("rect", { x: TX, y: TY, width: TW, height: TH, rx: 6, fill: "var(--amber)", opacity: .8 }), "tp-tank-fill");
    const tank = s("g", {},
      head(TX + TW / 2, TY - 16, "budget ε", center),
      s("rect", { x: TX, y: TY, width: TW, height: TH, rx: 6, fill: "var(--sand)" }), tankFill,
      [1, 2, 3, 4, 5].map(i => s("line", { x1: TX, x2: TX + (i === 3 ? TW + 10 : 22), y1: TY + i * TH / 6, y2: TY + i * TH / 6,
        stroke: "var(--ink)", "stroke-width": i === 3 ? 2.5 : 1.5, "stroke-dasharray": i === 3 ? "6 5" : null })),
      s("rect", { x: TX, y: TY, width: TW, height: TH, rx: 6, fill: "none", stroke: "var(--ink)", "stroke-width": 3 }));

    // Pipes: data along the top, ε fuel along the bottom. Each pipe is a grey casing plus a flowing overlay.
    const pipe = (dd, w) => s("path", { d: dd, fill: "none", stroke: "var(--rule)", "stroke-width": w, "stroke-linejoin": "round" });
    const flow = (dd, color, w, dash) => mark(s("path", { d: dd, fill: "none", stroke: color, "stroke-width": w, "stroke-dasharray": dash, "stroke-linejoin": "round" }), "tp-fade");
    const FY = 528, LX = 485, NX = 960, SXR = 1295;
    const dataD = `M165 82 H${NX} M${LX} 82 V120 M${NX} 82 V120`;
    const F0 = `M${TX + TW / 2} ${TY + TH} V${FY}`;
    const fuelLearn = flow(`${F0} H${LX} V472`, "var(--amber)", 8, "16 10"), fuelNoise = flow(`${F0} H${NX} V472`, "var(--amber)", 8, "16 10");
    const dataLearn = flow(`M165 82 H${LX} V120`, "var(--ink)", 5, "3 11"), dataNoise = flow(`M165 82 H${NX} V120`, "var(--ink)", 5, "3 11");
    [dataLearn, dataNoise].forEach(el => el.setAttribute("stroke-linecap", "round"));
    // The data tap next to the cylinder, and the closed valve before the sampler.
    const tapHandle = mark(s("rect", { x: 186, y: 76, width: 44, height: 12, rx: 4, fill: "var(--ink)" }), "tp-handle");
    const tapShut = s("g", { class: "tp-fade" }, head(236, 62, "tap shut", { "font-size": 21 }));
    const tap = s("g", {}, s("circle", { cx: 208, cy: 82, r: 18, fill: "white", stroke: "var(--ink)", "stroke-width": 3 }), tapHandle);
    const VX = 1160;
    const valve = s("g", {},
      s("path", { d: `M${VX - 18} ${FY - 16} L${VX + 18} ${FY + 16} V${FY - 16} L${VX - 18} ${FY + 16} Z`, fill: "white", stroke: "var(--ink)", "stroke-width": 3, "stroke-linejoin": "round" }),
      s("line", { x1: VX, x2: VX, y1: FY, y2: FY - 30, stroke: "var(--ink)", "stroke-width": 4 }),
      s("line", { x1: VX - 16, x2: VX + 16, y1: FY - 30, y2: FY - 30, stroke: "var(--ink)", "stroke-width": 5, "stroke-linecap": "round" }));
    const dry = s("g", { class: "tp-fade" }, head(VX + 30, FY - 34, "0 ε", { fill: "var(--amber)" }), small(VX + 30, FY - 12, "dry", {}));
    const spent = [LX, NX].map(x => s("g", { class: "tp-fade" }, head(x + 14, FY - 26, "ε/2", { fill: "var(--amber)" })));

    // Stage 1: learn the network. Three exponential-mechanism picks, ε/6 each.
    const box = (x, w, title, y = 120, hh = 352) => s("g", {},
      s("rect", { x, y, width: w, height: hh, rx: 18, fill: "white", stroke: "var(--ink)", "stroke-width": 2.5 }),
      head(x + 20, y + 34, title, { fill: "var(--blue)" }));
    const pos = { A: [LX, 200], B: [372, 302], C: [598, 302], D: [LX, 404] };
    const picks = [[["A", "B"]], [["A", "C"], ["B", "C"]], [["A", "D"], ["C", "D"]]];
    const cands = [["A", "B"], ["A", "C"], ["A", "D"], ["B", "C"], ["B", "D"], ["C", "D"]];
    const seg = (a, b, r0, r1) => {
      const [x1, y1] = pos[a], [x2, y2] = pos[b];
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
      return { dd: `M${(x1 + dx / len * r0).toFixed(1)} ${(y1 + dy / len * r0).toFixed(1)} L${(x2 - dx / len * r1).toFixed(1)} ${(y2 - dy / len * r1).toFixed(1)}`, L: len - r0 - r1 };
    };
    const candEls = cands.map(([a, b]) => s("path", { d: seg(a, b, 32, 32).dd, class: "tp-cand" }));
    const marker = s("marker", { id: uid("arrow"), viewBox: "0 0 12 12", refX: 11, refY: 6, markerWidth: 14, markerHeight: 14,
      markerUnits: "userSpaceOnUse", orient: "auto" }, s("path", { d: "M0 0 L12 6 L0 12 Z", fill: "var(--blue)" }));
    const edgeEls = picks.map((group, gi) => group.map(([a, b]) => {
      const { dd, L } = seg(a, b, 32, 36);
      const el = mark(s("path", { d: dd, "stroke-dasharray": `${L.toFixed(1)} ${(L + 20).toFixed(1)}`, "marker-end": url("arrow") }), "tp-edge");
      el.dataset.len = L.toFixed(1);
      el.dataset.pick = String(gi);
      return el;
    })).flat();
    const nodes = Object.entries(pos).map(([name, [x, y]]) => s("g", { class: "tp-node" },
      s("circle", { cx: x, cy: y, r: 28 }), head(x, y + 9, name, { ...center, "font-size": 27 })));
    const pickText = small(270, 456, "", { fill: "var(--ink)" });

    // Stage 2: noisy marginals with dashed true shares and sampled-share dots.
    const CX = 782, BW = 36, GAP = 10, HMAX = 92;
    const chart = (y0, title, truth, noisyP) => {
      const yv = v => HMAX * Math.min(v / .4, 1);
      const bars = [], dots = [];
      const g = s("g", {},
        small(CX, y0 - HMAX - 8, title, { fill: "var(--ink)" }),
        s("line", { x1: CX, x2: CX + 8 * (BW + GAP) - GAP, y1: y0, y2: y0, stroke: "var(--muted)", "stroke-width": 2 }),
        truth.map((v, i) => {
          const x = CX + i * (BW + GAP);
          const bar = mark(s("rect", { x, y: y0 - HMAX, width: BW, height: HMAX, fill: "var(--blue)", opacity: .85 }), "tp-bar");
          bar.dataset.v = String(yv(noisyP[i]) / HMAX);
          bars.push(bar);
          const dot = mark(s("circle", { cx: x + BW / 2, cy: 0, r: 7.5, fill: "var(--ink)", stroke: "white", "stroke-width": 2.5 }), "tp-dot");
          dots.push(dot);
          return s("g", {}, bar,
            s("rect", { x: x + 2, y: y0 - yv(v), width: BW - 4, height: yv(v), fill: "none", stroke: "var(--ink)", "stroke-width": 2.2, "stroke-dasharray": "5 4" }),
            dot);
        }));
      return { g, bars, dots, y0, yv };
    };
    const abc = chart(300, "Pr*[A, B, C]", trueABC, pABC);
    const acd = chart(448, "Pr*[A, C, D]", trueACD, pACD);

    // Stage 3: the sampler pumps rows out to the right.
    const sampler = s("g", {},
      box(1215, 160, "3 · sample", 200, 192),
      small(1295, 290, "A → B", center), small(1295, 316, "→ C → D", center));
    const SX0 = 1388, SX1 = 1580, SY = 288;
    const chips = Array.from({ length: POOL }, () => {
      const cells = [0, 1, 2, 3].map(j => s("rect", { x: j * 17, y: 0, width: 14, height: 14, rx: 2, stroke: "var(--ink)", "stroke-width": 1.5, fill: "white" }));
      const g = s("g", { opacity: 0 }, cells);
      return { g, cells, k: -1 };
    });
    const rowsNum = s("text", { x: 1520, y: 250, "text-anchor": "middle", fill: "var(--blue)", "font-size": 36, "font-weight": 760, "font-family": "var(--mono)" }, "0");
    const out = s("g", { class: "tp-fade" },
      small(1520, 205, "synthetic rows", center), rowsNum,
      s("text", { x: 1520, y: 412, "text-anchor": "middle", fill: "var(--ink)", "font-size": 96, "font-weight": 800, "font-family": "var(--mono)" }, "0"),
      head(1520, 472, "reads of real data", center));

    const description = s("desc", { id: uid("desc") });
    const pipeline = s("g", { "data-cr-chart": "" },
      pipe(`${F0} H${SXR} V392`, 16), pipe(dataD, 12),
      fuelLearn, fuelNoise, dataLearn, dataNoise,
      cyl, tank, tap, tapShut,
      box(250, 470, "1 · learn network"), candEls, edgeEls, nodes, pickText,
      box(762, 398, "2 · noise marginals"), abc.g, acd.g,
      valve, dry, spent, sampler, chips.map(c => c.g), out,
      small(782, 560, "dashed: true share · bar: noisy share · dot: sampled rows", { "font-size": 17 }));
    const svg = s("svg", { viewBox: "0 0 1656 566", role: "img", "aria-labelledby": uid("title"), "aria-describedby": uid("desc") },
      s("title", { id: uid("title") }, "A metered pipeline: the ε tank pays for learning and noise, then runs dry while the sampler keeps producing rows"),
      description, s("defs", {}, marker), pipeline);
    svg.setAttribute("data-cr-preview", "visual");

    let step = 0, start = 0, lastT = -1e9, shown = -1, settled = false;
    const level = [5 / 6, 1 / 2, 0, 0];
    function setDots(m) {
      if (m === shown) return;
      shown = m;
      rowsNum.textContent = String(m);
      [[abc, tallyABC[m]], [acd, tallyACD[m]]].forEach(([c, tally]) => c.dots.forEach((dot, i) => {
        dot.style.transform = `translateY(${c.y0 - (m ? c.yv(tally[i] / m) : 0)}px)`;
      }));
    }
    function setChips(elapsed) {
      const last = Math.floor(MAX / CHIP_EVERY) - 1;
      const kNow = Math.min(last, Math.floor(elapsed / (RATE * CHIP_EVERY)));
      chips.forEach(c => c.g.setAttribute("opacity", 0));
      const place = (c, kk, x) => {
        if (c.k !== kk) {
          c.k = kk;
          rows[kk * CHIP_EVERY].forEach((v, j) => c.cells[j].setAttribute("fill", v ? "var(--blue)" : "white"));
        }
        c.g.setAttribute("transform", `translate(${x.toFixed(1)} ${(SY + ((kk % 3) - 1) * 22).toFixed(1)})`);
      };
      if (elapsed >= MAX * RATE + TRAVEL) {
        // Settled still: rows keep leaving the sampler at an even spacing.
        chips.slice(0, 5).forEach((c, i) => { place(c, last - i, SX0 + (SX1 - SX0) * (.05 + i * .24)); c.g.setAttribute("opacity", 1); });
        return;
      }
      for (let kk = Math.max(0, kNow - POOL + 1); kk <= kNow; kk++) {
        const age = (elapsed - kk * RATE * CHIP_EVERY) / TRAVEL;
        if (age < 0 || age > 1) continue;
        const c = chips[kk % POOL];
        place(c, kk, SX0 + (SX1 - SX0) * age);
        c.g.setAttribute("opacity", age > .8 ? ((1 - age) * 5).toFixed(2) : 1);
      }
    }
    function render(elapsed) {
      const off = -Math.floor(Math.max(0, elapsed) / 40);
      fuelLearn.style.strokeDashoffset = String(off);
      fuelNoise.style.strokeDashoffset = String(off);
      dataLearn.style.strokeDashoffset = String(off / 2);
      dataNoise.style.strokeDashoffset = String(off / 2);
      if (step === 3) {
        setDots(Math.max(0, Math.min(MAX, Math.floor(Math.max(0, elapsed) / RATE / 5) * 5)));
        setChips(Math.max(0, elapsed));
      }
    }
    function paint(next) {
      step = Math.max(0, Math.min(3, next));
      start = window.CracktroDeck.now();
      lastT = -1e9;
      settled = false;
      tankFill.style.transform = `scaleY(${level[step].toFixed(4)})`;
      edgeEls.forEach(el => {
        const p = +el.dataset.pick, on = p <= step;
        // Picks drawn in this step follow one another; earlier picks appear at once.
        const delay = step === 1 && p === 2 ? 900 : step === p ? 200 : 0;
        el.style.setProperty("--d", `${on ? delay : 0}ms`);
        el.style.strokeDashoffset = String(on ? 0 : +el.dataset.len);
        el.style.opacity = on ? "1" : "0";
      });
      candEls.forEach(el => fadeIn(el, step === 0));
      pickText.textContent = step === 0 ? "pick 1 of 3 · ε/6 each" : "3 picks · ε/2 spent";
      fadeIn(fuelLearn, step <= 1);
      fadeIn(fuelNoise, step === 2);
      fadeIn(dataLearn, step <= 1);
      fadeIn(dataNoise, step === 2);
      fadeIn(spent[0], step >= 1);
      fadeIn(spent[1], step >= 2);
      fadeIn(dry, step === 3);
      fadeIn(tapShut, step === 3);
      fadeIn(out, step === 3);
      tapHandle.style.transform = step === 3 ? "rotate(90deg)" : "rotate(0deg)";
      [...abc.bars, ...acd.bars].forEach(bar => { bar.style.transform = `scaleY(${step >= 2 ? bar.dataset.v : 0})`; });
      [...abc.dots, ...acd.dots].forEach(dot => { dot.style.opacity = step === 3 ? "1" : "0"; });
      chips.forEach(c => { c.g.setAttribute("opacity", 0); c.k = -1; });
      shown = -1;
      setDots(0);
      render(window.CracktroDeck.reducedMotion() && step === 3 ? MAX * RATE + TRAVEL : 0);
      description.textContent = [
        "Phase 1 begins: data and ε flow into the learn stage; the first exponential-mechanism pick draws A → B for ε/6, with other candidate pairs dashed.",
        "Phase 1 ends: two more picks draw A → C, B → C, then A → D, C → D; the tank is down to its half-way mark, ε/2 spent.",
        "Phase 2: the fuel flows on to the noise stage and the tank empties; noisy bars rise beside the dashed true shares.",
        "Phase 3: the fuel line is dry and the valve shut at 0 ε, the data tap is shut, and the sampler keeps pumping synthetic rows whose shares settle on the noisy bars. Reads of real data: 0.",
      ][step] + ` Seeded synthetic example with n = ${n}, ε = ${eps}, d = ${d}, k = ${k}.`;
    }
    paint(0);

    const math = mathButton("Where the privacy budget goes", () => [
      { text: `Phases 1 and 2 each spend ε/2; phase 3 reads only their outputs. Rows sampled so far: ${Math.max(0, shown)}.` },
      { text: "Phase 1 learns the network with d − 1 exponential-mechanism picks, one attribute-parent pair each (§4.2, PDF p. 6). The scale Δ = 2(d − 1)S/ε means each pick spends ε/(2(d − 1)).",
        math: `ε / (2(${d} − 1)) = ε/6 per pick · 3 picks = ε/2` },
      { text: "Phase 2 adds Laplace noise to each (k+1)-attribute joint distribution. Algorithm 1, line 4 (PDF p. 4) sets the scale from rows n, attributes d, degree k and budget ε.",
        math: "λ = 4(d − k) / (n · ε)" },
      { text: "With the slide’s synthetic inputs:", math: `λ = 4(${d} − ${k}) / (${n} · ${eps}) = ${scale.toFixed(3)}` },
      { text: "Negative values are set to 0 and the table renormalized (line 5). Pr*[A], Pr*[B | A] and Pr*[C | A, B] come from Pr*[A, B, C]; Pr*[D | A, C] from Pr*[A, C, D] (Example 1, PDF p. 5). Bars run over the combinations 000 to 111 left to right." },
      { text: "Phase 3 samples A, then B | A, then C | A, B, then D | A, C. Composition (Theorem 1, PDF p. 5): the two data-touching phases add up to ε; sampling is post-processing and adds nothing.", math: "ε/2 + ε/2 + 0 = ε" },
      { text: `The counts, noise draws and ${MAX} rows on this slide are synthetic and seeded; they illustrate the mechanism, not a measured dataset.` },
    ]);

    const el = frame("Model / Three phases · SYNTHETIC",
      "Pay twice for the model, then every row is free",
      "Learning the network and noising its marginals each burn ε/2. The sampler touches neither the data nor the budget.",
      h("figure", { class: "tp-art" }, svg),
      [math, h("span", { class: "pb-tag" }, `SEEDED SIMULATION · n = ${n}, ε = ${eps}`),
        h("a", { class: "pb-source", href: paperUrl(4) }, "SIGMOD 2014 · PDF pp. 4–6 · Alg. 1, Thm. 1")]);

    const st = stepper(3, {
      el,
      describe: [
        "Phase 1 ends: two more ε/6 picks draw A → C, B → C, then A → D, C → D, and the tank drops to its half-way mark.",
        "Phase 2: the fuel flows on to the noise stage and the tank empties while noisy bars rise beside the dashed true shares.",
        "Phase 3: the fuel line runs dry at a shut valve and the data tap closes, yet the sampler keeps pumping rows; reads of real data stay 0.",
      ],
      onStep(next) { paint(next); },
    });
    return {
      graph: { stepMs: 800, stillMs: 0 },
      group: "model", el, stepNav: true,
      notes: "Synthetic, seeded simulation. What: The three PrivBayes phases on the paper's Example 1 network (A; B|A; C|A,B; D|A,C), told as one metered pipeline fed by an ε tank and a real-data cylinder.\nWhy: Only phases 1 and 2 read the data, each with ε/2; sampling is free post-processing, so any number of rows costs no extra privacy.\nWhen: On entry the first ε/6 pick draws A → B; step through the remaining picks, then the noise stage; at phase 3 point at the shut valve, the shut tap and the 0-reads counter while rows keep flowing.",
      ...st,
      enter(dir) { st.enter(dir); },
      tick(t) {
        if (window.CracktroDeck.reducedMotion() || t - lastT < 33) return;
        lastT = t;
        if (settled) return;
        const elapsed = Math.max(0, t - start);
        if (step === 3) settled = elapsed > MAX * RATE + TRAVEL;
        render(elapsed);
      },
      still() {
        if (st.still) st.still();
        render(step === 3 ? MAX * RATE + TRAVEL + 100 : 0);
      },
    };
  },
});
