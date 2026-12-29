window.CracktroDeck.slide({
  id: "svm-tradeoff",
  scope: true,
  css: `
    .sv-art { position:relative; width:100%; height:566px; }
    .sv-art svg { display:block; width:100%; height:100%; }
    .sv-lane { --cr-tween:opacity 520ms ease; }
    .sv-lane[data-hidden] { opacity:0; }
    .sv-chunk { --cr-tween:transform 760ms cubic-bezier(.2,.7,.2,1); }
    .sv-drop { --cr-tween:transform 900ms cubic-bezier(.3,1.25,.4,1), opacity 300ms ease; }
    .sv-stem { --cr-tween:stroke-dashoffset 900ms cubic-bezier(.2,.7,.2,1); }
    .sv-ref { --cr-tween:transform 700ms cubic-bezier(.2,.7,.2,1), opacity 400ms ease; }
    .sv-ctl { position:absolute; left:0; top:494px; display:flex; align-items:center; gap:12px; font:600 21px/1 var(--sans); color:var(--ink); }
    .sv-ctl button { font-size:20px; padding:5px 12px; }
    .sv-ctl input { width:200px; }
    .sv-ctl output { min-width:64px; font:700 21px/1 var(--mono); color:var(--blue); }
    .sv-verdict { position:absolute; left:0; top:0; width:940px; font:620 24px/1.25 var(--sans); color:var(--ink);
      border-inline-start:6px solid var(--blue); padding-inline-start:14px; }
  `,
  build({ h, s, svgLabel, stepper, rangeInput, frame, mathButton, uid, paperUrl }) {
    const grid = [0.05, 0.1, 0.2, 0.4, 0.8, 1.6];
    const panels = {
      marital: { name: "never-married", fig: "5(d)", slot: 0, data: {
        NoPrivacy: [11.5, 11.5, 11.5, 11.5, 11.5, 11.5], Majority: [33, 33, 33, 33, 33, 33],
        PrivBayes: [33, 26.5, 22, 19, 18, 17.5], PrivateERM: [38.5, 35, 32, 26, 20.5, 17.5],
        PrivGene: [42, 41.5, 39, 32, 20, 12.5], "PrivateERM (Single)": [32, 26.5, 20.5, 17, 14.5, 19.5] } },
      salary: { name: "income > 50K", fig: "5(c)", slot: 1, data: {
        NoPrivacy: [17, 17, 17, 17, 17, 17], Majority: [25, 25, 25, 25, 25, 25],
        PrivBayes: [25, 26.5, 25, 23, 22, 21.5], PrivateERM: [35.5, 34, 30.5, 27.5, 24.5, 21.5],
        PrivGene: [42.5, 37, 35, 32, 22, 18], "PrivateERM (Single)": [30.5, 27.5, 24.5, 21.5, 19, 24] } },
    };
    const BLUE = "var(--blue)", AMBER = "var(--amber)", PURPLE = "#6a4c93", TEAL = "#0d7259";
    const lab = svgLabel({ fill: "var(--ink)", "font-size": 23, "font-weight": 750 });
    const small = svgLabel({ fill: "var(--muted)", "font-size": 19, "font-weight": 600 });
    const mid = { "text-anchor": "middle" };

    // Geometry: source bar → feeds (width ∝ ε) → four SVM nodes → error dot on a shared axis.
    const SX = 236, SW = 22, FULL = 44, NX = 720, AX0 = 975, AX1 = 1630, LO = 10, HI = 45;
    const ex = v => AX0 + (AX1 - AX0) * (v - LO) / (HI - LO);
    const slotY = k => -36 + k * 24;
    const lanes = [
      { name: "PrivBayes", color: BLUE, sub: "whole ε → one table", y: 104, kind: "table", stage: 0 },
      { name: "PrivateERM", color: AMBER, sub: "ε/4 per task", y: 214, kind: "split", stage: 1 },
      { name: "PrivGene", color: PURPLE, sub: "ε/4 per task", y: 324, kind: "split", stage: 1 },
      { name: "PrivateERM (Single)", color: TEAL, sub: "whole ε, one task", y: 434, kind: "single", stage: 2 },
    ];
    const curve = (x1, y1, x2, y2) => `M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`;
    const particle = (d, w) => s("path", { d, fill: "none", stroke: "white", "stroke-width": Math.max(3, w * .3), "stroke-linecap": "round",
      "stroke-dasharray": "0.1 26", opacity: .85, class: "sv-flow" });
    const flows = [];
    const stems = [];

    lanes.forEach(L => {
      const c = L.color;
      const g = s("g", { class: "sv-lane cr-motion", "data-cr-chart-mark": "", transform: `translate(0 ${L.y})` });
      L.g = g;
      g.append(lab(0, -6, L.name, { fill: c, "font-size": L.name.length > 12 ? 21 : 23 }), small(0, 22, L.sub));
      L.nodes = [0, 1, 2, 3].map(k => s("circle", { cx: NX, cy: slotY(k), r: 10, "stroke-width": 3 }));
      if (L.kind === "split") {
        L.chunks = [0, 1, 2, 3].map(k => {
          const y0 = -FULL / 2 + k * FULL / 4;
          const d = curve(SX + SW, y0 + FULL / 8, NX - 10, slotY(k));
          const feed = s("path", { d, fill: "none", stroke: c, "stroke-width": FULL / 4 - 2, opacity: .75 });
          const p = particle(d, FULL / 4); flows.push(p);
          return s("g", { class: "sv-chunk cr-motion", "data-cr-chart-mark": "" },
            s("rect", { x: SX, y: y0 + 1, width: SW, height: FULL / 4 - 2, fill: c }), feed, p);
        });
        g.append(...L.chunks);
      } else if (L.kind === "table") {
        const d = `M${SX + SW} 0H420`;
        const p = particle(d, FULL); flows.push(p);
        g.append(s("rect", { x: SX, y: -FULL / 2, width: SW, height: FULL, fill: c }),
          s("path", { d, stroke: c, "stroke-width": FULL, opacity: .75 }), p,
          s("g", { transform: "translate(420 -24)" }, [0, 1, 2].flatMap(r => [0, 1, 2, 3].map(q =>
            s("rect", { x: q * 16, y: r * 16, width: 16, height: 16, fill: "var(--wash)", stroke: c, "stroke-width": 1.5 })))),
          s("path", { d: `M484 -24L${NX - 10} ${slotY(0) - 6}V${slotY(3) + 6}L484 24Z`, fill: c, opacity: .16 }));
        [0, 1, 2, 3].forEach(k => {
          const dk = curve(484, slotY(k) * .5, NX - 10, slotY(k));
          const pk = particle(dk, 10); flows.push(pk);
          g.append(s("path", { d: dk, fill: "none", stroke: c, "stroke-width": 4, opacity: .7 }), pk);
        });
        g.append(small(452, 46, "table", mid));
      } else {
        L.feed = s("path", { fill: "none", stroke: c, "stroke-width": FULL, opacity: .75 });
        L.flow = particle("", FULL); flows.push(L.flow);
        g.append(s("rect", { x: SX, y: -FULL / 2, width: SW, height: FULL, fill: c }), L.feed, L.flow);
        L.empty = small(NX + 26, 0, "3 tasks: no ε");
        g.append(L.empty);
      }
      g.append(...L.nodes);
      // Stem from the target node to the landing point; the dot drops along it.
      L.stem = s("path", { fill: "none", stroke: c, "stroke-width": 3, "stroke-dasharray": "1000", class: "sv-stem cr-motion", "data-cr-chart-mark": "" });
      L.dot = s("g", { class: "sv-drop cr-motion", "data-cr-chart-mark": "" },
        s("circle", { r: 15, fill: c, stroke: "white", "stroke-width": 3 }));
      L.val = lab(0, -22, "", { ...mid, fill: c, "font-size": 21 });
      L.dot.append(L.val);
      g.append(L.stem, L.dot);
      stems.push(L);
    });

    const axisY = 486;
    const axis = s("g", {},
      s("line", { x1: AX0, x2: AX1, y1: axisY, y2: axisY, stroke: "var(--ink)", "stroke-width": 2 }),
      [10, 20, 30, 40].map(v => s("g", {},
        s("line", { x1: ex(v), x2: ex(v), y1: 60, y2: axisY, stroke: "var(--rule)", "stroke-width": 1.5 }),
        small(ex(v), axisY + 28, `${v}%`, mid))),
      small((AX0 + AX1) / 2, axisY + 60, "SVM error · ← lower is better", mid));
    const refs = ["Majority", "NoPrivacy"].map(name => {
      const g = s("g", { class: "sv-ref cr-motion", "data-cr-chart-mark": "" },
        s("line", { x1: 0, x2: 0, y1: 52, y2: axisY, stroke: "var(--ink)", "stroke-width": 2.5, "stroke-dasharray": name === "Majority" ? "4 7" : "14 7" }),
        small(0, 40, name, { ...mid, fill: "var(--ink)" }));
      return { name, g };
    });
    const pbLine = s("line", { y1: 160, y2: axisY, stroke: BLUE, "stroke-width": 2, "stroke-dasharray": "3 5", class: "sv-ref cr-motion", "data-cr-chart-mark": "" });
    const description = s("desc", { id: uid("desc") });
    const chart = s("svg", { viewBox: "0 0 1656 566", role: "img", "aria-labelledby": uid("title"), "aria-describedby": uid("desc"), "data-cr-preview": "visual" },
      s("title", { id: uid("title") }, "Privacy budget flowing into four SVM classifiers per method, and where each lands on a shared error scale"),
      description,
      s("g", { "data-cr-chart": "" }, axis, refs.map(r => r.g), pbLine, lanes.map(L => L.g)));

    const marital = h("button", { type: "button" }, "never-married");
    const salary = h("button", { type: "button" }, "income > 50K");
    const epsOut = h("output", {});
    const slider = rangeInput("Privacy budget ε", { min: 0, max: grid.length - 1, value: 3 }, v => paint(panel, stage, +v));
    slider.id = uid("eps");
    const verdict = h("output", { class: "sv-verdict", role: "status", "aria-live": "polite" });
    const art = h("figure", { class: "sv-art" }, chart, verdict,
      h("div", { class: "sv-ctl" }, h("span", { role: "group", "aria-label": "Prediction target", style: "display:flex;gap:8px" }, marital, salary),
        h("label", { for: slider.id }, "ε"), slider, epsOut));

    const pp = v => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "±0");
    let panel = "marital", stage = 0, ei = 3;
    function paint(nextPanel, nextStage, nextEps) {
      panel = nextPanel; stage = Math.max(0, nextStage); ei = Math.max(0, Math.min(grid.length - 1, nextEps));
      const P = panels[panel], at = name => P.data[name][ei], pb = at("PrivBayes");
      marital.setAttribute("aria-pressed", String(panel === "marital"));
      salary.setAttribute("aria-pressed", String(panel === "salary"));
      slider.value = String(ei); epsOut.textContent = `= ${grid[ei]}`;
      refs.forEach(r => { r.g.style.transform = `translateX(${ex(at(r.name)).toFixed(1)}px)`; });
      pbLine.style.transform = `translateX(${ex(pb).toFixed(1)}px)`;
      pbLine.style.opacity = stage >= 1 ? 1 : 0;
      lanes.forEach(L => {
        const shown = L.stage <= stage, v = at(L.name), ty = slotY(P.slot);
        L.g.toggleAttribute("data-hidden", !shown);
        L.g.style.opacity = shown ? 1 : 0;
        L.nodes.forEach((n, k) => {
          const fed = L.kind !== "single" || k === P.slot;
          n.setAttribute("fill", k === P.slot ? L.color : fed ? "white" : "none");
          n.setAttribute("stroke", fed ? L.color : "var(--muted)");
          n.setAttribute("stroke-dasharray", fed ? "" : "4 4");
        });
        if (L.chunks) L.chunks.forEach((c, k) => { c.style.transform = `translateY(${shown ? (k - 1.5) * 4 : 0}px)`; });
        if (L.feed) {
          const d = curve(SX + SW, 0, NX - 10, ty);
          L.feed.setAttribute("d", d); L.flow.setAttribute("d", d);
          L.empty.setAttribute("y", String(P.slot === 0 ? 30 : -24));
        }
        const x = ex(v);
        L.stem.setAttribute("d", `M${NX + 10} ${ty}C${NX + 120} ${ty} ${NX + 120} 0 ${NX + 200} 0H${x.toFixed(1)}`);
        L.stem.style.strokeDashoffset = shown ? "0" : "1000";
        L.dot.style.transform = shown ? `translate(${x.toFixed(1)}px, 0px)` : `translate(${NX + 200}px, -60px)`;
        L.dot.style.opacity = shown ? 1 : 0;
        L.val.textContent = `${v}%`;
      });
      const rivals = ["PrivateERM", "PrivGene"].map(n => +(at(n) - pb).toFixed(1));
      const single = +(at("PrivateERM (Single)") - pb).toFixed(1);
      verdict.textContent = [
        pb < at("Majority") - 1 ? `One table feeds all four: PrivBayes lands ${+(at("Majority") - pb).toFixed(1)} pp below Majority.`
          : `Here PrivBayes is no better than always guessing Majority.`,
        rivals.every(d => d >= 1) ? `Quarter feeds land worse: ${rivals.map(pp).join(" and ")} pp vs PrivBayes.`
          : `At this ε the quarter feeds catch up: ${rivals.map(pp).join(" and ")} pp vs PrivBayes.`,
        single <= -1 ? `The full-ε specialist lands best (${pp(single)} pp); three tasks get nothing.`
          : `The specialist doesn't win here (${pp(single)} pp), and three tasks get nothing.`,
      ][stage];
      description.textContent = `Adult, predict ${P.name}, ε = ${grid[ei]}, approximate readings of Figure ${P.fig}. Errors: ${lanes.filter(L => L.stage <= stage).map(L => `${L.name} ${at(L.name)}%`).join(", ")}; Majority ${at("Majority")}%, NoPrivacy ${at("NoPrivacy")}%. ${verdict.textContent}`;
    }
    marital.addEventListener("click", () => paint("marital", stage, ei));
    salary.addEventListener("click", () => paint("salary", stage, ei));

    const math = mathButton("Readings behind the landing dots", () => {
      const P = panels[panel];
      return [
        { text: `SVM misclassification rate, predicting ${P.name} on Adult: ≈ readings of Fig. ${P.fig} (±1 pp each) at ε = ${grid.join(", ")}.` },
        ...Object.keys(P.data).map(name => ({ text: `${name}: ${P.data[name].join(", ")}%` })),
        { text: "Budget (§5.5): PrivBayes spends ε once and trains all four SVMs on one synthetic table; PrivateERM and PrivGene get ε/4 per classifier; PrivateERM (Single) spends all of ε on one classifier. Feed width is drawn proportional to that budget." },
        { text: "The title holds for both targets at ε = 0.2 and 0.4. At ε = 1.6 the quarter-budget rivals tie or beat PrivBayes, and at small ε the specialist ties or trails it." },
      ];
    });

    paint("marital", 0, 3);
    const el = frame("Evidence / Four SVM classifiers · Adult",
      "Split four ways, rivals lose; given it all, one specialist wins",
      "Feed width = privacy budget. Dots: error on the selected task. Holds at ε = 0.2–0.4.",
      art, [math, h("span", { class: "pb-tag" }, "REPORTED · ≈ READINGS"),
        h("a", { class: "pb-source", href: paperUrl(11) }, "SIGMOD 2014 · Fig. 5(c), 5(d), §5.5")]);

    let start = 0;
    const st = stepper(2, {
      el,
      describe: [
        "Chop ε into four thin feeds: PrivateERM and PrivGene land to the right of PrivBayes.",
        "Pour all of ε into one specialist: it lands best for its task, and three tasks get nothing.",
      ],
      onStep(step) { paint(panel, step, ei); },
    });
    return {
      group: "evidence", el, stepNav: true,
      graph: { stepMs: 800, stillMs: 0 },
      notes: "Reported results, redrawn. What: Figure 5(d) and 5(c), Adult, SVM misclassification for classifiers trained on PrivBayes output versus private SVM methods, averaged over 50 runs; values are approximate readings. Feeds are drawn with width proportional to each classifier's budget, and each dot is the error on the selected task.\nWhy: PrivBayes pays once for a table that serves every task, so it beats methods that split ε four ways at moderate ε; a method given the whole ε for one task usually wins that task but leaves the others with nothing.\nWhen: Reveal the quarter feeds, then the specialist; drag ε to 1.6 to show where the split rivals catch up, and switch to income for the case where PrivBayes sits near Majority.",
      ...st,
      enter(dir) { start = window.CracktroDeck.now(); st.enter(dir); },
      tick(t) {
        const dt = window.CracktroDeck.reducedMotion() ? 0 : Math.max(0, t - start);
        const off = (-(dt / 30) % 26).toFixed(1);
        flows.forEach(f => { f.style.strokeDashoffset = off; });
      },
      still() { flows.forEach(f => { f.style.strokeDashoffset = "0"; }); },
    };
  },
});
