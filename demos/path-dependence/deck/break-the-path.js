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
    .bp-art .bp-beat { --cr-tween: opacity .5s, transform .6s cubic-bezier(.2,.8,.25,1); }
    .bp-art .bp-draw { stroke-dasharray: 1; stroke-dashoffset: 0; --cr-tween: stroke-dashoffset 1s cubic-bezier(.3,.7,.2,1); }
    .bp-art[data-beat="0"] .bp-b1, .bp-art:is([data-beat="0"], [data-beat="1"]) .bp-b2,
    .bp-art:is([data-beat="0"], [data-beat="1"], [data-beat="2"]) .bp-b3,
    .bp-art:not(:is([data-beat="4"], [data-beat="5"], [data-beat="6"])) .bp-b4 { opacity: 0; visibility: hidden; transform: translateY(-12px); --cr-tween: opacity .4s, transform .4s, visibility 0s .4s; }
    .bp-art:is([data-beat="0"], [data-beat="1"], [data-beat="2"]) .bp-b3 .bp-draw { stroke-dashoffset: 1; }
    .bp-art:is([data-beat="4"], [data-beat="5"], [data-beat="6"]) .bp-b1,
    .bp-art:is([data-beat="4"], [data-beat="5"], [data-beat="6"]) .bp-b3 { opacity: 0; visibility: hidden; }
    .bp-art .bp-gapnote { --cr-tween: opacity .3s; }
    .bp-art:is([data-beat="3"], [data-beat="4"], [data-beat="5"], [data-beat="6"]) .bp-gapnote { opacity: 0; visibility: hidden; }
    .bp-art .bp-b4 { opacity: 0; visibility: hidden; --cr-tween: opacity .4s; }
    .bp-art:is([data-beat="4"], [data-beat="5"], [data-beat="6"]) .bp-b4 { opacity: 1; visibility: visible; }
    .bp-art .bp-closed-arc { --cr-tween: opacity .5s; }
    .bp-art:is([data-beat="5"], [data-beat="6"]) .bp-closed-arc { opacity: 0; }
    .bp-art .bp-open-route { stroke-dasharray: 1; stroke-dashoffset: 1; opacity: 0; --cr-tween: stroke-dashoffset 1.2s ease, opacity .2s; }
    .bp-art:is([data-beat="5"], [data-beat="6"]) .bp-open-route { stroke-dashoffset: 0; opacity: 1; }
    .bp-art .bp-u .bp-hold { fill: var(--pd-path); --cr-tween: opacity .3s; }
    .bp-art .bp-u .bp-go { fill: var(--pd-blue); opacity: 0; --cr-tween: opacity .3s; }
    .bp-art .bp-u.on .bp-hold { opacity: 0; }
    .bp-art .bp-u.on .bp-go { opacity: 1; }
    .bp-art .bp-u .bp-pilot-mark { fill: none; stroke: var(--pd-blue); stroke-width: 4px; opacity: 0; }
    .bp-art .bp-u.pilot .bp-pilot-mark { opacity: 1; }
    .cr-still .bp-art *, html.motion-off .bp-art * { --cr-tween: none !important; }
    @media (prefers-reduced-motion: reduce) { .bp-art * { --cr-tween: none !important; } }
  `,
  build({ preview, hbib, h, s, stepper, uid, url, frame }) {
    const t = (x, y, label, size, cls = "", extra = {}) => s("text", { x, y, class: cls, style: `font-size:${size}px`, ...extra }, label);
    const mono = (x, y, label, size, cls = "", extra = {}) => t(x, y, label, size, `bp-mono ${cls}`, extra);
    const star = (cx, cy, r, attrs) => s("path", {
      d: Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r;
        return `${i ? "L" : "M"}${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`;
      }).join("") + "Z", ...attrs,
    });
    const diamond = (x, y, r, attrs = {}) => s("path", { d: `M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`, ...attrs });

    // Coordination loop: deterministic threshold cascade over a fixed list (synthetic).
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
    const home = i => {
      const angle = -.15 + i * Math.PI * 2 / TH.length;
      return { x: 430 + 150 * Math.cos(angle), y: 320 + 130 * Math.sin(angle) };
    };
    const slot = k => ({ x: 1035 + (k % 5) * 74, y: 270 + Math.floor(k / 5) * 40 });
    const teams = TH.map((_, i) => {
      const p = home(i);
      return s("g", { class: "bp-u" },
        s("circle", { class: "bp-hold", cx: p.x, cy: p.y, r: 13, "data-cr-chart-mark": "" }),
        s("circle", { class: "bp-go", cx: p.x, cy: p.y, r: 13, "data-cr-chart-mark": "" }),
        diamond(p.x, p.y, 19, { class: "bp-pilot-mark", "data-cr-chart-mark": "" }));
    });
    const readout = mono(1230, 226, "", 20, "bp-blue", { "text-anchor": "middle" });

    const art = s("svg", { class: "bp-art", viewBox: "0 0 1680 585", role: "img", "data-cr-chart": "" },
      s("defs", {},
        s("pattern", { id: uid("hatch"), width: 12, height: 12, patternUnits: "userSpaceOnUse" },
          s("path", { d: "M-3 3L3 -3M0 12L12 0M9 15L15 9", stroke: "var(--pd-blue)", "stroke-width": 2.5, opacity: .8 })),
        s("marker", { id: uid("feedback-arrow"), viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 16, markerHeight: 16, markerUnits: "userSpaceOnUse", orient: "auto-start-reverse" },
          s("path", { d: "M0 0L10 5L0 10Z", fill: "var(--pd-path)" })),
        s("marker", { id: uid("escape-arrow"), viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 16, markerHeight: 16, markerUnits: "userSpaceOnUse", orient: "auto" },
          s("path", { d: "M0 0L10 5L0 10Z", fill: "var(--pd-blue)" }))),

      s("path", { d: "M250 320C250 220 330 170 430 170C530 170 610 220 610 300", fill: "none", stroke: "var(--pd-path)", "stroke-width": 12, "stroke-linecap": "round", "marker-end": url("feedback-arrow") }),
      s("path", { d: "M610 350C590 430 530 470 430 470C330 470 250 420 250 340", fill: "none", stroke: "var(--pd-path)", "stroke-width": 12, "stroke-linecap": "round", "marker-end": url("feedback-arrow") }),
      mono(430, 298, "OLD PRACTICE", 22, "bp-coral", { "text-anchor": "middle" }),
      mono(430, 334, "USE → PAYOFF → MORE USE", 19, "bp-amber", { "text-anchor": "middle" }),
      s("path", { d: "M250 320C230 326 230 334 250 340", fill: "none", stroke: "var(--pd-path)", "stroke-width": 12, "stroke-linecap": "round" }),
      s("path", { class: "bp-closed-arc", d: "M610 300C630 315 630 335 610 350", fill: "none", stroke: "var(--pd-path)", "stroke-width": 12, "stroke-linecap": "round" }),

      s("g", { class: "bp-beat bp-b1" },
        s("path", { d: "M160 272L240 292M160 328L240 348", stroke: "var(--pd-ink)", "stroke-width": 2.5, "stroke-dasharray": "6 8", fill: "none" }),
        s("path", { d: "M108 248Q150 215 192 248Q150 281 108 248Z", fill: "none", stroke: "var(--pd-ink)", "stroke-width": 4 }),
        s("circle", { cx: 150, cy: 248, r: 10, fill: "var(--pd-ink)" }),
        mono(150, 210, "STEP OUTSIDE", 20, "", { "text-anchor": "middle" }),
        t(150, 382, "observe the loop", 20, "bp-muted", { "text-anchor": "middle" })),

      s("g", { class: "bp-beat bp-b2" },
        s("path", { d: "M610 320C735 320 790 260 930 260H960", fill: "none", stroke: "var(--pd-blue)", "stroke-width": 6, "stroke-dasharray": "10 9", "marker-end": url("escape-arrow") }),
        s("path", { class: "bp-open-route", d: "M610 320C735 320 790 260 930 260H960", pathLength: 1, fill: "none", stroke: "var(--pd-blue)", "stroke-width": 7, "marker-end": url("escape-arrow") }),
        s("rect", { x: 960, y: 150, width: 540, height: 320, rx: 22, fill: "var(--pd-panel)", stroke: "var(--pd-blue)", "stroke-width": 4 }),
        star(1000, 190, 15, { fill: "var(--pd-blue)" }),
        mono(1255, 198, "SUPERIOR ALTERNATIVE", 21, "bp-blue", { "text-anchor": "middle" }),
        s("g", { class: "bp-gapnote" },
          mono(1255, 244, "STARTS CLUMSY: LEARNING GAP", 18, "bp-coral", { "text-anchor": "middle" }))),

      s("g", { class: "bp-beat bp-b3" },
        s("path", { d: "M650 365L930 292L940 322L660 395Z", fill: url("hatch"), stroke: "none" }),
        s("path", { d: "M655 378L935 307", pathLength: 1, class: "bp-draw", stroke: "var(--pd-blue)", "stroke-width": 7, "stroke-linecap": "round" }),
        mono(790, 420, "LEARNING EFFECT → SUBSIDY RAMP", 19, "bp-blue", { "text-anchor": "middle", "font-weight": 750 })),

      s("g", { class: "bp-beat bp-b4" },
        readout,
        mono(1230, 448, "SYNTHETIC · PAPER PROPOSAL UNTESTED", 17, "bp-amber", { "text-anchor": "middle" }),
        s("g", { class: "bp-legend" },
          s("circle", { cx: 330, cy: 530, r: 11, fill: "var(--pd-path)" }),
          mono(352, 537, "= STILL IN OLD LOOP", 18, ""),
          s("circle", { cx: 700, cy: 530, r: 11, fill: "var(--pd-blue)" }),
          mono(722, 537, "= FOLLOWER MOVED", 18, ""),
          diamond(1030, 530, 15, { fill: "none", stroke: "var(--pd-blue)", "stroke-width": 4 }),
          mono(1054, 537, "= VISIBLE PILOT", 18, ""))),
      ...teams);

    let beat = 0, elapsed = 0, cascade;
    const pilotsAt = b => b === 4 ? 3 : b >= 5 ? 4 : 0;

    function paint(animate) {
      cascade = null;
      const live = pilotsAt(beat);
      const seq = beat === 5 ? arrivals(4).slice(0, 7) : live ? arrivals(live) : [];
      const prior = beat === 4 ? 0 : beat === 5 ? arrivals(3).length : beat === 6 ? 7 : 0;
      const stagger = animate && !window.CracktroDeck.reducedMotion();
      teams.forEach((g, i) => {
        const k = seq.indexOf(i);
        const fresh = stagger && k >= prior;
        const delay = fresh ? 300 + (k - prior) * 380 : 0;
        g.querySelectorAll("circle, path").forEach(n => { n.style.transitionDelay = fresh ? `${delay + 1200}ms` : "0s"; });
        const from = home(i), trigger = beat === 5 && i === 3 && k >= 0;
        const to = k >= 0 ? trigger ? { x: 790, y: 280 } : slot(k) : from;
        const end = `translate(${to.x - from.x}px, ${to.y - from.y}px)`;
        const was = g.style.transform || "translate(0px, 0px)";
        g.getAnimations().forEach(x => x.cancel());
        g.style.transform = end;
        if (stagger && was !== end) {
          // Draw the exit route so the loop break and cascade are visible between frames.
          const via = (x, y) => `translate(${x - from.x}px, ${y - from.y}px)`;
          const frames = k >= 0 && was === "translate(0px, 0px)"
            ? trigger
              ? [{ transform: was }, { transform: via(610, 320), offset: .4 }, { transform: end }]
              : [{ transform: was }, { transform: via(610, 320), offset: .35 }, { transform: via(760, 300), offset: .55 }, { transform: via(930, 260), offset: .75 }, { transform: end }]
            : [{ transform: was }, { transform: end }];
          const motion = new Animation(new KeyframeEffect(g, frames, {
            duration: frames.length > 2 ? 1500 : 1100, delay, easing: "ease-in-out", fill: "backwards",
          }));
          motion.pause();
        }
        g.classList.toggle("on", k >= 0);
        g.classList.toggle("pilot", i < live);
      });
      const tipped = seq.length === 20;
      const done = () => {
        readout.textContent = live === 3
          ? `3 pilots → 6 of 20 move; 14 wait`
          : beat === 5 ? "4th pilot → 7 of 20; cascade begins"
            : tipped ? "Cascade completes → all 20 move" : "";
        readout.setAttribute("class", `bp-mono ${live === 3 ? "bp-coral" : "bp-blue"}`);
      };
      if (stagger && seq.length > prior) {
        readout.textContent = beat === 5 ? "4th pilot starts the cascade" : "Cascade continues";
        readout.setAttribute("class", "bp-mono bp-muted");
        const start = elapsed;
        let shown = prior;
        cascade = () => {
          const age = elapsed - start;
          if (window.CracktroDeck.reducedMotion() || age >= 2000 + (seq.length - 1 - prior) * 380) {
            cascade = null;
            return done();
          }
          const arrived = prior + 1 + Math.floor((age - 1800) / 380);
          if (arrived <= shown) return;
          shown = arrived;
          readout.textContent = `${beat === 5 ? "4th pilot → " : ""}${arrived} of 20 moved`;
        };
      } else done();
    }

    const descriptions = [
      "An observer steps outside the self-reinforcing loop: from doing to observing. Tools named by the paper include assumption surfacing, reframing for emotional attachment, and paradoxical intervention.",
      "A branch opens onto a superior alternative, the minimum condition for path breaking. It starts clumsy, with a learning gap.",
      "For a learning effect, a subsidy ramp can help the alternative catch up. The paper proposes this lever; it does not test it.",
      "Lever two, coordination loop: teams use a practice, gain a coordination payoff, and repeat it. In this synthetic threshold cascade, 3 pilots move and 3 follow, then 14 remain in the loop.",
      "A fourth visible pilot breaks the loop and raises the synthetic cascade to 7 of 20; the remaining teams are still on the old path.",
      "The other 13 teams now follow the visible movers to the superior alternative. All 20 exit in the toy model; these invented thresholds are not evidence of real-world effectiveness.",
    ];
    preview(art, "visual", undefined, [.05, .1, .5, .8]);
    const el = frame("Implications · breaking a path", "Break the loop by making the first movers visible",
      "The paper proposes matching each lever to a loop; this synthetic cascade illustrates the coordination case.",
      art,
      h("span", {}, [hbib("sydow-2009", "Sydow et al. (2009)"), ", pp. 13–16 · numbers synthetic"]));

    const OPEN = "Twenty teams circle the old practice: use brings a coordination payoff, so they use it again. The loop can be observed and eventually exited.";
    art.setAttribute("aria-label", OPEN);
    const st = stepper(6, {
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
      tick(_, frame) {
        elapsed = frame.values["--cascade"];
        cascade?.();
      },
      graph: {
        signals: { cascade: "t * 1000" },
        soundtrack: {
          opening: { instrument: "glass", notes: [50, 57, 60, 65], gain: .032, cutoff: 920, cue: { step: 5 } },
        },
      },
      notes: "What: The paper's paradox and its answer: step outside, restore a superior choice, then aim each lever at its loop.\nWhy: Engineers default to mandates or waiting for a crisis; the paper proposes acting on the self-reinforcing mechanism instead.\nWhen: The old-practice loop stays visible throughout. Reveal observation, a superior alternative and the learning subsidy, then run the synthetic coordination cascade: 3 pilots plus 3 followers stall at 6; the fourth pilot breaks the loop and leaves 7 of 20 on the route; step again to show the other 13 follow. These thresholds are illustrative, not empirical evidence, and the paper's proposals are untested.",
      ...st,
    };
  },
});
