window.CracktroDeck.slide({
  id: "ten-terabytes",
  scope: true,
  css: `
    .tt-art { width:100%; height:566px; display:grid; grid-template-rows:56px 1fr; gap:0; }
    .tt-art > svg { display:block; width:100%; height:100%; }
    .tt-bar { transform-box:fill-box; transform-origin:center bottom; }
    .tt-bar[data-current] { stroke:var(--ink); stroke-width:4; }
    .tt-control { display:flex; align-items:center; gap:22px; font-size:25px; padding-left:150px; }
    .tt-control label { font-weight:700; color:var(--ink); white-space:nowrap; }
    .tt-control input { width:300px; height:36px; margin:0; }
    .tt-readout { font:650 25px/1.2 var(--mono); color:var(--ink); white-space:nowrap; }
    .tt-readout b { color:var(--blue); }
    .tt-readout i { font-style:normal; color:var(--amber); }
    .tt-verdict { margin-left:6px; padding:4px 14px; border-radius:8px; color:white; background:var(--blue); font:750 23px/1.2 var(--sans); white-space:nowrap; }
    .tt-art[data-drowned="true"] .tt-verdict { background:var(--amber); }
    .tt-halo { paint-order:stroke; stroke:var(--paper); stroke-width:6px; stroke-linejoin:round; }
  `,
  build({ h, s, svgLabel, stepper, rangeInput, frame, mathButton, uid, url, paperUrl, sci, log10 }) {
    const n = 1e6, values = 20, noise = 10;
    const ds = Array.from({ length: 10 }, (_, i) => i + 1);
    const lo = -8, hi = 6;
    const W = 1656, H = 510, top = 30, floor = 440, left = 150, right = 1460, seaRight = 1640;
    const y = v => floor - (floor - top) * (v - lo) / (hi - lo);
    const band = (right - left) / ds.length;
    const small = svgLabel({ fill: "var(--muted)", "font-size": 22, "font-weight": 600 });
    const label = svgLabel({ fill: "var(--ink)", "font-size": 26, "font-weight": 740 });
    const center = { "text-anchor": "middle" };
    const sup = e => e === 0 ? "1" : `10${String(e).replace(/[-0-9]/g, c => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)])}`;
    const fmt = v => v >= 1e7 || v < 0.01 ? sci(v) : String(Number(v.toPrecision(3))).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    const perCell = d => n / values ** d;
    const surface = y(log10(noise));
    const bars = ds.map(d => {
      const rect = s("rect", {
        x: left + band * (d - 1) + 20, y: top, width: band - 40, height: floor - top, rx: 4,
        fill: "var(--blue)", class: "tt-bar cr-motion", "data-cr-chart-mark": "",
      });
      rect.style.transform = "scaleY(0)";
      rect.style.opacity = "0";
      return rect;
    });
    const valueText = label(0, 0, "", { ...center, class: "tt-halo" });
    const gx = left + band * 9.5 + band / 2 - 8, deep = y(log10(perCell(10)));
    const gauge = s("g", { class: "cr-motion", "data-cr-chart-mark": "" },
      s("line", { x1: gx, x2: gx, y1: deep - 4, y2: surface + 18, stroke: "var(--amber)", "stroke-width": 4 }),
      s("path", { d: `M${gx} ${surface + 6} L${gx - 11} ${surface + 24} L${gx + 11} ${surface + 24} Z`, fill: "var(--amber)" }),
      label(gx + 16, y(-3) - 6, "10⁸×", { fill: "var(--ink)", class: "tt-halo" }),
      label(gx + 16, y(-3) + 24, "deep", { fill: "var(--ink)", class: "tt-halo" }));
    gauge.style.opacity = "0";
    const sea = s("path", { fill: url("water") });
    const crest = s("path", { fill: "none", stroke: "var(--amber)", "stroke-width": 5, "stroke-linecap": "round" });
    const A = 5, L = 230;
    function wave(phase) {
      let top = "", pts = [];
      for (let x = left; x <= seaRight; x += 10) pts.push(`${x} ${(surface + A * Math.sin((x - left) / L * 2 * Math.PI + phase)).toFixed(1)}`);
      top = `M${pts.join(" L")}`;
      crest.setAttribute("d", top);
      sea.setAttribute("d", `${top} L${seaRight} ${floor} L${left} ${floor} Z`);
    }
    wave(0);
    const description = s("desc", { id: uid("desc") });
    const chart = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "data-cr-preview": "visual",
      "aria-labelledby": uid("title"), "aria-describedby": uid("desc") },
      s("title", { id: uid("title") }, "Average rows per cell sinking under a constant sea of Laplace noise as attributes are added"),
      description,
      s("defs", {}, s("pattern", { id: uid("water"), width: 14, height: 14, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" },
        s("rect", { width: 14, height: 14, fill: "var(--amber)", opacity: .26 }),
        s("line", { x1: 0, y1: 0, x2: 0, y2: 14, stroke: "var(--amber)", "stroke-width": 3, opacity: .45 }))),
      s("g", { "data-cr-chart": "" },
        [-8, -6, -4, -2, 0, 2, 4].map(e => s("g", {},
          s("line", { x1: left, x2: seaRight, y1: y(e), y2: y(e), stroke: "var(--rule)", "stroke-width": 1.5 }),
          small(left - 14, y(e) + 8, sup(e), { "text-anchor": "end" }))),
        bars, sea, crest, valueText, gauge,
        label(seaRight - 4, surface - 18, "noise ≈ 10 per cell, at any d", { "text-anchor": "end", fill: "var(--amber)", class: "tt-halo" }),
        label(seaRight - 4, surface + 44, "NOISE SEA", { "text-anchor": "end", fill: "var(--amber)", "letter-spacing": "0.14em" }),
        ds.map(d => small(left + band * (d - 0.5), floor + 30, d, center)),
        small((left + right) / 2, floor + 62, "attributes d, 20 values each", center),
        small(20, 18, "average rows per cell, log scale", { "font-weight": 720 })));

    const readout = h("output", { class: "tt-readout", "aria-live": "polite" });
    const verdict = h("span", { class: "tt-verdict" });
    const slider = rangeInput("Attributes", { min: 1, max: 10, value: 1 }, paint);
    slider.id = uid("d");
    const art = h("figure", { class: "tt-art" },
      h("div", { class: "tt-control" }, h("label", { for: slider.id }, "Attributes d"), slider, readout, verdict),
      chart);

    let current = 1;
    function paint(d) {
      current = d;
      slider.value = String(d);
      const per = perCell(d);
      bars.forEach((bar, i) => {
        const on = i + 1 <= d;
        bar.style.transform = `scaleY(${on ? (log10(perCell(i + 1)) - lo) / (hi - lo) : 0})`;
        bar.style.opacity = on ? "1" : "0";
        bar.toggleAttribute("data-current", i + 1 === d);
      });
      valueText.setAttribute("x", left + band * (d - 0.5));
      valueText.setAttribute("y", y(log10(per)) - 16);
      valueText.textContent = fmt(per);
      gauge.style.opacity = d === 10 ? "1" : "0";
      const drowned = per < noise;
      art.dataset.drowned = String(drowned);
      readout.replaceChildren(`d = ${d} · ${fmt(values ** d)} cells · `, h("b", {}, `${fmt(per)} rows`), " vs ", h("i", {}, "noise ≈ 10"));
      verdict.textContent = drowned ? "noise wins" : "signal wins";
      description.textContent = `One million rows, ${d} attributes of 20 values: ${fmt(values ** d)} cells, ${fmt(per)} rows per cell, under a constant noise level of about 10. ${drowned ? "The column is under the noise." : "The column stands above the noise."}`;
    }
    paint(1);

    const math = mathButton("Why the full table drowns", () => {
      const per = perCell(current);
      return [
        { text: `With \`d\` = ${current} attributes, the table has ${fmt(values ** current)} cells and each holds ${fmt(per)} rows on average, against noise of about 10.` },
        { text: "`n` is the number of rows (one million) and every attribute has 20 values, so the number of cells `m` is 20 multiplied by itself `d` times. Each new attribute divides the rows per cell by 20.", math: `m = 20^${current} = ${fmt(values ** current)}` },
        { text: "The average count per cell is the number of rows divided by the number of cells. It is the height of each blue column.", math: `n / m = 10^6 / ${fmt(values ** current)} = ${fmt(per)}` },
        { text: "Differential privacy adds Laplace noise to every published count. The paper puts its average magnitude at about 10 for ε = 0.1: a Laplace scale of 1/ε. It does not depend on `d`, so the sea level never moves. Source: Zhang et al., SIGMOD 2014, PDF p. 1, §1 (Signal-to-noise ratio).", math: "E|η| = 1/ε = 1/0.1 = 10" },
        { text: "The column goes under at d = 4 (6.25 < 10). At d = 10, the paper's example, m = 20^10 ≈ 10^13 cells and n/m ≈ 10^-7: signal ÷ noise ≈ 10^-8, eight powers of ten under the surface. The columns use the paper's numbers and formula; no dataset was measured." },
      ];
    });

    const el = frame("Zhang · Cormode · Procopiuc · Srivastava · Xiao · SIGMOD 2014",
      "Add four columns and the noise wins",
      "Publish a private one-million-row table cell by cell: every extra attribute splits the same rows twenty ways, but the noise per cell stays put.",
      art, [math, h("span", { class: "pb-tag" }, "ILLUSTRATIVE · DERIVED FROM PAPER'S §1 EXAMPLE"),
        h("a", { class: "pb-source", href: paperUrl(1) }, "SIGMOD 2014 · PDF p. 1 · §1")]);

    const st = stepper(2, {
      el,
      describe: [
        "Four attributes: 160,000 cells hold 6.25 rows each, and the column slips under the noise of about 10.",
        "Ten attributes, the paper's example: about 10¹³ cells hold 10⁻⁷ rows each, eight powers of ten under the noise.",
      ],
      onStep(step) { paint([1, 4, 10][step]); },
    });
    let start = 0;
    const PERIOD = 4200;
    return {
      group: "hook", el, stepNav: true,
      graph: { stepMs: 800, stillMs: 0 },
      notes: "Illustrative, derived from the paper's example. What: The paper's own example: one million rows, attributes of 20 values, Laplace noise of about 10 per cell at ε = 0.1, drawn as a sea at a fixed level.\nWhy: Rows per cell fall twentyfold with each attribute while the sea level stays fixed, so by four attributes the column is under water and by ten it is eight powers of ten deep.\nWhen: Ask the room how many columns it takes before noise wins, then step from 1 to 4 to 10 attributes or drag the slider.",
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
