window.CracktroDeck.slide({
  id: "repo-drift",
  scope: true,
  css: `
    .rd-art { width:100%; height:566px; display:grid; grid-template-rows:440px 1fr; gap:14px; }
    .rd-art svg { display:block; width:100%; height:100%; }
    .rd-motion { transition:transform 620ms cubic-bezier(.2,.7,.2,1); }
    .rd-band { transform-box:fill-box; transform-origin:center; }
    .rd-needle { transform-box:view-box; }
    .rd-low { display:grid; grid-template-columns:330px 1fr; gap:40px; align-items:start; }
    .rd-ctl { display:grid; gap:6px; font:650 22px/1.2 var(--sans); color:var(--muted); }
    .rd-ctl input { width:100%; height:34px; margin:0; }
    .rd-bug { border-inline-start:6px solid var(--amber); padding:2px 0 2px 18px; font:500 24px/1.3 var(--sans); }
    .rd-bug b { color:var(--amber); font:800 24px/1.3 var(--mono); }
    .rd-bug code { font:600 22px/1.2 var(--mono); color:var(--ink); }
    .rd-bug small { display:block; margin-top:6px; color:var(--muted); font-size:21px; }
  `,
  build({ h, s, svgLabel, stepper, rangeInput, frame, mathButton, uid, url }) {
    const sha = "af171364aedd74021dcadb40d89db51d234de090";
    const repo = `https://github.com/0hex7/Privbayes-Implementation/blob/${sha}/Privbayes/code/privbayes.py`;
    const grid = [0.05, 0.1, 0.2, 0.4, 0.8, 1, 1.6];
    const ONE = 5, TENTH = 1;
    const counts = [400, 100, 150, 350], d = 8, DRAWS = 40, PERIOD = 900;
    const scale = eps => 4 * d / eps;

    let seed = 376;
    const rand = () => {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    const lap = () => { const u = rand() - .5; return -Math.sign(u) * Math.log(1 - 2 * Math.abs(u)); };
    const unitAsk = Array.from({ length: DRAWS }, () => counts.map(lap));
    const unitRepo = Array.from({ length: DRAWS }, () => counts.map(lap));

    const small = svgLabel({ fill: "var(--muted)", "font-size": 19, "font-weight": 600 });
    const label = svgLabel({ fill: "var(--ink)", "font-size": 24, "font-weight": 760 });
    const mono = { "font-family": "var(--mono)" };
    const mid = { "text-anchor": "middle" };

    // Value axis shared by both panels: −300 … 800 counts over y 390 … 90.
    const top = 90, bot = 390, vMin = -300, vMax = 800, k = (bot - top) / (vMax - vMin);
    const y = v => bot - (v - vMin) * k;
    const BMAX = 640;
    const panel = (key, x0, title, color, unit) => {
      const clip = uid(`clip-${key}`);
      const bands = [], dots = [];
      const cells = counts.map((c, i) => {
        const cx = x0 + 52 + i * 84;
        const band = s("rect", { x: cx - 24, y: y(c) - BMAX * k, width: 48, height: 2 * BMAX * k, rx: 6,
          fill: color, "fill-opacity": .2, stroke: color, "stroke-width": 2.5,
          class: "rd-band rd-motion cr-motion", "data-cr-chart-mark": "" });
        const dot = s("circle", { cx, cy: y(c), r: 9, fill: color, stroke: "white", "stroke-width": 2,
          class: "rd-motion cr-motion", "data-cr-chart-mark": "" });
        bands.push(band); dots.push(dot);
        return s("g", {},
          s("rect", { x: cx - 30, y: y(c), width: 60, height: y(0) - y(c), fill: "var(--wash)" }),
          s("g", { "clip-path": url(`clip-${key}`) }, band, dot),
          s("line", { x1: cx - 32, x2: cx + 32, y1: y(c), y2: y(c), stroke: "var(--ink)", "stroke-width": 4 }),
          small(cx, bot + 26, ["00", "01", "10", "11"][i], { ...mid, ...mono }));
      });
      const sub = small(x0 + 10, 76, "", { fill: color, "font-size": 21, "font-weight": 720 });
      return { bands, dots, sub, unit, g: s("g", { "data-cr-chart": "" },
        s("clipPath", { id: clip }, s("rect", { x: x0, y: top, width: 360, height: bot - top })),
        label(x0 + 10, 50, title, { fill: color }), sub,
        s("line", { x1: x0 + 6, x2: x0 + 360, y1: y(0), y2: y(0), stroke: "var(--muted)", "stroke-width": 2 }),
        small(x0, y(0) + 6, "0", { "text-anchor": "end" }),
        cells) };
    };
    const repoP = panel("repo", 900, "what the code adds", "var(--amber)", unitRepo);
    const askP = panel("ask", 1296, "what you asked for", "var(--blue)", unitAsk);

    // Dial: seven --epsilon settings spread over −120° … 120°.
    const DX = 150, DY = 200, R = 100;
    const ang = i => -120 + 40 * i;
    const polar = (deg, r) => [DX + r * Math.sin(deg * Math.PI / 180), DY - r * Math.cos(deg * Math.PI / 180)];
    const ticks = grid.map((g, i) => {
      const [x1, y1] = polar(ang(i), R - 14), [x2, y2] = polar(ang(i), R), [lx, ly] = polar(ang(i), R + 26);
      return s("g", {}, s("line", { x1, y1, x2, y2, stroke: "var(--ink)", "stroke-width": 3 }),
        small(lx, ly + 7, String(g), { ...mid, ...mono, "font-size": 18 }));
    });
    const needle = s("g", { class: "rd-needle rd-motion cr-motion", style: `transform-origin:${DX}px ${DY}px` },
      s("line", { x1: DX, y1: DY, x2: DX, y2: DY - R + 20, stroke: "var(--blue)", "stroke-width": 8, "stroke-linecap": "round" }));
    const epsText = label(DX, 362, "", { ...mid, ...mono, fill: "var(--blue)", "font-size": 28 });

    const fray = [[-10, -9], [-4, 2], [-12, 10]].map(([dx, dy]) =>
      s("line", { x1: 424, y1: 200 + dy / 3, x2: 436 + dx / 2, y2: 200 + dy, stroke: "var(--blue)", "stroke-width": 3, "stroke-linecap": "round" }));
    const callout = s("text", { x: 556, y: 372, ...mid, "font-size": 30, "font-weight": 800, fill: "var(--ink)" });
    const asked = s("tspan", { fill: "var(--blue)" }), got = s("tspan", { fill: "var(--amber)" });
    callout.append(asked, s("tspan", { fill: "var(--muted)" }, "  ·  "), got);

    const description = s("desc", { id: uid("desc") });
    const svg = s("svg", { viewBox: "0 0 1656 440", role: "img", "aria-labelledby": uid("title"), "aria-describedby": uid("desc"),
      "data-cr-preview": "visual" },
      s("title", { id: uid("title") }, "The --epsilon dial's cable is cut at line 376; a hard-coded 1.0 drives the noise"),
      description,
      s("defs", {}, s("marker", { id: uid("arrow"), viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" },
        s("path", { d: "M0 0L10 5L0 10z", fill: "context-stroke" }))),
      s("path", { d: "M300 200V16H1640V84", fill: "none", stroke: "var(--blue)", "stroke-width": 3, "stroke-dasharray": "9 7", "marker-end": url("arrow") }),
      small(314, 42, "intended wiring", { fill: "var(--blue)" }),
      s("circle", { cx: DX, cy: DY, r: R, fill: "white", stroke: "var(--ink)", "stroke-width": 3 }),
      ticks, needle, s("circle", { cx: DX, cy: DY, r: 12, fill: "var(--ink)" }), epsText,
      s("line", { x1: DX + R, y1: DY, x2: 424, y2: DY, stroke: "var(--blue)", "stroke-width": 10, "stroke-linecap": "round" }),
      s("circle", { cx: 300, cy: DY, r: 7, fill: "var(--blue)" }), fray,
      s("line", { x1: 462, y1: 168, x2: 482, y2: 232, stroke: "var(--amber)", "stroke-width": 4 }),
      s("line", { x1: 482, y1: 168, x2: 462, y2: 232, stroke: "var(--amber)", "stroke-width": 4 }),
      label(472, 266, "cut at L376", { ...mid, ...mono, fill: "var(--amber)", "font-size": 22 }),
      s("rect", { x: 504, y: 178, width: 82, height: 44, rx: 6, fill: "var(--amber)" }),
      label(545, 209, "1.0", { ...mid, ...mono, fill: "white", "font-size": 26 }),
      s("line", { x1: 586, y1: 190, x2: 612, y2: 190, stroke: "var(--ink)", "stroke-width": 5 }),
      s("line", { x1: 586, y1: 210, x2: 612, y2: 210, stroke: "var(--ink)", "stroke-width": 5 }),
      s("rect", { x: 612, y: 130, width: 210, height: 140, rx: 12, fill: "var(--sand)", stroke: "var(--ink)", "stroke-width": 3 }),
      label(717, 184, "Laplace noise", mid),
      small(717, 216, "scale 4d/ε", { ...mid, ...mono, fill: "var(--ink)" }),
      small(717, 248, "ε locked at 1", { ...mid, fill: "var(--amber)", "font-weight": 750 }),
      s("line", { x1: 822, y1: 200, x2: 892, y2: 200, stroke: "var(--amber)", "stroke-width": 4, "marker-end": url("arrow") }),
      callout, repoP.g, askP.g);

    const slider = rangeInput("--epsilon", { min: 0, max: grid.length - 1, value: ONE }, v => paint(v));
    slider.id = uid("eps");
    const bug = h("div", { class: "rd-bug", role: "status", "aria-live": "polite" },
      h("b", {}, "✗ L376 "), h("code", {}, "privbayes_measurements(data, 1.0, seed)"),
      " — --epsilon only reaches the baseline (L382).",
      h("small", {}, "Otherwise close: structure learning gets ε/2; the noise formula is slightly conservative."));
    const art = h("figure", { class: "rd-art" }, svg,
      h("div", { class: "rd-low" }, h("label", { class: "rd-ctl", for: slider.id }, "Turn the dial", slider), bug));

    let ei = ONE, draw = 0, start = 0, offset = 0;
    function drawMarks() {
      const b = { ask: scale(grid[ei]), repo: scale(1) };
      [[askP, b.ask], [repoP, b.repo]].forEach(([p, sc]) => {
        p.bands.forEach(band => { band.style.transform = `scaleY(${Math.min(1, sc / BMAX)})`; });
        p.dots.forEach((dot, i) => {
          const v = Math.max(vMin + 40, Math.min(vMax - 40, counts[i] + sc * p.unit[draw][i]));
          dot.style.transform = `translateY(${(y(v) - y(counts[i])).toFixed(1)}px)`;
        });
      });
    }
    function paint(e) {
      ei = Math.max(0, Math.min(grid.length - 1, e));
      const eps = grid[ei], a = scale(eps);
      slider.value = String(ei);
      needle.style.transform = `rotate(${ang(ei)}deg)`;
      epsText.textContent = `--epsilon ${eps}`;
      askP.sub.textContent = `ε = ${eps} · noise ±${a.toFixed(0)}`;
      repoP.sub.textContent = "ε = 1 · noise ±32";
      asked.textContent = `asked ±${a.toFixed(0)}`;
      got.textContent = "got ±32";
      drawMarks();
      description.textContent = `Dial at --epsilon ${eps}. A faithful run adds Laplace noise of scale ${a.toFixed(0)} per count; the code adds 32, as if ε = 1. Synthetic counts 400, 100, 150, 350.`;
    }
    repoP.sub.textContent = "ε = 1 · noise ±32";
    paint(ONE);

    const math = mathButton("What the reimplementation computes", () => [
      { text: `At --epsilon ${grid[ei]}, a faithful run draws Laplace noise of scale ${scale(grid[ei]).toFixed(1)} per count. The code draws scale 32, because line 376 passes the literal 1.0 to privbayes_measurements; args.epsilon is used only by mechanism.run on line 382.`, math: `4 · ${d} / ${grid[ei]} = ${scale(grid[ei]).toFixed(1)}   vs   4 · ${d} / 1 = 32` },
      { text: "✓ L259 — structure learning calls ektelo privBayesSelect(…, eps/2, …), the paper's ε/2 split." },
      { text: "≈ L270–274 — noise scale 4·delta/eps, with delta the number of projections d. Algorithm 1 (PDF p. 4) adds Lap(4(d − k)/(nε)) to probabilities, i.e. 4(d − k)/ε on counts, so the code adds slightly more noise.", math: "4(d − k)/ε  ≤  4d/ε" },
      { text: "✗ L37 — numeric attributes get 5 equal-width bins with no binary encoding; the paper (§4.5, PDF p. 8) uses 16 bins, then binary encoding." },
      { text: "≈ L25 — absolute /privbayes-implementation/ paths; no license file; the README cites the TODS 2017 version." },
      { text: `Bands show ±1 Laplace scale around synthetic 2×2 counts (n = 1,000) with d = ${d}; dots are seeded draws. Nothing was run: findings come from reading privbayes.py at ${sha.slice(0, 7)}.` },
    ]);

    const el = frame("Evidence / Third-party code · SIMULATED",
      "The --epsilon wire is cut at line 376",
      "An unofficial Python reimplementation, not the authors’ code. Its PrivBayes step ignores the privacy flag.",
      art, [math, h("span", { class: "pb-tag" }, "READ, NOT RUN · SYNTHETIC COUNTS"),
        h("a", { class: "pb-source", href: `${repo}#L376` }, `privbayes.py @ ${sha.slice(0, 7)} · L37–L382`)]);

    const st = stepper(1, {
      el,
      describe: ["Turn --epsilon to 0.1: the band you asked for balloons tenfold, while the noise the code adds stays locked at ε = 1."],
      onStep(step) { offset = step; draw = step % DRAWS; paint(step ? TENTH : ONE); },
    });
    return {
      graph: { stepMs: 800, stillMs: 0 },
      group: "evidence", el, stepNav: true,
      notes: "Simulated Laplace draws on synthetic counts; repository read, not run.\nWhat: In the 0hex7 reimplementation at commit af17136, the --epsilon flag's wire is cut at line 376, where a literal 1.0 feeds the PrivBayes noise.\nWhy: Ask for ε = 0.1 and you expect noise ±320 per count, but get ±32. The output claims a privacy level it did not apply; the structure step and noise formula are otherwise close.\nWhen: Start at the default ε = 1, where the bands agree, then step to 0.1 and watch the blue band balloon while the orange one stays put.",
      ...st,
      enter(dir) { start = window.CracktroDeck.now(); st.enter(dir); },
      tick(t) {
        if (window.CracktroDeck.reducedMotion()) return;
        const next = (offset + Math.max(0, Math.min(DRAWS - 1, Math.floor((t - start) / PERIOD)))) % DRAWS;
        if (next !== draw) { draw = next; drawMarks(); }
      },
      still() { draw = offset; drawMarks(); },
    };
  },
});
