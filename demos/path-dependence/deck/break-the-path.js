window.CracktroDeck.slide({
  id: "break-the-path",
  scope: true,
  css: `
    .bp-art { width: 100%; height: 100%; display: block; }
    .bp-art text { fill: var(--pd-ink); }
    .bp-art .bp-mono { font-family: var(--mono); font-weight: 650; letter-spacing: .03em; }
    .bp-art .bp-muted { fill: var(--pd-muted); }
    .bp-art .bp-amber { fill: var(--pd-path); }
    .bp-art .bp-blue { fill: var(--pd-blue); }
    .bp-art .bp-coral { fill: var(--pd-lock); }
    .bp-art .bp-beat { transition: opacity .5s, transform .6s cubic-bezier(.2,.8,.25,1); }
    .bp-art .bp-draw { stroke-dasharray: 1; stroke-dashoffset: 0; transition: stroke-dashoffset 1s cubic-bezier(.3,.7,.2,1); }
    .bp-art[data-beat="0"] .bp-b1, .bp-art:is([data-beat="0"], [data-beat="1"]) .bp-b2,
    .bp-art:is([data-beat="0"], [data-beat="1"], [data-beat="2"]) .bp-b3,
    .bp-art:not(:is([data-beat="4"], [data-beat="5"])) .bp-b4,
    .bp-art:not([data-beat="5"]) .bp-b5 { opacity: 0; visibility: hidden; transform: translateY(-12px); transition: opacity .4s, transform .4s, visibility 0s .4s; }
    .bp-art:is([data-beat="0"], [data-beat="1"], [data-beat="2"]) .bp-b3 .bp-draw { stroke-dashoffset: 1; }
    .bp-art .bp-corr { transition: opacity .5s, visibility 0s; }
    .bp-art:is([data-beat="4"], [data-beat="5"]) .bp-corr { opacity: 0; visibility: hidden; transition: opacity .4s, visibility 0s .4s; }
    .bp-art .bp-plug { opacity: 0; transition: opacity .5s; }
    .bp-art:is([data-beat="0"], [data-beat="1"]) .bp-plug { opacity: 1; }
    .bp-art .bp-early, .bp-art .bp-gapnote { transition: opacity .3s; }
    .bp-art[data-beat="3"] :is(.bp-early, .bp-gapnote) { opacity: 0; }
    .bp-art .bp-u .bp-hold { fill: var(--pd-path); transition: opacity .3s; }
    .bp-art .bp-u .bp-go { fill: var(--pd-blue); opacity: 0; transition: opacity .3s; }
    .bp-art .bp-u.on .bp-hold { opacity: 0; }
    .bp-art .bp-u.on .bp-go { opacity: 1; }
    .bp-art .bp-u.pilot :is(.bp-hold, .bp-go) { fill: var(--pd-ink); stroke: var(--pd-blue); stroke-width: 4px; }
    .bp-art .bp-th { font-weight: 800; }
    .cr-still .bp-art *, html.motion-off .bp-art * { transition: none !important; }
    @media (prefers-reduced-motion: reduce) { .bp-art * { transition: none !important; } }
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
    const diamond = (x, y, r, attrs = {}) => s("path", { d: `M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`, ...attrs });

    // Beats 0–3: one corridor (observe, a better option, a subsidy ramp). Geometry in the 1680×585 viewBox.
    const TOP = 250, BOT = 430, X0 = 40, X1 = 1400, EX0 = 1180, EX1 = 1320, LEDGE = 150;
    const pathD = "M40 340 C120 326 180 356 260 340 S400 326 480 340 S620 354 700 340 S840 326 920 340 S1060 352 1140 340 S1300 330 1380 340";

    // Beats 4–5, coordination loop: deterministic threshold cascade over a fixed list (synthetic).
    // The same 20 teams in both rows. Teams 0–3 can volunteer as pilots and move unconditionally;
    // every other team moves once TH[i] others have moved.
    const TH = [1, 1, 1, 7, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
    const climb = (seq, moved) => {
      for (;;) {
        const i = TH.findIndex((th, j) => !moved.has(j) && j >= 4 && th <= moved.size);
        if (i < 0) return seq;
        moved.add(i); seq.push(i);
      }
    };
    // The 4-pilot run replays the 3-pilot stall, then the 4th pilot steps up and the rest follow.
    const arrivals = c => {
      const seq = climb([0, 1, 2], new Set([0, 1, 2]));
      if (c < 4) return seq;
      seq.push(3);
      return climb(seq, new Set(seq));
    };
    const ORDER = [0, 1, 2, 4, 5, 6, 3, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
    const GX = 420, GAP = 62, ROWS = [{ y: 250, n: 3 }, { y: 420, n: 4 }];

    const rows = ROWS.map(({ y, n }) => {
      const units = ORDER.map((team, k) => {
        const x = GX + k * GAP;
        const g = s("g", { class: `bp-u${team < n ? " pilot" : ""}` },
          s("circle", { class: "bp-hold", cx: x, cy: y, r: 15, "data-cr-chart-mark": "" }),
          diamond(x, y, 17, { class: "bp-go", "data-cr-chart-mark": "" }));
        return { team, g, label: mono(x, y + 46, team < n ? "P" : String(TH[team]), 22, team < n ? "bp-th bp-blue" : "bp-th", { "text-anchor": "middle" }) };
      });
      const out = mono(X0, y + 34, "", 26, "", { "font-weight": 800 });
      return { y, n, units, out };
    });
    const stallX = GX + 5.5 * GAP;

    const art = s("svg", { class: "bp-art", viewBox: "0 0 1680 585", role: "img", "data-cr-chart": "" },
      s("defs", {},
        s("pattern", { id: uid("hatch"), width: 12, height: 12, patternUnits: "userSpaceOnUse" },
          s("path", { d: "M-3 3L3 -3M0 12L12 0M9 15L15 9", stroke: "var(--pd-blue)", "stroke-width": 2.5, opacity: .8 }))),

      // Compact caveats, top-left, clear of the caption band.
      mono(X0, 26, "✗ WAIT FOR A SHOCK: “FATALISTIC”   ✗ ORDER IT: “CLEARLY LIMITED”", 19, "bp-coral"),
      s("g", { class: "bp-beat bp-b3" },
        s("rect", { x: 820, y: 5, width: 400, height: 30, rx: 5, fill: "none", stroke: "var(--pd-path)", "stroke-width": 2 }),
        mono(1020, 26, "SYNTHETIC · PROPOSED, NOT TESTED", 17, "bp-amber", { "text-anchor": "middle" })),

      s("g", { class: "bp-corr" },
        s("path", { d: `M${X0} ${TOP}H${EX0} M${EX1} ${TOP}H${X1}V${BOT}H${X0}`, fill: "none", stroke: "var(--pd-lock)", "stroke-width": 9, "stroke-linecap": "round", "stroke-linejoin": "round" }),
        s("path", { class: "bp-plug", d: `M${EX0} ${TOP}H${EX1}`, stroke: "var(--pd-lock)", "stroke-width": 9 }),
        s("path", { d: pathD, fill: "none", stroke: "var(--pd-path)", "stroke-width": 5, "stroke-linecap": "round", opacity: .45 }),
        ...ORDER.map((_, k) => s("circle", { cx: 1040 - Math.floor(k / 2) * 96, cy: k % 2 ? 380 : 300, r: 13, fill: "var(--pd-path)", "data-cr-chart-mark": "" })),

        // Beat 0: inside the loop.
        s("g", { class: "bp-early" },
          mono(X0, 476, "INSIDE THE LOOP: DOING", 21, "bp-coral"),
          t(372, 476, "“Path-dependent behavior … excludes path-breaking behavior.”", 23, "bp-muted", { "font-style": "italic" })),

        // Beat 1: step outside and observe.
        s("g", { class: "bp-beat bp-b1" },
          s("path", { d: "M240 140 L150 240 M240 140 L330 240", stroke: "var(--pd-ink)", "stroke-width": 2.5, "stroke-dasharray": "6 8", fill: "none" }),
          s("path", { d: "M200 128 Q240 100 280 128 Q240 156 200 128Z", fill: "none", stroke: "var(--pd-ink)", "stroke-width": 4 }),
          s("circle", { cx: 240, cy: 128, r: 10, fill: "var(--pd-ink)" }),
          mono(310, 110, "STEP OUTSIDE: OBSERVE THE LOOP", 22, ""),
          t(310, 146, "surface assumptions · reframe · prescribe more of the habit", 22, "bp-muted")),

        // Beat 2: a real, superior choice opens, but it starts clumsy.
        s("g", { class: "bp-beat bp-b2" },
          s("path", { d: `M${EX1} ${LEDGE}H1660`, stroke: "var(--pd-blue)", "stroke-width": 7, "stroke-linecap": "round" }),
          s("path", { d: `M${EX1} ${LEDGE}V${TOP}`, stroke: "var(--pd-lock)", "stroke-width": 4, "stroke-dasharray": "8 8" }),
          star(1360, 98, 20, { fill: "var(--pd-blue)" }),
          mono(1392, 106, "BETTER OPTION", 22, "bp-blue"),
          s("g", { class: "bp-gapnote" },
            mono(EX1 - 16, 190, "STARTS CLUMSY:", 20, "bp-coral", { "text-anchor": "end" }),
            mono(EX1 - 16, 218, "A LEARNING GAP", 20, "bp-coral", { "text-anchor": "end" }))),

        // Beat 3: lever one, a subsidy ramp over the learning gap.
        s("g", { class: "bp-beat bp-b3" },
          s("path", { d: `M${EX0 + 10} ${TOP}L${EX1} ${LEDGE}V${TOP}Z`, fill: url("hatch"), stroke: "none" }),
          s("path", { d: `M${EX0 + 10} ${TOP}L${EX1} ${LEDGE}`, pathLength: 1, class: "bp-draw", stroke: "var(--pd-blue)", "stroke-width": 7, "stroke-linecap": "round" }),
          mono(EX0 - 14, 208, "① LEARNING LOOP → SUBSIDY RAMP", 22, "bp-blue", { "text-anchor": "end", "font-weight": 750 }))),

      // Beats 4–5: lever two, the same 20 teams in two runs, held together.
      s("g", { class: "bp-beat bp-b4" },
        mono(X0, 120, "② COORDINATION LOOP → SHOW WHO MOVED", 24, "bp-amber", { "font-weight": 750 }),
        s("circle", { cx: 1000, cy: 112, r: 11, fill: "var(--pd-ink)", stroke: "var(--pd-blue)", "stroke-width": 4 }),
        mono(1020, 120, "P = PILOT", 20, ""),
        mono(1180, 120, "7 = MOVERS NEEDED FIRST", 20, ""),
        mono(X0, rows[0].y + 2, "3 PILOTS", 26, "", { "font-weight": 800 }),
        rows[0].out,
        s("path", { d: `M${stallX} ${rows[0].y - 40}V${rows[0].y + 60}`, stroke: "var(--pd-lock)", "stroke-width": 3, "stroke-dasharray": "7 6" }),
        ...rows[0].units.flatMap(u => [u.g, u.label])),
      s("g", { class: "bp-beat bp-b5" },
        mono(X0, rows[1].y + 2, "4 PILOTS", 26, "", { "font-weight": 800 }),
        rows[1].out,
        mono(GX + 6 * GAP, rows[1].y - 34, "+1 PILOT", 20, "bp-blue", { "text-anchor": "middle", "font-weight": 800 }),
        ...rows[1].units.flatMap(u => [u.g, u.label])));

    let beat = 0, timers = [];
    const outcome = n => n === 4 ? "→ all 20 move" : `→ stalls at ${arrivals(3).length} of 20`;
    const setOut = (row, done) => {
      row.out.textContent = done ? outcome(row.n) : "";
      row.out.setAttribute("class", `bp-mono ${row.n === 4 ? "bp-blue" : "bp-coral"}`);
    };

    function play(row, live, animate) {
      const seq = live ? arrivals(row.n) : [];
      const prior = row.n === 4 ? arrivals(3).length : 0;
      row.units.forEach(({ team, g }) => {
        const k = seq.indexOf(team);
        const d = animate && k >= prior ? `${(250 + (k - prior) * 380) / 1000}s` : "0s";
        g.querySelectorAll("circle, path").forEach(n => { n.style.transitionDelay = d; });
        g.classList.toggle("on", k >= 0);
      });
      if (!live) return setOut(row, false);
      if (!animate) return setOut(row, true);
      setOut(row, false);
      timers.push(setTimeout(() => setOut(row, true), 250 + (seq.length - prior) * 380 + 300));
    }

    function paint(animate) {
      timers.forEach(clearTimeout); timers = [];
      const motion = animate && !window.CracktroDeck.reducedMotion();
      play(rows[0], beat >= 4, motion && beat === 4);
      play(rows[1], beat === 5, motion);
    }

    const descriptions = [
      "An observer steps outside the locked corridor: from doing to observing. Tools named by the paper: assumption surfacing, reframing for emotional attachment, and paradoxical intervention.",
      "The exit opens onto a better option, the minimum condition for path breaking: a real choice with at least one superior alternative. But it starts clumsy, a learning gap.",
      "Lever one, for a learning loop: a subsidy ramp bridges the learning gap. Proposed by the paper, not tested; synthetic illustration.",
      "Lever two, coordination loop, toy model: 3 of 20 teams act as visible pilots; the teams needing 3, 4 and 5 movers follow one by one, then it stalls at 6 of 20 because every other team needs 7 or more.",
      "Second row, same 20 teams: a fourth visible pilot makes 7 movers, so the teams needing 7, 8, 9 and on follow and all 20 move. Both rows stay visible: 3 pilots stall at 6 of 20; 4 pilots move all 20. Synthetic thresholds.",
    ];
    const el = frame("Implications · breaking a path", "Toy model: one more pilot tips a stall into a stampede",
      "The paper proposes, untested: subsidize learning, and cut doubt about who else moves.",
      art,
      h("span", {}, "Sydow et al. (2009), pp. 13–16 · numbers synthetic"));

    const OPEN = "A locked corridor with 20 teams inside, doing what worked. Path-dependent behavior excludes path-breaking behavior; waiting for a shock is fatalistic and ordering it is clearly limited.";
    art.setAttribute("aria-label", OPEN);
    const st = stepper(5, {
      el,
      describe: descriptions,
      onStep(i, _total, meta) {
        const prev = beat;
        beat = i;
        art.dataset.beat = String(i);
        paint(!meta?.instant && i !== prev);
        art.setAttribute("aria-label", i ? descriptions[i - 1] : OPEN);
      },
    });

    return {
      el, group: "escape", stepNav: true,
      notes: "What: The paper's paradox and its answer: step outside, restore a superior choice, then aim each lever at its loop.\nWhy: Engineers default to mandates or waiting for a crisis; the paper proposes acting on the self-reinforcing mechanism instead.\nWhen: Move briskly through the corridor beats (observe, better option, subsidy ramp). Then let 3 pilots run and pause on the stall at 6; add the second row with a 4th pilot and let the stampede run. Both rows stay up. Stress: toy model, synthetic thresholds, proposed by the paper but untested.",
      ...st,
    };
  },
});
