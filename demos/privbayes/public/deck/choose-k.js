window.CracktroDeck.slide({
  id: "choose-k",
  scope: true,
  css: `
    .ck-art { width:100%; height:566px; display:grid; grid-template-columns:960px 1fr; gap:40px; }
    .ck-art svg { display:block; width:100%; }
    .ck-chart { height:566px; }
    .ck-side { display:grid; grid-template-rows:400px auto auto; gap:14px; align-content:start; }
    .ck-side svg { height:400px; }
    .ck-mark { --cr-tween:transform 620ms cubic-bezier(.2,.7,.2,1), opacity 420ms ease; }
    .ck-line { transition:opacity 480ms ease; }
    .ck-read { margin:0; font:500 24px/1.3 var(--sans); color:var(--ink); min-height:62px; }
    .ck-read b { font:750 24px/1.3 var(--mono); color:var(--blue); }
    .ck-read i { font-style:normal; font:750 24px/1.3 var(--mono); color:var(--amber); }
    .ck-theta { display:grid; grid-template-columns:auto 1fr; gap:18px; align-items:center; font-size:23px; color:var(--muted); }
    .ck-theta input { width:100%; height:34px; margin:0; }
  `,
  build({ h, s, svgLabel, stepper, rangeInput, frame, mathButton, uid, url, paperUrl }) {
    const n = 21574, d = 16;
    const grid = [0.05, 0.1, 0.2, 0.4, 0.8, 1.6];
    const thetas = [2, 4, 8, 16];
    const useful = (eps, k) => n * eps / ((d - k) * 2 ** (k + 3));
    const chooseK = (eps, theta) => {
      let best = 0;
      for (let k = 1; k < d; k++) if (useful(eps, k) >= theta) best = k;
      return best;
    };
    const minEps = (k, theta) => theta * (d - k) * 2 ** (k + 3) / n;
    const fmt = v => v >= 10 ? v.toFixed(0) : v.toFixed(1);

    // Staircase chart: x = log2 ε, y = k.
    const left = 92, right = 940, top = 56, bottom = 470, x0 = -5.4, x1 = 1.9, kTop = 9.6;
    const sx = (right - left) / (x1 - x0);
    const X = eps => left + (Math.log2(eps) - x0) * sx;
    const Y = k => bottom - k * (bottom - top) / kTop;
    const small = svgLabel({ fill: "var(--muted)", "font-size": 21, "font-weight": 600 });
    const label = svgLabel({ fill: "var(--ink)", "font-size": 24, "font-weight": 720 });
    const center = { "text-anchor": "middle" };

    const stairLine = s("path", { fill: "none", stroke: "var(--blue)", "stroke-width": 6, "stroke-linejoin": "miter" });
    const stairArea = s("path", { fill: "var(--wash)" });
    const stair = s("g", {}, stairArea, stairLine);
    // Risers sit at ε_min(k) = θ(d − k)2^(k+3)/n, so doubling θ moves every riser one tick right.
    const drawStair = theta => {
      const yk = k => Y(Math.min(k, kTop));
      let k = 0;
      while (X(minEps(k + 1, theta)) <= left) k++;
      const pts = [[left, yk(k)]];
      for (k += 1; X(minEps(k, theta)) < right && k < 12; k++) {
        const xx = X(minEps(k, theta));
        pts.push([xx, yk(k - 1)], [xx, yk(k)]);
      }
      pts.push([right, pts[pts.length - 1][1]]);
      const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
      stairLine.setAttribute("d", line);
      stairArea.setAttribute("d", `${line} L${right} ${bottom} L${left} ${bottom} Z`);
    };

    const dots = grid.map(eps => {
      const num = s("text", { x: 0, y: 8, "text-anchor": "middle", fill: "white", "font-size": 22, "font-weight": 800, "font-family": "var(--mono)" });
      const g = s("g", { class: "ck-mark cr-motion", "data-cr-chart-mark": "", opacity: 0 },
        s("circle", { r: 17, fill: "var(--blue)", stroke: "white", "stroke-width": 3 }), num);
      return { g, num, eps };
    });
    const cursorText = label(0, top - 22, "", center);
    const cursor = s("g", { class: "ck-mark cr-motion", "data-cr-chart-mark": "" },
      s("line", { x1: 0, x2: 0, y1: top - 12, y2: bottom, stroke: "var(--ink)", "stroke-width": 2.5 }), cursorText);
    const ring = s("g", { class: "ck-mark cr-motion", "data-cr-chart-mark": "" },
      s("circle", { r: 26, fill: "none", stroke: "var(--ink)", "stroke-width": 4 }));
    const ask = s("g", { class: "ck-mark cr-motion", "data-cr-chart-mark": "", opacity: 0 },
      s("rect", { x: -62, y: -24, width: 124, height: 48, rx: 24, fill: "white", stroke: "var(--ink)", "stroke-width": 3 }),
      label(0, 9, "k = ?", center));

    const braceX = s("g", { class: "ck-mark cr-motion", "data-cr-chart-mark": "", opacity: 0 });
    const braceY = s("g", { class: "ck-mark cr-motion", "data-cr-chart-mark": "", opacity: 0 });
    const braceYText = label(0, 0, "", { fill: "var(--blue)", "font-size": 30 });
    const braceYSub = label(0, 0, "parents", { fill: "var(--blue)" });
    const afford = s("g", { class: "ck-mark cr-motion", "data-cr-chart-mark": "" },
      label(right - 16, bottom - 18, "affordable: signal ≥ θ × noise", { "text-anchor": "end", fill: "var(--blue)" }));

    const description = s("desc", { id: uid("desc") });
    const chart = s("svg", { class: "ck-chart", viewBox: "0 0 960 566", role: "img", "aria-labelledby": uid("title"), "aria-describedby": uid("desc"),
      "data-cr-preview": "visual" },
      s("title", { id: uid("title") }, "Chosen network degree k climbs a staircase as the privacy budget ε doubles"),
      description,
      s("defs", {},
        s("clipPath", { id: uid("plot") }, s("rect", { x: left, y: top, width: right - left, height: bottom - top })),
        s("pattern", { id: uid("hatch"), width: 14, height: 14, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" },
          s("rect", { width: 14, height: 14, fill: "var(--sand)" }), s("line", { x1: 0, y1: 0, x2: 0, y2: 14, stroke: "#e7c49d", "stroke-width": 5 }))),
      s("g", { "data-cr-chart": "" },
        s("rect", { x: left, y: top, width: right - left, height: bottom - top, fill: url("hatch") }),
        s("g", { "clip-path": url("plot") }, stair),
        Array.from({ length: 10 }, (_, k) => small(left - 14, Y(k) + 7, k, { "text-anchor": "end" })),
        grid.map(eps => s("g", {},
          s("line", { x1: X(eps), x2: X(eps), y1: bottom, y2: bottom + 10, stroke: "var(--muted)", "stroke-width": 2 }),
          small(X(eps), bottom + 34, eps, center))),
        s("line", { x1: left, x2: right, y1: bottom, y2: bottom, stroke: "var(--ink)", "stroke-width": 2 }),
        small((left + right) / 2, bottom + 70, "privacy budget ε (each tick doubles it)", center),
        small(18, Y(4.8), "parents per attribute k", { transform: `rotate(-90 18 ${Y(4.8)})`, ...center, "font-weight": 720, fill: "var(--ink)" }),
        s("rect", { x: left + 14, y: top + 14, width: 300, height: 66, rx: 8, fill: "white", opacity: .92 }),
        label(left + 28, top + 42, "Too many cells:", { fill: "var(--amber)" }),
        label(left + 28, top + 70, "noise beats signal", { fill: "var(--amber)" }),
        afford,
        braceX, braceY, cursor, dots.map(dt => dt.g), ring, ask));

    // Marginal grids: each line pool is nested, so doubling only fades in the new lines.
    const gridSize = 270, gy = 64;
    const makeGrid = (gx, color, fill) => {
      const v = [], hz = [];
      for (let i = 1; i < 32; i++) {
        const t = gridSize * i / 32;
        v.push(s("line", { class: "ck-line", x1: gx + t, x2: gx + t, y1: gy, y2: gy + gridSize, stroke: "currentColor", "stroke-width": 2 }));
        hz.push(s("line", { class: "ck-line", x1: gx, x2: gx + gridSize, y1: gy + t, y2: gy + t, stroke: "currentColor", "stroke-width": 2 }));
      }
      const head = label(gx, gy - 20, "", { fill: "currentColor" });
      const verdict = label(gx, gy + gridSize + 40, "", { fill: "currentColor" });
      const shade = s("rect", { class: "ck-line", x: gx, y: gy, width: gridSize, height: gridSize, fill });
      const g = s("g", { style: `color:${color}` }, s("rect", { x: gx, y: gy, width: gridSize, height: gridSize, fill: "white" }), shade, v, hz,
        s("rect", { x: gx, y: gy, width: gridSize, height: gridSize, fill: "none", stroke: "currentColor", "stroke-width": 4 }), head, verdict);
      const set = (k, headText, verdictText, open = false) => {
        const m = Math.min(k + 1, 10), cols = 2 ** Math.ceil(m / 2), rows = 2 ** Math.floor(m / 2);
        v.forEach((el, i) => { el.style.opacity = (i + 1) % (32 / cols) === 0 ? 1 : 0; });
        hz.forEach((el, i) => { el.style.opacity = (i + 1) % (32 / rows) === 0 ? 1 : 0; });
        g.style.color = open ? "var(--ink)" : color;
        shade.style.opacity = open ? 0 : 1;
        head.textContent = headText;
        verdict.textContent = verdictText;
      };
      return { g, set };
    };
    const chosen = makeGrid(0, "var(--blue)", "var(--wash)");
    const next = makeGrid(386, "var(--amber)", url("hatch2"));
    const panel = s("svg", { viewBox: "0 0 656 400", "aria-hidden": "true" },
      s("defs", {}, s("pattern", { id: uid("hatch2"), width: 12, height: 12, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" },
        s("rect", { width: 12, height: 12, fill: "var(--sand)" }), s("line", { x1: 0, y1: 0, x2: 0, y2: 12, stroke: "#e7c49d", "stroke-width": 4 }))),
      chosen.g, next.g,
      label(328, gy + gridSize / 2 - 6, "×2", { ...center, fill: "var(--ink)", "font-size": 30 }),
      small(328, gy + gridSize / 2 + 22, "+1 parent", center));
    const read = h("p", { class: "ck-read", role: "status", "aria-live": "polite" });
    let ei = 0, ti = 1, shown = 1, predict = false;
    const thetaSlider = rangeInput("Threshold θ", { min: 0, max: thetas.length - 1, value: 1 }, v => paint(ei, v, shown, predict));
    thetaSlider.id = uid("theta");
    const thetaOut = h("span", { class: "pb-tag" });
    const side = h("div", { class: "ck-side" }, panel, read,
      h("div", { class: "ck-theta" }, h("label", { for: thetaSlider.id }, "Threshold ", thetaOut), thetaSlider));
    const art = h("figure", { class: "ck-art" }, chart, side);

    function paint(e, t, count, guess) {
      ei = e; ti = t; shown = count; predict = guess;
      const eps = grid[e], theta = thetas[t];
      const k = guess ? chooseK(grid[e - 1], theta) : chooseK(eps, theta);
      thetaSlider.value = String(t);
      thetaOut.textContent = `θ = ${theta}`;
      drawStair(theta);
      dots.forEach((dt, i) => {
        const kk = chooseK(dt.eps, theta);
        dt.num.textContent = String(kk);
        dt.g.style.transform = `translate(${X(dt.eps).toFixed(1)}px, ${Y(kk).toFixed(1)}px)`;
        dt.g.style.opacity = i < count ? 1 : 0;
      });
      const kNow = chooseK(eps, theta);
      cursor.style.transform = `translateX(${X(eps).toFixed(1)}px)`;
      cursorText.textContent = `ε = ${eps}`;
      ring.style.transform = `translate(${X(eps).toFixed(1)}px, ${Y(kNow).toFixed(1)}px)`;
      ring.style.opacity = guess ? 0 : 1;
      ask.style.transform = `translate(${X(eps).toFixed(1)}px, ${Y(Math.min(kNow + 2.2, 8.6)).toFixed(1)}px)`;
      ask.style.opacity = guess ? 1 : 0;

      const k0 = chooseK(grid[0], theta), kLast = chooseK(grid[count - 1], theta);
      const fin = count === grid.length && !guess;
      braceX.replaceChildren(
        s("path", { d: `M${X(grid[0])} ${Y(0) - 18} v-10 H${X(grid[5])} v10`, fill: "none", stroke: "var(--blue)", "stroke-width": 3 }),
        label((X(grid[0]) + X(grid[5])) / 2, Y(0) - 38, "×32 budget", { ...center, fill: "var(--blue)" }));
      const bx = X(grid[5]) + 46;
      const by = (Y(k0) + Y(kLast)) / 2;
      braceYText.setAttribute("x", bx + 12); braceYText.setAttribute("y", by);
      braceYSub.setAttribute("x", bx + 12); braceYSub.setAttribute("y", by + 28);
      braceYText.textContent = `+${kLast - k0}`;
      braceY.replaceChildren(
        s("path", { d: `M${bx - 10} ${Y(k0)} h10 V${Y(kLast)} h-10`, fill: "none", stroke: "var(--blue)", "stroke-width": 3 }), braceYText, braceYSub);
      braceX.style.opacity = fin ? 1 : 0;
      braceY.style.opacity = fin && kLast > k0 ? 1 : 0;
      afford.style.opacity = fin ? 0 : 1;

      const uk = useful(guess ? grid[e - 1] : eps, k), un = useful(guess ? grid[e - 1] : eps, k + 1);
      const cells = 2 ** (k + 1);
      chosen.set(k, `k = ${k} · ${cells} cells`, guess ? "chosen at ε = " + grid[e - 1] : `${fmt(uk)}× noise ✓`);
      next.set(k + 1, `k = ${k + 1} · ${cells * 2} cells`, guess ? `at ε = ${eps}: ✓ or ✗?` : `${fmt(un)}× < θ ✗`, guess);
      const per = n / 2 ** (kNow + 1), noise = 4 * (d - kNow) / eps;
      read.replaceChildren(...(guess
        ? ["Doubling ε halves the noise. Can it pay for ", h("b", {}, `${cells * 2} cells`), "?"]
        : ["Each cell: ≈ ", h("b", {}, `${Math.round(per)} rows`), " vs. typical noise ≈ ", h("i", {}, `${Math.round(noise)} rows`), "."]));
      description.textContent = guess
        ? `At ε = ${eps}, the reader predicts k. Staircase of chosen k against ε at θ = ${theta}; n and d from NLTCS.`
        : `At ε = ${eps} and θ = ${theta}, PrivBayes picks k = ${kNow}: ${2 ** (kNow + 1)}-cell marginals with signal ${fmt(useful(eps, kNow))} times the noise; one more parent gives ${fmt(useful(eps, kNow + 1))}. Chosen k for ε = ${grid.slice(0, count).join(", ")}: ${grid.slice(0, count).map(v => chooseK(v, theta)).join(", ")}.`;
    }
    paint(0, 1, 1, false);

    const math = mathButton("How PrivBayes picks k before seeing the data", () => {
      const eps = grid[ei], theta = thetas[ti], k = chooseK(eps, theta);
      return [
        { text: `At ε = ${eps} and θ = ${theta}, PrivBayes picks k = ${k}. The rule uses only n, d, ε and θ, never the data (PDF p. 8, §4.6).` },
        { text: "Each noisy marginal covers k + 1 binary attributes, so it has 2^(k+1) cells and an average share of 1/2^(k+1). Its Laplace noise has average magnitude 4(d − k)/(nε). In rows: n/2^(k+1) per cell against noise of 4(d − k)/ε.",
          math: "information per cell = 1 / 2^(k+1),  noise per cell = 4(d − k) / (n·ε)" },
        { text: "Lemma 3 divides the two: the marginals are θ-useful when this ratio is at least θ.", math: "u(k) = n·ε / ((d − k) · 2^(k+3))" },
        { text: `With NLTCS’s n = ${n} and d = ${d} binary attributes (Table 4, PDF p. 9):`,
          math: `u(${k}) = ${n}·${eps} / (${d - k} · 2^${k + 3}) = ${useful(eps, k).toFixed(2)};  u(${k + 1}) = ${useful(eps, k + 1).toFixed(2)}` },
        { text: "Why a staircase: solving u(k) = θ gives the smallest budget for k parents. It is proportional to θ, so doubling θ shifts the whole staircase one tick right. One more parent costs a factor 2(d − k − 1)/(d − k) of budget, just under 2, so each doubling of ε buys about one parent.",
          math: "ε_min(k) = θ · (d − k) · 2^(k+3) / n;  at θ = 4: 0.044, 0.083, 0.154, 0.285, 0.522, 0.949, 1.709 for k = 1…7" },
        { text: "From ε = 0.05 to 1.6 the budget grows 32× and k climbs from 1 to 6. PrivBayes takes the largest k with u(k) ≥ θ, or k = 0 if none. Figure 3 (PDF p. 9) found θ between 2 and 16 works; the experiments use θ = 4." },
      ];
    });

    const el = frame("Private learning / Choice of k",
      "Each doubling of ε buys one more parent",
      "Each parent splits every marginal cell in two. PrivBayes adds parents while cells hold θ times the noise.",
      art, [math, h("span", { class: "pb-tag" }, "ILLUSTRATIVE · NLTCS SIZE, PAPER'S RULE"),
        h("a", { class: "pb-source", href: paperUrl(8) }, "SIGMOD 2014 · PDF pp. 8–9 · §4.6, Lem. 3, Fig. 3")]);

    return {
      group: "private", el, stepNav: true,
      notes: "Illustrative use of the paper's rule at NLTCS's size (n = 21,574, d = 16). What: the chosen k climbs a staircase as ε doubles; beside it, the marginal grid doubles its cells with each parent.\nWhy: each parent halves the rows per cell, and a doubled budget halves the noise, so one doubling of ε pays for about one parent at θ = 4.\nWhen: pause on the ε = 0.4 question and let the room predict k = 4 before advancing; then drag θ and watch the whole staircase slide one tick per doubling.",
      ...stepper(4, {
        el,
        describe: [
          "ε doubles to 0.1, then 0.2: each doubling climbs one step, to k = 2, then k = 3.",
          "Predict: at ε = 0.4, can the marginals afford a fourth parent and 32 cells?",
          "Yes: k = 4. Each of the 32 cells holds about 674 rows against noise of about 120.",
          "ε = 1.6: k = 6. Thirty-two times the budget bought five more parents.",
        ],
        onStep(step) {
          const states = [[0, 1, false], [2, 3, false], [3, 3, true], [3, 4, false], [5, 6, false]];
          const [e, count, guess] = states[step];
          paint(e, ti, count, guess);
        },
      }),
    };
  },
});
