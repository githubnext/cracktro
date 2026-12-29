window.CracktroDeck.slide({
  id: "signal-lives",
  scope: true,
  css: `
    .sl-art { width:100%; height:566px; display:grid; }
    .sl-art svg { display:block; width:100%; height:100%; }
    .sl-fade { transition:opacity 500ms ease; }
    .sl-late { transition:opacity 600ms ease 1300ms; }
    .sl-rise { transition:transform 1400ms cubic-bezier(.45,0,.2,1); }
    .sl-tile { transition:transform 1300ms cubic-bezier(.3,0,.2,1), opacity 400ms ease; }
    .sl-stem { transform-box:fill-box; transform-origin:center bottom; transition:transform 1300ms cubic-bezier(.3,0,.2,1); }
    .sl-halo { paint-order:stroke; stroke:var(--paper); stroke-width:7px; stroke-linejoin:round; }
  `,
  build({ h, s, svgLabel, stepper, frame, mathButton, uid, url, paperUrl, sci }) {
    const n = 1e6, eps = 0.1, bits = 50, theta = 4;
    const useful = k => n * eps / ((bits - k) * 2 ** (k + 3));
    let k = 0;
    for (let j = 1; j < bits; j++) if (useful(j) >= theta) k = j;
    const tables = bits - k, cellsPer = 2 ** (k + 1);
    const full = { signal: n / 20 ** 10, noise: 1 / eps };
    const pb = { signal: n / cellsPer, noise: 4 * tables / eps };
    const rRows = pb.signal / full.noise, rPb = pb.signal / pb.noise, rise = pb.noise / full.noise;
    const fmt = v => String(Math.trunc(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

    const W = 1656, H = 566, floor = 528, span = 458;
    // Left panel: the full table on its own linear axis (0 to 14 rows per cell).
    const lx0 = 70, lx1 = 500, yl = v => floor - span * v / 14, leftSurface = yl(full.noise);
    // Right panel: one linear axis of rows per cell (0 to 8,000) for both noise levels.
    const ax = 600, tx0 = 624, tx1 = 1290, rx1 = W - 6, yr = v => floor - span * v / 8000;
    const lowSurface = yr(full.noise), highSurface = yr(pb.noise), tileTop = yr(pb.signal), depth = floor - highSurface;
    const small = svgLabel({ fill: "var(--muted)", "font-size": 22, "font-weight": 600 });
    const label = svgLabel({ fill: "var(--ink)", "font-size": 26, "font-weight": 740 });
    const center = { "text-anchor": "middle" }, end = { "text-anchor": "end" };
    const mark = (cls, ...kids) => s("g", { class: `cr-motion ${cls}`, "data-cr-chart-mark": "" }, ...kids);
    const water = s("pattern", { id: uid("water"), width: 14, height: 14, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" },
      s("rect", { width: 14, height: 14, fill: "var(--amber)", opacity: .26 }),
      s("line", { x1: 0, y1: 0, x2: 0, y2: 14, stroke: "var(--amber)", "stroke-width": 3, opacity: .45 }));

    const L = 230;
    const seaPair = () => [s("path", { fill: url("water") }),
      s("path", { fill: "none", stroke: "var(--amber)", "stroke-width": 5, "stroke-linecap": "round" })];
    const [leftSea, leftCrest] = seaPair(), [rightSea, rightCrest] = seaPair();
    function wave(phase) {
      const draw = (body, crest, x0, x1, surf, bottom, A) => {
        const pts = [];
        for (let x = x0; x <= x1; x += 10) pts.push(`${x} ${(surf + A * Math.sin((x - x0) / L * 2 * Math.PI + phase)).toFixed(1)}`);
        const d = `M${pts.join(" L")}`;
        crest.setAttribute("d", d);
        body.setAttribute("d", `${d} L${x1} ${bottom} L${x0} ${bottom} Z`);
      };
      draw(leftSea, leftCrest, lx0, lx1, leftSurface, floor, 4);
      draw(rightSea, rightCrest, tx0 - 14, rx1, highSurface, floor, 3);
    }
    wave(0);

    const sx = 96, sy = 336, sw = 380, sh = 186, cell = 19, slabCx = sx + sw / 2, slabCy = sy + sh / 2;
    const grid = [];
    for (let x = sx + cell; x < sx + sw; x += cell) grid.push(s("line", { x1: x, x2: x, y1: sy, y2: sy + sh, stroke: "#9aa7b4", "stroke-width": 1.5 }));
    for (let yy = sy + cell; yy < sy + sh; yy += cell) grid.push(s("line", { x1: sx, x2: sx + sw, y1: yy, y2: yy, stroke: "#9aa7b4", "stroke-width": 1.5 }));
    const slab = s("g", { transform: `rotate(2 ${slabCx} ${slabCy})` },
      s("rect", { x: sx, y: sy, width: sw, height: sh, rx: 6, fill: "#e3e7ec", stroke: "var(--ink)", "stroke-width": 4 }), grid);
    const slabText = s("g", { transform: `rotate(2 ${slabCx} ${slabCy})` },
      s("text", { x: slabCx, y: sy + 78, "text-anchor": "middle", fill: "var(--ink)", "font-size": 34, "font-weight": 800,
        "font-family": "Georgia,serif", class: "sl-halo" }, "the full table"),
      s("text", { x: slabCx, y: sy + 128, "text-anchor": "middle", fill: "var(--ink)", "font-size": 25, "font-weight": 700,
        class: "sl-halo" }, "20¹⁰ ≈ 10¹³ cells, ≈ 10⁻⁷ rows each"));

    const pitch = (tx1 - tx0) / tables, T = 14;
    const stems = [], tiles = [];
    for (let i = 0; i < tables; i++) {
      const cx = tx0 + pitch * (i + .5);
      stems.push(s("rect", { x: cx - 3, y: tileTop + T, width: 6, height: floor - tileTop - T, fill: "var(--blue)", opacity: .55,
        class: "sl-stem cr-motion", "data-cr-chart-mark": "", style: `transition-delay:${i * 14}ms` }));
      const dx = slabCx + ((i % 11) - 5) * 26 - cx, dy = slabCy + (Math.floor(i / 11) - 1.5) * 30 - tileTop;
      tiles.push(s("g", { class: "sl-tile cr-motion", "data-cr-chart-mark": "", "data-dx": dx, "data-dy": dy, style: `transition-delay:${i * 14}ms` },
        s("rect", { x: cx - T / 2 - 1, y: tileTop - 1, width: T + 2, height: T + 2, rx: 2, fill: "var(--blue)" }),
        s("path", { d: `M${cx} ${tileTop + 1} V${tileTop + T - 1} M${cx - T / 2 + 1} ${tileTop + T / 2} H${cx + T / 2 - 1}`,
          stroke: "white", "stroke-width": 1.5, opacity: .8 })));
    }

    const rightSeaGroup = s("g", { class: "sl-rise cr-motion", "data-cr-chart-mark": "", style: `transform-box:view-box;transform-origin:0px ${floor}px` }, rightSea, rightCrest);
    rightCrest.setAttribute("vector-effect", "non-scaling-stroke");
    const highNoise = mark("sl-late",
      label(tx0 + 4, highSurface + 42, `noise per count ${fmt(pb.noise)}: ×${fmt(rise)}`, { fill: "var(--amber)", class: "sl-halo" }),
      small(tx0 + 4, highSurface + 72, `${tables} tables share one ε`, { fill: "var(--ink)", class: "sl-halo" }));
    const lowNoise = mark("sl-fade", label(tx0 + 4, lowSurface - 18, `noise per count ${fmt(full.noise)}`, { fill: "var(--amber)", class: "sl-halo" }));

    const rx = 1306, rw = 34, bx = rx + rw + 14, gx = bx + 22;
    const units = [1, 2, 3, 4].map(m => s("g", {},
      s("rect", { x: rx, y: floor - m * depth, width: rw, height: depth, fill: m === 1 ? url("water") : "none",
        stroke: "var(--amber)", "stroke-width": 2.5, "stroke-dasharray": m === 1 ? "none" : "6 5" }),
      small(rx + rw / 2, floor - (m - .5) * depth + 8, `${m}×`, { ...center, fill: "var(--ink)", "font-size": 20, class: "sl-halo" })));
    const ruler = mark("sl-late", units,
      s("rect", { x: rx, y: tileTop, width: rw, height: floor - 4 * depth - tileTop, fill: "none", stroke: "var(--amber)", "stroke-width": 2.5, "stroke-dasharray": "6 5" }),
      s("path", { d: `M${bx - 8} ${tileTop} H${bx} V${floor} H${bx - 8}`, fill: "none", stroke: "var(--blue)", "stroke-width": 5 }),
      s("text", { x: gx, y: 246, "font-size": 104, "font-weight": 800, fill: "var(--blue)", class: "sl-halo" }, `${rPb.toFixed(1)}×`),
      label(gx + 2, 304, "the water's depth", { fill: "var(--ink)" }),
      small(gx + 2, 336, `${fmt(pb.signal)} ÷ ${fmt(pb.noise)}`, { fill: "var(--ink)" }));
    const overshoot = mark("sl-fade",
      s("text", { x: gx - 20, y: 262, "font-size": 76, "font-weight": 800, fill: "var(--blue)", class: "sl-halo" }, `${fmt(rRows)}×`),
      label(gx - 18, 304, "noise of 10", { fill: "var(--ink)" }),
      small(gx - 18, 336, "before ε is split", { fill: "var(--ink)" }));
    const tileTags = mark("sl-fade",
      label(tx0, 30, `${tables} tables × ${cellsPer} cells`, { fill: "var(--blue)" }),
      small(tx0 + 300, 30, `d = 50 binary · k = ${k} (θ = ${theta})`, { fill: "var(--ink)" }),
      small(tx0, 66, `${fmt(pb.signal)} rows per cell`, { fill: "var(--ink)", class: "sl-halo" }));

    const description = s("desc", { id: uid("desc") });
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "data-cr-preview": "visual",
      "aria-labelledby": uid("title"), "aria-describedby": uid("desc") },
      s("title", { id: uid("title") }, "The full table drowned in the noise sea, then 44 small tables rising on a linear axis to stand 4.4 times the depth of the risen sea"),
      description,
      s("defs", {}, water),
      s("g", { "data-cr-chart": "" },
        // Left panel: the title's image.
        slab, leftSea, leftCrest, slabText,
        s("line", { x1: lx0 - 6, x2: lx0 - 6, y1: leftSurface, y2: floor, stroke: "var(--ink)", "stroke-width": 2 }),
        small(lx0 - 14, leftSurface + 8, "10", end), small(lx0 - 14, floor + 8, "0", end),
        label(lx0, 30, "Full table, same rows, same ε", { fill: "var(--ink)" }),
        label(lx0, leftSurface - 58, "signal ≈ 10⁻⁸ of noise", { fill: "var(--ink)", "font-size": 30, class: "sl-halo" }),
        label(lx0 + 8, leftSurface - 18, `noise per count ${fmt(full.noise)}`, { fill: "var(--amber)", class: "sl-halo" }),
        label(lx1 - 6, leftSurface + 44, "NOISE SEA", { ...end, fill: "var(--amber)", "letter-spacing": "0.14em", class: "sl-halo" }),
        // Right panel: one linear axis of rows per cell.
        [0, 2000, 4000, 6000, 8000].map(v => s("g", {},
          s("line", { x1: ax, x2: ax + 10, y1: yr(v), y2: yr(v), stroke: "var(--ink)", "stroke-width": 2 }),
          small(ax - 8, yr(v) + 8, fmt(v), end))),
        s("line", { x1: ax, x2: ax, y1: yr(8000), y2: floor, stroke: "var(--ink)", "stroke-width": 2 }),
        small(ax - 8, yr(8000) - 26, "rows per cell", end),
        stems,
        rightSeaGroup,
        s("line", { x1: ax, x2: rx1, y1: floor, y2: floor, stroke: "var(--ink)", "stroke-width": 2 }),
        tiles, lowNoise, highNoise, tileTags, overshoot, ruler,
        small(lx0 - 40, floor + 34, "Not counted: the network's own approximation error.", { fill: "var(--ink)" })));

    function paint(step) {
      const show = (node, on) => { node.style.opacity = on ? "1" : "0"; };
      tiles.forEach(t => {
        t.style.transform = step ? "translate(0px,0px) scale(1)" : `translate(${t.dataset.dx}px,${t.dataset.dy}px)`;
        t.style.opacity = step ? "1" : "0";
      });
      stems.forEach(st => { st.style.transform = `scaleY(${step ? 1 : 0})`; });
      rightSeaGroup.style.transform = `scaleY(${step === 2 ? 1 : 1 / rise})`;
      show(tileTags, step >= 1);
      show(lowNoise, step === 1);
      show(overshoot, step === 1);
      show(ruler, step === 2);
      show(highNoise, step === 2);
      description.textContent = [
        "The full table, a slab of about 10¹³ cells holding about 10⁻⁷ rows each, lies on the floor of a noise sea 10 deep: its signal is about 10⁻⁸ of the noise.",
        `The slab breaks into ${tables} small tables of ${cellsPer} cells that rise on a linear axis to ${fmt(pb.signal)} rows per cell, ${fmt(rRows)} times a noise film of 10.`,
        `${tables} tables share ε, so the sea rises ${fmt(rise)}-fold to ${fmt(pb.noise)}; every table still stands ${rPb.toFixed(1)} times the water's depth.`,
      ][step];
    }
    paint(0);

    const math = mathButton("Same rows, same ε, different tables", () => [
      { text: `Full table: 10⁻⁷ rows per cell against noise ≈ 10, a ratio near 10⁻⁸. PrivBayes: ≈ ${fmt(pb.signal)} rows per cell against noise ≈ ${fmt(pb.noise)}, a ratio of ${rPb.toFixed(2)}.` },
      { text: "Start from the paper’s §1 example: n = 10⁶ rows, ten attributes of 20 values, ε = 0.1 (PDF p. 1).", math: "n / 20^10 ≈ 9.8 × 10^-8,  noise ≈ 1/ε = 10,  ratio ≈ 10^-8" },
      { text: "§4.5 encodes each 20-value attribute as ⌈log₂ 20⌉ = 5 bits, so the binary table has d = 50 attributes (PDF p. 8).", math: "d = 10 × 5 = 50" },
      { text: "Lemma 3 with θ = 4 (the paper’s setting, §5.3) picks the largest k with n·ε / ((d − k)·2^(k+3)) ≥ 4. That quantity is exactly rows per cell ÷ noise per count: the tile height ÷ the water depth.",
        math: `k = ${k}:  10^5 / (${tables} · 2^${k + 3}) = ${useful(k).toFixed(2)};  k = ${k + 1}: ${useful(k + 1).toFixed(2)}` },
      { text: `Why the signal grows: each of the d − k = ${tables} marginals covers k + 1 = ${k + 1} bits, so ${cellsPer} cells share the million rows. Rows per cell jump about ${sci(pb.signal / full.signal, 0)} times.`,
        math: `n / 2^${k + 1} = 10^6 / ${cellsPer} = ${pb.signal};  if noise stayed 10: ${pb.signal} / 10 ≈ ${fmt(rRows)}` },
      { text: `Why the noise per count grows: the ${tables} tables split ε/2, and Algorithm 1 adds Laplace noise of scale 4(d − k)/(nε) to each frequency, which is 4(d − k)/ε on a count: ${fmt(rise)} times the full table’s 10.`,
        math: `4 · ${tables} / ${eps} = ${fmt(pb.noise)};  ${pb.signal} / ${fmt(pb.noise)} = ${rPb.toFixed(2)}` },
      { text: "The right panel uses one linear axis of rows per cell, so the sea’s depth is the noise and the tile tops sit at the signal. The left panel zooms to 0–14 so the drowned table stays visible. This is the paper’s example carried through its own formulas, not a measured run; half the budget also learns the network, and the network’s approximation error is not counted here." },
    ]);

    const el = frame("Takeaway / Noise where the signal lives",
      `Same rows, same ε: ${tables} small tables float ${rPb.toFixed(1)}× above the noise`,
      "One million rows, ε = 0.1: the full table drowns; the network's small tables outgrow a 176× deeper sea.",
      h("div", { class: "sl-art" }, svg), [math, h("span", { class: "pb-tag" }, "ILLUSTRATIVE · PAPER'S EXAMPLE, LEMMA 3, θ = 4"),
        h("a", { class: "pb-source", href: paperUrl(8) }, "SIGMOD 2014 · PDF pp. 1, 4, 8 · §1, Alg. 1, Lem. 3")]);

    const st = stepper(2, {
      el,
      describe: [
        `The full table breaks into ${tables} tables of ${cellsPer} cells: each cell holds about ${fmt(pb.signal)} rows, ${fmt(rRows)}× a noise of 10.`,
        `${tables} tables share ε, so the noise sea rises ${fmt(rise)}-fold to ${fmt(pb.noise)}; every table still stands ${rPb.toFixed(1)}× the water's depth.`,
      ],
      onStep(next) { paint(next); },
    });
    let start = 0;
    const PERIOD = 4200;
    return {
      group: "finale", el, stepNav: true,
      graph: { stepMs: 800, stillMs: 0 },
      notes: "Illustrative, derived from the paper's example and formulas. What: The title's noise sea again. The full table lies drowned; it breaks into the network's 44 small tables, which rise on a linear axis of rows per cell while the sea's depth shows the noise.\nWhy: The full table's signal is about 10⁻⁸ of its noise. A degree-6 network over the 50 binary-encoded attributes (k = 6 at θ = 4) puts about 7,812 rows in each of 128 cells; splitting ε over 44 tables raises the noise 176-fold to 1,760, yet each tile still stands 4.4 times the water's depth. The network's approximation error is not counted.\nWhen: Show the drowned table, let the tiles rise 781× above a thin film of noise, then let the sea rise and land on 4.4×.",
      ...st,
      enter(dir) { start = window.CracktroDeck.now(); st.enter(dir); },
      tick(t) {
        if (window.CracktroDeck.reducedMotion()) return;
        const e = Math.max(0, Math.min(8 * PERIOD, t - start));
        wave(-2 * Math.PI * e / PERIOD);
      },
      still() { wave(0); },
    };
  },
});
