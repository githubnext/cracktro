window.CracktroDeck.slide({
  id: "marginals",
  scope: true,
  css: `
    .mg-art { width:100%; height:566px; margin:0; }
    .mg-art svg { display:block; width:100%; height:100%; }
    .mg-line { fill:none; stroke-width:4; transition:d 760ms cubic-bezier(.2,.7,.2,1), opacity 500ms ease; }
    .mg-ghost { fill:none; stroke-width:2.5; stroke-dasharray:3 6; stroke-linecap:round; --cr-tween:opacity 600ms ease; }
    .mg-trail { fill:none; stroke-width:6; stroke-linecap:round; stroke-dasharray:1 1;
      --cr-tween:stroke-dashoffset 760ms cubic-bezier(.2,.7,.2,1), opacity 500ms ease; }
    .mg-pt { --cr-tween:transform 760ms cubic-bezier(.2,.7,.2,1), opacity 500ms ease; }
    .mg-head { transition:opacity 300ms ease 450ms; }
    .mg-fade { transition:opacity 500ms ease; }
    .mg-tag3 { transition:opacity 300ms ease 400ms; }
    .mg-tag3[style*="opacity: 0"] { transition:opacity 200ms ease; }
    .mg-tag4 { transition:opacity 300ms ease 560ms; }
    .mg-tag4[style*="opacity: 0"] { transition:opacity 200ms ease; }
  `,
  build({ h, s, svgLabel, stepper, frame, mathButton, uid, paperUrl }) {
    const grid = [0.05, 0.1, 0.2, 0.4, 0.8, 1.6];
    const series = [
      { name: "PrivBayes", color: "var(--blue)", shape: "circle", q3: [22, 15, 11, 8, 6, 4], q4: [28, 20, 15, 10, 8, 5] },
      { name: "Laplace", color: "var(--amber)", shape: "square", q3: [61, 54, 44, 31, 19, 11], q4: [71, 70, 67, 62, 53, 41] },
      { name: "Fourier", color: "#6a4c93", shape: "triangle", q3: [53, 42, 30, 18, 10, 6], q4: [68, 66, 60, 49, 35, 22] },
      { name: "Contingency", color: "var(--muted)", shape: "diamond", q3: [43, 42, 41, 39, 35, 29], q4: [52, 51, 49, 47, 42, 35] },
    ];
    series.forEach(sr => { sr.rise = sr.q4.map((v, i) => v - sr.q3[i]); sr.maxRise = Math.max(...sr.rise); });
    const offsets = [-27, -9, 9, 27];
    const left = 130, right = 1300, top = 56, bottom = 476;
    const x = i => left + 40 + (right - left - 80) * i / (grid.length - 1);
    const y = v => bottom - (bottom - top) * v / 80;
    const small = svgLabel({ fill: "var(--muted)", "font-size": 22, "font-weight": 600 });
    const label = svgLabel({ fill: "var(--ink)", "font-size": 25, "font-weight": 760 });
    const center = { "text-anchor": "middle" };
    const marker = (shape, color) => shape === "circle" ? s("circle", { r: 10, fill: "white", stroke: color, "stroke-width": 4 })
      : shape === "square" ? s("rect", { x: -9, y: -9, width: 18, height: 18, fill: "white", stroke: color, "stroke-width": 4 })
        : shape === "triangle" ? s("path", { d: "M0 -11 L10 8 L-10 8 Z", fill: "white", stroke: color, "stroke-width": 4 })
          : s("path", { d: "M0 -11 L11 0 L0 11 L-11 0 Z", fill: color });
    const pathOf = (vals, off) => vals.map((v, i) => `${i ? "L" : "M"}${(x(i) + off).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");

    const parts = series.map((sr, k) => {
      const off = offsets[k];
      const ghost = s("path", { class: "mg-ghost cr-motion", stroke: sr.color, d: pathOf(sr.q3, off), "data-cr-chart-mark": "" });
      const path = s("path", { class: "mg-line cr-motion", stroke: sr.color });
      const trails = grid.map((_, i) => s("path", { class: "mg-trail cr-motion", stroke: sr.color, pathLength: 1,
        d: `M${x(i) + off} ${y(sr.q3[i])} L${x(i) + off} ${y(sr.q4[i]) + 12}`, "data-cr-chart-mark": "" }));
      const pts = grid.map((_, i) => {
        const head = sr.rise[i] >= 3
          ? s("path", { class: "mg-head", d: "M-8 26 L0 16 L8 26", fill: "none", stroke: sr.color, "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round" })
          : null;
        return { g: s("g", { class: "mg-pt cr-motion", "data-cr-chart-mark": "" }, head, marker(sr.shape, sr.color)), head };
      });
      const rise = label(190, 0, `max +${sr.maxRise}`, { fill: sr.color, class: "mg-fade" });
      const tag3 = s("g", { class: "mg-tag3" }, label(0, 0, sr.name, { fill: sr.color }));
      const tag4 = s("g", { class: "mg-tag4" }, label(0, 0, sr.name, { fill: sr.color }), rise);
      return { sr, ghost, path, trails, pts, tag3, tag4, rise };
    });

    const legend3 = small(left, 24, "3-way marginals (Q₃) · ≈ readings of Fig. 4(c)", { fill: "var(--ink)", "font-weight": 720, class: "mg-fade" });
    const legend4 = small(left, 24, "dotted = 3-way (Q₃) · arrow = climb to 4-way (Q₄) · ≈ readings of Fig. 4(c), 4(d)", { fill: "var(--ink)", "font-weight": 720, class: "mg-fade" });
    const description = s("desc", { id: uid("desc") });
    const chart = s("svg", { viewBox: "0 0 1656 566", role: "img", "aria-labelledby": uid("title"), "aria-describedby": uid("desc"),
      "data-cr-preview": "visual" },
      s("title", { id: uid("title") }, "Average variation distance of 3-way and 4-way marginals on NLTCS by privacy budget"),
      description,
      s("g", { "data-cr-chart": "" },
        [0, 20, 40, 60, 80].map(v => s("g", {},
          s("line", { x1: left, x2: right, y1: y(v), y2: y(v), stroke: "var(--rule)", "stroke-width": 1.5 }),
          small(left - 14, y(v) + 8, `${v}%`, { "text-anchor": "end" }))),
        grid.map((e, i) => small(x(i), bottom + 32, e, center)),
        small((left + right) / 2, bottom + 66, "privacy budget ε  ·  error = average variation distance, lower is better", center),
        legend3, legend4,
        parts.map(p => s("g", {}, p.ghost, p.path)),
        parts.map(p => s("g", {}, p.trails)),
        parts.map(p => s("g", {}, p.pts.map(pt => pt.g))),
        s("g", { transform: `translate(${right + 22} 0)` }, parts.map(p => [p.tag3, p.tag4]))));

    const art = h("figure", { class: "mg-art" }, chart);

    const placeTags = (mode, key) => {
      const tags = parts.map(p => ({ p, at: y(p.sr[mode].at(-1)) + 8 })).sort((a, b) => a.at - b.at);
      tags.forEach((t, i) => { if (i) t.at = Math.max(t.at, tags[i - 1].at + 32); });
      const over = Math.max(0, tags.at(-1).at - (bottom + 8));
      tags.forEach(t => { t.at -= over; });
      for (let i = tags.length - 2; i >= 0; i--) tags[i].at = Math.min(tags[i].at, tags[i + 1].at - 32);
      tags.forEach(({ p, at }) => p[key].setAttribute("transform", `translate(0 ${at})`));
    };
    placeTags("q3", "tag3");
    placeTags("q4", "tag4");

    function paint(step) {
      const mode = step ? "q4" : "q3";
      legend3.style.opacity = step ? "0" : "1";
      legend4.style.opacity = step ? "1" : "0";
      parts.forEach(({ sr, ghost, path, trails, pts, rise }, k) => {
        const off = offsets[k];
        const vals = sr[mode];
        const dim = step === 2 && sr.name !== "PrivBayes";
        path.style.d = `path("${pathOf(vals, off)}")`;
        path.style.opacity = dim ? ".4" : "1";
        ghost.style.opacity = step ? ".55" : "0";
        trails.forEach(t => { t.style.strokeDashoffset = step ? "0" : "1"; t.style.opacity = step ? "1" : "0"; });
        pts.forEach(({ g, head }, i) => {
          g.style.transform = `translate(${x(i) + off}px, ${y(vals[i])}px)`;
          if (head) head.style.opacity = step ? "1" : "0";
        });
        rise.style.opacity = step === 2 ? "1" : "0";
      });
      parts.forEach(p => {
        p.tag3.style.opacity = step ? "0" : "1";
        p.tag4.style.opacity = step ? "1" : "0";
      });
      description.textContent = step
        ? `NLTCS, approximate readings of Figure 4. Rise from 3-way to 4-way marginals at ε = 0.05 to 1.6: ${series.map(sr => `${sr.name} ${sr.rise.join(", ")} points, reaching ${sr.q4.join(", ")} percent`).join("; ")}.`
        : `NLTCS, 3-way marginals, approximate readings of Figure 4(c): ${series.map(sr => `${sr.name} ${sr.q3.join(", ")} percent`).join("; ")} for ε = 0.05 to 1.6.`;
    }

    const math = mathButton("How much each method climbs from Q₃ to Q₄", () => [
      { text: "Rise at each ε = Q₄ error − Q₃ error, from ≈ readings of Fig. 4(c) and 4(d) (±2 pp each), ε = 0.05, 0.1, 0.2, 0.4, 0.8, 1.6:" },
      ...series.map(sr => ({ text: `${sr.name}: ${sr.q3.map((v, i) => `${v}→${sr.q4[i]}`).join(", ")}`, math: `\\text{rise} = ${sr.rise.map(r => `+${r}`).join(",\\ ")}` })),
      { text: "Laplace and Fourier perturb each requested marginal, so more and wider marginals mean more noise. PrivBayes derives every marginal from one noisy Bayesian network. Contingency also rises little, but its error stays 29–52%." },
    ]);

    const el = frame("Evidence / α-way marginals · NLTCS",
      "Widen the queries to 4-way: PrivBayes climbs least and stays lowest",
      "Error over every 3-way, then 4-way, marginal of 16 survey attributes, 50 runs. Laplace and Fourier noise each query; PrivBayes noises one model.",
      art, [math, h("span", { class: "pb-tag" }, "REPORTED · ≈ READINGS OF PLOTTED POINTS (±2 PP)"),
        h("a", { class: "pb-source", href: paperUrl(10) }, "SIGMOD 2014 · PDF p. 10 · Fig. 4(c), 4(d), §5.4")]);

    const st = stepper(2, {
      el,
      describe: [
        "Widen to 4-way marginals: the 3-way lines stay as dotted ghosts and every point climbs, Laplace and Fourier by up to 34 points.",
        "Compare the climbs: PrivBayes rises at most 6 points and stays lowest at every ε; Contingency rises at most 9 but stays far higher.",
      ],
      onStep(step) { paint(step); },
    });
    paint(0);

    return {
      group: "evidence", el, stepNav: true,
      notes: "Reported results, redrawn. What: Figure 4(c) and 4(d), NLTCS, average variation distance of all 3-way and 4-way marginals against ε. Values are approximate readings of the plotted points (±2 pp); rises are differences of those readings.\nWhy: Laplace and Fourier noise the requested marginals directly, so asking for more and wider marginals adds noise: they climb 10 to 34 points. PrivBayes answers any marginal from one noisy network and climbs 1 to 6 points. Contingency also climbs only 6 to 9 points, but its error stays 35 to 52 percent on 4-way marginals.\nWhen: Show 3-way, ask which curves will move, then widen and let the arrows answer. Mention that the paper reports the same pattern on Adult, TPC-E and BR2000.",
      ...st,
    };
  },
});
