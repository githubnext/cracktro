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
    .bp-art:not(:is([data-beat="4"], [data-beat="5"])) .bp-b4 { opacity: 0; visibility: hidden; transform: translateY(-12px); transition: opacity .4s, transform .4s, visibility 0s .4s; }
    .bp-art:is([data-beat="0"], [data-beat="1"], [data-beat="2"]) .bp-b3 .bp-draw { stroke-dashoffset: 1; }
    .bp-art:is([data-beat="4"], [data-beat="5"]) .bp-b1 { opacity: 0; }
    .bp-art:is([data-beat="4"], [data-beat="5"]) .bp-lnote { opacity: 0; }
    .bp-art .bp-lnote, .bp-art .bp-stall { transition: opacity .3s; }
    .bp-art:is(.bp-tipped, [data-beat="5"]) .bp-stall { opacity: 0; visibility: hidden; transition: none; }
    .bp-art .bp-plug { opacity: 0; transition: opacity .5s; }
    .bp-art:is([data-beat="0"], [data-beat="1"]) .bp-plug { opacity: 1; }
    .bp-art .bp-early, .bp-art .bp-gapnote { transition: opacity .3s; }
    .bp-art:is([data-beat="3"], [data-beat="4"], [data-beat="5"]) :is(.bp-early, .bp-gapnote) { opacity: 0; visibility: hidden; }
    .bp-art .bp-u .bp-hold { fill: var(--pd-path); transition: opacity .3s; }
    .bp-art .bp-u .bp-go { fill: var(--pd-blue); opacity: 0; transition: opacity .3s; }
    .bp-art .bp-u.on .bp-hold { opacity: 0; }
    .bp-art .bp-u.on .bp-go { opacity: 1; }
    .bp-art .bp-u.pilot :is(.bp-hold, .bp-go) { fill: var(--pd-ink); stroke: var(--pd-blue); stroke-width: 4px; }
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
    // The same 20 teams throughout. Teams 0–3 can volunteer as pilots and move unconditionally;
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
    // Pilot volunteers stand nearest the exit; team 3 (the 4th volunteer) waits just behind the stall line.
    const ORDER = [0, 1, 2, 4, 5, 6, 3, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
    const home = i => { const k = ORDER.indexOf(i); return { x: 1040 - Math.floor(k / 2) * 96, y: k % 2 ? 380 : 300 }; };
    const slot = k => ({ x: 1380 + (k % 7) * 42, y: 64 + Math.floor(k / 7) * 32 });
    const teams = TH.map((_, i) => {
      const p = home(i);
      return s("g", { class: "bp-u" },
        s("circle", { class: "bp-hold", cx: p.x, cy: p.y, r: 13, "data-cr-chart-mark": "" }),
        diamond(p.x, p.y, 14, { class: "bp-go", "data-cr-chart-mark": "" }));
    });
    const ghosts = TH.map((_, i) => { const p = home(i); return s("circle", { cx: p.x, cy: p.y, r: 13, fill: "none", stroke: "var(--pd-path)", "stroke-width": 2, "stroke-dasharray": "3 4", opacity: .5 }); });
    const stallX = 800;
    const r3 = s("tspan", {}, ""), r4 = s("tspan", {}, "");
    const readout = s("text", { x: X1, y: 478, class: "bp-mono", style: "font-size:25px;font-weight:800", "text-anchor": "end" }, r3, r4);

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
        ...ghosts,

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
          star(1360, 190, 18, { fill: "var(--pd-blue)" }),
          mono(1388, 198, "BETTER OPTION", 22, "bp-blue"),
          s("g", { class: "bp-gapnote" },
            mono(EX1 - 16, 190, "STARTS CLUMSY:", 20, "bp-coral", { "text-anchor": "end" }),
            mono(EX1 - 16, 218, "A LEARNING GAP", 20, "bp-coral", { "text-anchor": "end" }))),

        // Beat 3: lever one, a subsidy ramp over the learning gap.
        s("g", { class: "bp-beat bp-b3" },
          s("path", { d: `M${EX0 + 10} ${TOP}L${EX1} ${LEDGE}V${TOP}Z`, fill: url("hatch"), stroke: "none" }),
          s("path", { d: `M${EX0 + 10} ${TOP}L${EX1} ${LEDGE}`, pathLength: 1, class: "bp-draw", stroke: "var(--pd-blue)", "stroke-width": 7, "stroke-linecap": "round" }),
          mono(EX0 - 14, 208, "① LEARNING LOOP → SUBSIDY RAMP", 22, "bp-blue bp-lnote", { "text-anchor": "end", "font-weight": 750 }))),

      // Beats 4–5: lever two, visible pilots in the same corridor.
      s("g", { class: "bp-beat bp-b4" },
        mono(EX0 - 14, 208, "② COORDINATION LOOP → SHOW WHO MOVED", 22, "bp-amber", { "text-anchor": "end", "font-weight": 750 }),
        diamond(X0 + 12, 470, 13, { fill: "var(--pd-ink)", stroke: "var(--pd-blue)", "stroke-width": 4 }),
        mono(X0 + 34, 478, "= VISIBLE PILOT", 21, ""),
        s("g", { class: "bp-stall" },
          s("path", { d: `M${stallX} 236V444`, stroke: "var(--pd-lock)", "stroke-width": 3, "stroke-dasharray": "7 6" }),
          mono(752, 478, "↑ THE OTHER 14 EACH NEED 7 MOVERS", 21, "bp-coral", { "text-anchor": "middle", "font-weight": 750 })),
        readout),
      ...teams);

    let beat = 0, timers = [];
    const pilotsAt = b => b === 5 ? 4 : b === 4 ? 3 : 0;

    function paint(animate) {
      timers.forEach(clearTimeout); timers = [];
      const live = pilotsAt(beat);
      const seq = live ? arrivals(live) : [];
      const prior = live === 4 ? arrivals(3).length : 0;
      const stagger = animate && !window.CracktroDeck.reducedMotion();
      teams.forEach((g, i) => {
        const k = seq.indexOf(i);
        const fresh = stagger && k >= prior;
        const delay = fresh ? 300 + (k - prior) * 380 : 0;
        g.querySelectorAll("circle, path").forEach(n => { n.style.transitionDelay = fresh ? `${(delay + 1200) / 1000}s` : "0s"; });
        const from = home(i), to = k >= 0 ? slot(k) : from;
        const end = `translate(${to.x - from.x}px, ${to.y - from.y}px)`;
        const was = g.style.transform || "translate(0px, 0px)";
        g.getAnimations().forEach(x => x.cancel());
        g.style.transform = end;
        if (stagger && was !== end) {
          // Leave through the exit and up the ramp, never through a wall.
          const via = (x, y) => `translate(${x - from.x}px, ${y - from.y}px)`;
          const frames = k >= 0 && was === "translate(0px, 0px)"
            ? [{ transform: was }, { transform: via(EX0 + 10, 300), offset: .45 }, { transform: via(EX0 + 10, TOP - 8), offset: .55 }, { transform: via(EX1, LEDGE - 14), offset: .8 }, { transform: end }]
            : [{ transform: was }, { transform: end }];
          g.animate(frames, { duration: frames.length > 2 ? 1500 : 700, delay, easing: "ease-in-out", fill: "backwards" });
        }
        g.classList.toggle("on", k >= 0);
        g.classList.toggle("pilot", i < live);
      });
      const tipped = seq.length === 20;
      const done = () => {
        r3.textContent = live ? `3 pilots → stalls at ${arrivals(3).length}` : "";
        r3.setAttribute("class", "bp-coral");
        r4.textContent = tipped ? "  ·  4 pilots → all 20" : "";
        r4.setAttribute("class", "bp-blue");
        art.classList.toggle("bp-tipped", tipped);
      };
      if (stagger && seq.length > prior) {
        art.classList.remove("bp-tipped");
        r4.textContent = "";
        r3.textContent = live === 4 ? `3 pilots → stalls at ${arrivals(3).length}` : "";
        const tick = live === 4 ? r4 : r3;
        tick.setAttribute("class", "bp-muted");
        for (let n = prior; n < seq.length; n++) {
          timers.push(setTimeout(() => { tick.textContent = `${live === 4 ? "  ·  " : ""}moved: ${n + 1} of 20`; }, 300 + (n - prior) * 380 + 1500));
        }
        timers.push(setTimeout(done, 300 + (seq.length - 1 - prior) * 380 + 1700));
      } else done();
    }

    const descriptions = [
      "An observer steps outside the locked corridor: from doing to observing. Tools named by the paper: assumption surfacing, reframing for emotional attachment, and paradoxical intervention.",
      "The exit opens onto a better option, the minimum condition for path breaking: a real choice with at least one superior alternative. But it starts clumsy, a learning gap.",
      "Lever one, for a learning loop: a subsidy ramp bridges the learning gap. Proposed by the paper, not tested; synthetic illustration.",
      "Lever two, coordination loop, toy model: 3 of the 20 teams act as visible pilots and climb the ramp; 3 more follow one by one as enough others have moved, then it stalls at 6 of 20: each remaining team needs 7 movers or more.",
      "A fourth visible pilot makes 7 movers, so the next teams go, then the next, and all 20 stream up the ramp. Readout: 3 pilots → stalls at 6; 4 pilots → all 20. Synthetic thresholds.",
    ];
    const el = frame("Implications · breaking a path", "Aim at the loop: a ramp and one more pilot tip the stall",
      "Toy model of the paper’s untested proposal: subsidize learning, show who moved.",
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
      notes: "What: The paper's paradox and its answer: step outside, restore a superior choice, then aim each lever at its loop.\nWhy: Engineers default to mandates or waiting for a crisis; the paper proposes acting on the self-reinforcing mechanism instead.\nWhen: Move briskly through the corridor beats (observe, better option, subsidy ramp). Then let 3 pilots climb the ramp and pause on the stall at 6; add a 4th pilot and let the rest stream out. Stress: toy model, synthetic thresholds, proposed by the paper but untested.",
      ...st,
    };
  },
});
