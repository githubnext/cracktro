window.CracktroDeck.slide({
  id: "break-the-path",
  scope: true,
  css: `
    .bp-wrap { height: 100%; display: grid; grid-template-rows: minmax(0, 1fr) auto; gap: 10px; }
    .bp-art { width: 100%; height: 100%; display: block; }
    .bp-art text { fill: var(--pd-ink); }
    .bp-art .bp-mono { font-family: var(--mono); font-weight: 650; letter-spacing: .03em; }
    .bp-art .bp-muted { fill: var(--pd-muted); }
    .bp-art .bp-amber { fill: var(--pd-path); }
    .bp-art .bp-teal { fill: var(--pd-option); }
    .bp-art .bp-blue { fill: var(--pd-blue); }
    .bp-art .bp-coral { fill: var(--pd-lock); }
    .bp-art .bp-beat { transition: opacity .5s, transform .6s cubic-bezier(.2,.8,.25,1); }
    .bp-art .bp-draw { stroke-dasharray: 1; stroke-dashoffset: 0; transition: stroke-dashoffset 1s cubic-bezier(.3,.7,.2,1); }
    .bp-art[data-beat="0"] .bp-b1, .bp-art[data-beat="0"] .bp-b2, .bp-art[data-beat="1"] .bp-b2 { opacity: 0; transform: translateY(-14px); }
    .bp-art[data-beat="0"] .bp-b2 .bp-draw, .bp-art[data-beat="1"] .bp-b2 .bp-draw { stroke-dashoffset: 1; }
    .bp-art .bp-panel { transition: opacity .5s; }
    .bp-art:is([data-beat="0"], [data-beat="1"], [data-beat="2"]) .bp-p3,
    .bp-art:not([data-beat="4"]) .bp-p4 { opacity: .22; }
    .bp-art:not([data-beat="4"]) .bp-b4 { opacity: 0; }
    .bp-art .bp-shock-x { transition: opacity .4s; }
    .bp-art[data-beat="0"] .bp-shock-x { opacity: 0; }
    .bp-art .bp-team { transition: transform .45s cubic-bezier(.2,.8,.25,1); }
    .bp-art .bp-team .bp-hold { fill: var(--pd-path); transition: opacity .3s; }
    .bp-art .bp-team .bp-go { fill: var(--pd-blue); opacity: 0; transition: opacity .3s; }
    .bp-art .bp-team.on .bp-hold { opacity: 0; }
    .bp-art .bp-team.on .bp-go { opacity: 1; }
    .bp-art .bp-front { transition: transform .45s cubic-bezier(.2,.8,.25,1); }
    .bp-art .bp-curve { transition: d .5s; }
    .bp-controls { display: grid; grid-template-columns: 1fr 1fr; gap: 60px; }
    .bp-ctl { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 16px; }
    .bp-ctl label { font: 650 21px/1.1 var(--mono); color: var(--pd-muted); text-transform: uppercase; letter-spacing: .05em; }
    .bp-ctl input { width: 100%; min-width: 0; height: 36px; margin: 0; cursor: pointer; }
    .bp-ctl output { font: 750 24px/1.1 var(--mono); color: var(--pd-blue); min-width: 9.5ch; text-align: right; }
    .bp-pop { animation: bp-pop .45s ease-out; }
    @keyframes bp-pop { from { opacity: .2; transform: translateY(6px); } to { opacity: 1; transform: none; } }
    .cr-still .bp-art *, html.motion-off .bp-art * { transition: none !important; }
    .cr-still .bp-pop, html.motion-off .bp-pop { animation: none !important; }
    @media (prefers-reduced-motion: reduce) { .bp-art * { transition: none !important; } .bp-pop { animation: none !important; } }
  `,
  build({ h, s, stepper, uid, url, frame }) {
    const t = (x, y, label, size, cls = "", extra = {}) => s("text", { x, y, class: cls, style: `font-size:${size}px`, ...extra }, label);
    const mono = (x, y, label, size, cls = "", extra = {}) => t(x, y, label, size, `bp-mono ${cls}`, extra);
    const star = (cx, cy, r, attrs) => s("path", {
      d: Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r;
        return `${i ? "L" : "M"}${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`;
      }).join("") + "Z", ...attrs,
    });

    // Top band: the locked corridor, the outside observer and the superior branch.
    const pathD = "M0 160 C80 146 140 176 220 160 S360 146 440 160 S580 174 660 160 S800 146 880 160 S960 170 1000 160";
    const top = s("g", {},
      s("path", { d: "M0 118H1000 M0 202H1000", stroke: "var(--pd-lock)", "stroke-width": 8, "stroke-linecap": "round" }),
      s("path", { d: pathD, fill: "none", stroke: "var(--pd-path)", "stroke-width": 7, "stroke-linecap": "round" }),
      ...[120, 330, 540, 750, 930].map(x => s("circle", { cx: x, cy: 160, r: 10, fill: "var(--pd-path)", stroke: "var(--pd-bg)", "stroke-width": 3 })),
      mono(14, 236, "INSIDE THE LOOP: DOING", 21, "bp-coral"),
      t(330, 236, "“Path-dependent behavior … excludes path-breaking behavior.”", 24, "bp-muted", { "font-style": "italic" }),
      s("g", { class: "bp-beat bp-b1" },
        s("path", { d: "M240 54 L120 114 M240 54 L360 114", stroke: "var(--pd-ink)", "stroke-width": 2.5, "stroke-dasharray": "6 8", fill: "none" }),
        s("path", { d: "M204 44 Q240 18 276 44 Q240 70 204 44Z", fill: "none", stroke: "var(--pd-ink)", "stroke-width": 4 }),
        s("circle", { cx: 240, cy: 44, r: 9, fill: "var(--pd-ink)" }),
        mono(300, 34, "STEP OUTSIDE: FROM DOING TO OBSERVING", 22, ""),
        t(300, 70, "assumption surfacing · reframing · paradoxical intervention (“do more of it”)", 23, "bp-muted")),
      s("g", { class: "bp-beat bp-b2" },
        s("path", { d: "M760 118 C800 60 860 40 930 34", pathLength: 1, class: "bp-draw", fill: "none", stroke: "var(--pd-blue)", "stroke-width": 7, "stroke-linecap": "round", "marker-end": url("tip") }),
        star(985, 34, 30, { fill: "var(--pd-blue)" }),
        mono(1030, 30, "MINIMUM CONDITION FOR PATH BREAKING", 22, "bp-blue"),
        t(1030, 66, "Restore a real choice: at least one superior alternative.", 25, ""),
        t(1030, 98, "An inferior option is no real choice.", 22, "bp-muted")),
      s("g", { transform: "translate(1080 128)" },
        s("path", { d: "M26 0 L6 40 H24 L12 76 L46 28 H28 L40 0Z", fill: "none", stroke: "var(--pd-muted)", "stroke-width": 3, "stroke-linejoin": "round" }),
        mono(66, 22, "WAIT FOR A SHOCK?", 22, "bp-muted"),
        t(66, 56, "Fatalistic: shocks are rare; the firm may fail first.", 23, "bp-muted"),
        s("path", { class: "bp-shock-x", d: "M60 14 H306", stroke: "var(--pd-lock)", "stroke-width": 4 })),
      s("g", { class: "bp-beat bp-b4" },
        mono(1146, 236, "ORDER IT FROM THE TOP? “CLEARLY LIMITED”", 20, "bp-coral")));

    // Learning loop: deterministic catch-up arithmetic.
    const OLD = 100, MONTHS = 36;
    const cost = x => 60 + 100 / Math.pow(1 + x, .6);
    const learn = sub => {
      let x = 0, spent = 0, caught = null;
      const pts = [];
      for (let k = 0; k <= MONTHS; k++) {
        const c = cost(x), subsidized = caught === null && c > OLD;
        if (caught === null && c <= OLD) caught = k;
        pts.push({ k, c, eff: subsidized ? c - sub : c });
        const u = caught === null ? Math.min(1, Math.max(0, (OLD + sub - c) / 50)) : 1;
        if (caught === null) spent += sub * u * .25;
        x += u * .25;
      }
      return { pts, caught, spent: Math.round(spent) };
    };
    const LX0 = 70, LX1 = 780, LY = v => 548 - (v - 50) / 120 * 210, LXk = k => LX0 + (LX1 - LX0) * k / MONTHS;
    const linePath = (pts, key, until = MONTHS) => pts.filter(p => p.k <= until).map((p, i) => `${i ? "L" : "M"}${LXk(p.k).toFixed(1)} ${LY(p[key]).toFixed(1)}`).join("");
    const curve = s("path", { class: "bp-curve", fill: "none", stroke: "var(--pd-blue)", "stroke-width": 6, "stroke-linejoin": "round", "data-cr-chart-mark": "" });
    const effCurve = s("path", { class: "bp-curve", fill: "none", stroke: "var(--pd-blue)", "stroke-width": 3, "stroke-dasharray": "9 7", opacity: .8 });
    const band = s("path", { class: "bp-curve", fill: url("hatch"), stroke: "none" });
    const catchLine = s("path", { stroke: "var(--pd-ink)", "stroke-width": 2, "stroke-dasharray": "4 6" });
    const catchText = mono(0, 0, "", 20, "");
    const learnRead = mono(LX1, 330, "", 24, "bp-blue", { "text-anchor": "end" });
    const stuck = learn(0);
    const p3 = s("g", { class: "bp-panel bp-p3" },
      s("rect", { x: 0, y: 282, width: 810, height: 298, rx: 14, fill: "var(--pd-panel)", stroke: "var(--pd-rule)", "stroke-width": 2 }),
      mono(20, 316, "LEARNING LOOP → SUBSIDIZE THE CATCH-UP", 22, "bp-amber"),
      learnRead,
      ...[60, 100, 140].map(v => s("g", {},
        s("path", { d: `M${LX0} ${LY(v)}H${LX1}`, stroke: "var(--pd-rule)", "stroke-width": 1.5 }),
        mono(LX0 - 10, LY(v) + 7, String(v), 18, "bp-muted", { "text-anchor": "end" }))),
      mono(LX0 - 52, 366, "UNIT COST", 16, "bp-muted"),
      ...[0, 12, 24, 36].map(k => mono(LXk(k), 572, k ? `${k} mo` : "0", 18, "bp-muted", { "text-anchor": "middle" })),
      s("path", { d: linePath(stuck.pts, "c"), fill: "none", stroke: "var(--pd-muted)", "stroke-width": 3, "stroke-dasharray": "2 7", "stroke-linecap": "round" }),
      mono(LX1, LY(160) - 10, "NO SUBSIDY: UNUSED, SO IT NEVER LEARNS", 17, "bp-muted", { "text-anchor": "end" }),
      s("path", { d: `M${LX0} ${LY(OLD)}H${LX1}`, stroke: "var(--pd-path)", "stroke-width": 6 }),
      mono(LX1, LY(OLD) - 10, "OLD PRACTICE, ALREADY LEARNED", 17, "bp-amber", { "text-anchor": "end" }),
      band, effCurve, curve, catchLine, catchText);

    // Coordination loop: threshold cascade over a fixed list.
    const TH = [2, 3, 3, 4, 4, 5, 10, 10, 11, 12, 12, 13, 13, 14, 15, 15, 16, 17, 18, 19];
    const cascade = c => {
      const round = TH.map(() => null);
      let count = c, r = 0, changed = c > 0;
      while (changed) {
        changed = false; r++;
        const now = count;
        TH.forEach((th, i) => { if (round[i] === null && now >= th) { round[i] = r; count++; changed = true; } });
      }
      return { round, switched: round.filter(v => v !== null).length, front: count };
    };
    const CX0 = 940, CX = v => CX0 + v * 33;
    const seen = {};
    const teams = TH.map(th => {
      const slot = seen[th] = (seen[th] ?? -1) + 1;
      const x = CX(th), y = 520 - slot * 44;
      const g = s("g", { class: "bp-team" },
        s("circle", { class: "bp-hold", cx: x, cy: y, r: 15 }),
        s("path", { class: "bp-go", d: `M${x} ${y - 19}L${x + 19} ${y}L${x} ${y + 19}L${x - 19} ${y}Z` }));
      return g;
    });
    const pilots = Array.from({ length: 6 }, (_, i) => s("path", {
      d: `M${900} ${520 - i * 34 - 13}L${913} ${520 - i * 34}L${900} ${520 - i * 34 + 13}L${887} ${520 - i * 34}Z`,
      fill: "var(--pd-blue)", class: "bp-beat",
    }));
    const front = s("g", { class: "bp-front" },
      s("path", { d: `M${CX0} 372V545`, stroke: "var(--pd-blue)", "stroke-width": 4, "stroke-dasharray": "10 6" }),
      s("path", { d: `M${CX0 - 10} 372 L${CX0} 356 L${CX0 + 10} 372Z`, fill: "var(--pd-blue)" }));
    const coordRead = mono(1660, 330, "", 24, "bp-blue", { "text-anchor": "end" });
    const p4 = s("g", { class: "bp-panel bp-p4" },
      s("rect", { x: 860, y: 282, width: 820, height: 298, rx: 14, fill: "var(--pd-panel)", stroke: "var(--pd-rule)", "stroke-width": 2 }),
      mono(880, 316, "COORDINATION LOOP → MAKE SWITCHERS VISIBLE", 22, "bp-amber"),
      coordRead,
      s("path", { d: `M${CX0} 545H${CX(21)}`, stroke: "var(--pd-rule)", "stroke-width": 3 }),
      ...[0, 5, 10, 15, 20].map(v => mono(CX(v), 572, String(v), 18, "bp-muted", { "text-anchor": "middle" })),
      mono(CX(21), 572, "OTHERS SEEN SWITCHING", 16, "bp-muted", { "text-anchor": "end" }),
      mono(900, 572, "PILOTS", 15, "bp-blue", { "text-anchor": "middle" }),
      mono(CX(7.5), 380, "THE GAP", 17, "bp-muted", { "text-anchor": "middle" }),
      mono(CX(7.5), 400, "everyone waits", 15, "bp-muted", { "text-anchor": "middle" }),
      ...pilots, front, ...teams);

    const art = s("svg", { class: "bp-art", viewBox: "0 0 1680 585", role: "img", "data-cr-chart": "" },
      s("defs", {},
        s("marker", { id: uid("tip"), viewBox: "0 0 12 12", refX: 6, refY: 6, markerWidth: 3.2, markerHeight: 3.2, orient: "auto" },
          s("path", { d: "M0 0L12 6L0 12Z", fill: "var(--pd-blue)" })),
        s("pattern", { id: uid("hatch"), width: 12, height: 12, patternUnits: "userSpaceOnUse" },
          s("path", { d: "M-3 3L3 -3M0 12L12 0M9 15L15 9", stroke: "var(--pd-blue)", "stroke-width": 2, opacity: .5 }))),
      top, p3, p4);

    // Controls.
    const subIn = h("input", { type: "range", min: 0, max: 100, step: 5, value: 75, "aria-label": "Subsidy per unit of work, old practice costs 100" });
    const subOut = h("output", {}, "");
    const comIn = h("input", { type: "range", min: 0, max: 6, step: 1, value: 4, "aria-label": "Visible commitments by pilot teams" });
    const comOut = h("output", {}, "");
    const controls = h("div", { class: "bp-controls" },
      h("div", { class: "bp-ctl" }, h("label", {}, "Subsidy / unit"), subIn, subOut),
      h("div", { class: "bp-ctl" }, h("label", {}, "Visible pilots"), comIn, comOut));

    const pop = el => { el.classList.remove("bp-pop"); void el.getBoundingClientRect(); el.classList.add("bp-pop"); };
    let sub = 75, com = 0;
    function paintLearn(animate) {
      const r = learn(sub);
      const until = r.caught ?? MONTHS;
      curve.setAttribute("d", linePath(r.pts, "c"));
      effCurve.setAttribute("d", r.caught === null && sub === 0 ? "" : linePath(r.pts, "eff", until));
      const top = r.pts.filter(p => p.k <= until), bottom = [...top].reverse();
      band.setAttribute("d", sub && top.length > 1
        ? `${linePath(top, "c")}${bottom.map(p => `L${LXk(p.k).toFixed(1)} ${LY(p.eff).toFixed(1)}`).join("")}Z` : "");
      if (r.caught !== null) {
        const x = LXk(r.caught);
        catchLine.setAttribute("d", `M${x} ${LY(165)}V548`);
        catchText.setAttribute("x", x + 10); catchText.setAttribute("y", LY(150));
        catchText.textContent = `CAUGHT UP · MONTH ${r.caught}`;
      } else { catchLine.setAttribute("d", ""); catchText.textContent = ""; }
      const text = r.caught === null ? "never catches up in 36 months" : `catches up in ${r.caught} months · subsidy ≈ ${r.spent}`;
      learnRead.textContent = text;
      learnRead.setAttribute("class", `bp-mono ${r.caught === null ? "bp-coral" : "bp-blue"}`);
      subOut.textContent = String(sub);
      subIn.value = String(sub);
      subIn.setAttribute("aria-valuetext", `${sub} per unit: ${text}`);
      if (animate) pop(learnRead);
      return text;
    }
    function paintCoord(animate) {
      const r = cascade(com);
      const delay = window.CracktroDeck.reducedMotion() || !animate ? 0 : 1;
      teams.forEach((g, i) => {
        g.style.transitionDelay = delay && r.round[i] ? `${(r.round[i] - 1) * .28}s` : "0s";
        g.querySelectorAll("circle, path").forEach(n => { n.style.transitionDelay = g.style.transitionDelay; });
        g.classList.toggle("on", r.round[i] !== null);
      });
      pilots.forEach((p, i) => { p.style.opacity = i < com ? 1 : .12; });
      const rounds = Math.max(0, ...r.round.filter(v => v !== null));
      front.style.transitionDuration = delay ? `${.3 + rounds * .28}s` : "0s";
      front.style.transform = `translateX(${CX(Math.min(r.front, 20.5)) - CX0}px)`;
      const text = r.switched === 20 ? `${com} visible → all 20 teams switch` : r.switched ? `${com} visible → stalls at ${r.switched} of 20` : `${com} visible → nobody moves`;
      coordRead.textContent = text;
      coordRead.setAttribute("class", `bp-mono ${r.switched === 20 ? "bp-blue" : "bp-coral"}`);
      comOut.textContent = `${com} of 6`;
      comIn.value = String(com);
      comIn.setAttribute("aria-valuetext", text);
      if (animate) pop(coordRead);
      return text;
    }
    subIn.addEventListener("input", () => { sub = subIn.valueAsNumber; paintLearn(true); });
    comIn.addEventListener("input", () => { com = comIn.valueAsNumber; paintCoord(true); });

    const descriptions = [
      "An observer steps outside the locked corridor: from doing to observing. Tools named by the paper: assumption surfacing, reframing for emotional attachment, and paradoxical intervention, asking the system to do more of the behavior.",
      "A blue branch leaves the corridor toward a superior alternative: the minimum condition for path breaking is restoring a real choice with at least one superior option.",
      "Synthetic learning model: the old practice costs 100 per unit; the new one starts at 160 and gets cheaper only with use. With no subsidy nobody uses it, so it never learns. A subsidy of 75 per unit lets it catch up in 18 months at a total subsidy of about 284.",
      "Synthetic coordination model: 20 teams each switch once a fixed number of others have. With 3 visible pilot teams the cascade stalls at 6 of 20; with 4, all 20 switch. Ordering a switch from the top is clearly limited, and the paper does not test these interventions empirically.",
    ];
    const el = frame("Implications · breaking a path", "Break the loop, not the people",
      "Insiders can’t choose their way out. Step outside, restore a better choice, and aim the intervention at the loop that locked it in.",
      h("div", { class: "bp-wrap" }, art, controls),
      h("span", {}, "Sydow, Schreyögg & Koch (2009), PDF pp. 13–16. SYNTHETIC: both lower panels are illustrative arithmetic on fixed inputs; the paper proposes these interventions but does not test them empirically."));

    const OPEN = "A locked corridor with a team inside, doing what worked. Path-dependent behavior excludes path-breaking behavior, and waiting for a shock is fatalistic.";
    art.setAttribute("aria-label", OPEN);
    const st = stepper(4, {
      el,
      describe: descriptions,
      onStep(i, _total, meta) {
        art.dataset.beat = String(i);
        const animate = !meta?.instant;
        if (i >= 3) { sub = 75; } else sub = 0;
        com = i >= 4 ? 4 : 0;
        const a = paintLearn(animate && i === 3), b = paintCoord(animate && i === 4);
        art.setAttribute("aria-label", i ? `${descriptions[i - 1]}${i >= 3 ? ` Now: ${i === 3 ? a : b}.` : ""}` : OPEN);
        subIn.disabled = i < 3; comIn.disabled = i < 4;
      },
    });

    return {
      el, group: "escape", stepNav: true,
      notes: "What: The paper's paradox and its answer: step outside, restore a superior choice, then match the intervention to the loop.\nWhy: Engineers default to mandates or waiting for a crisis; the paper says aim at the self-reinforcing mechanism instead.\nWhen: Walk the corridor beats quickly, then let the audience move the two sliders; stress the models are synthetic and untested.",
      ...st,
    };
  },
});
