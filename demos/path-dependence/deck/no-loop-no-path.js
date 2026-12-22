window.CracktroDeck.slide({
  id: "no-loop-no-path",
  scope: true,
  css: `
    .pd-nl .nl-stage { display: grid; grid-template-rows: minmax(0, 1fr) auto; gap: 16px; height: 100%; }
    .pd-nl .nl-art { display: block; width: 100%; height: 100%; min-height: 0; overflow: visible; }
    .pd-nl .nl-art text { fill: var(--pd-ink); }
    .pd-nl .nl-art .nl-m { font-family: var(--mono); font-weight: 650; letter-spacing: .03em; }
    .pd-nl .nl-art .mut { fill: var(--pd-muted); }
    .pd-nl .nl-art .opt { fill: var(--pd-option); }
    .pd-nl .nl-art .amb { fill: var(--pd-path); }
    .pd-nl .nl-art .lck { fill: var(--pd-lock); }
    .pd-nl .nl-art .blu { fill: var(--pd-blue); }
    .pd-nl .nl-region { transition: opacity .7s ease; }
    .pd-nl .nl-card { transition: opacity .6s ease, transform .8s cubic-bezier(.2,.8,.25,1); }
    .pd-nl .nl-head { transition: transform 1.1s cubic-bezier(.65,0,.25,1); transform: translateX(1370px); }
    .pd-nl .pd-lead { max-width: none; }
    .pd-nl[data-beat="1"] .nl-head, .pd-nl[data-beat="3"] .nl-head { transform: translateX(800px); }
    .pd-nl[data-beat="2"] .nl-head { transform: translateX(480px); }
    .pd-nl .nl-p1, .pd-nl .nl-p2 { opacity: .28; }
    .pd-nl[data-beat="1"] .nl-p2, .pd-nl[data-beat="2"] .nl-p2, .pd-nl[data-beat="2"] .nl-p1 { opacity: 1; }
    .pd-nl[data-beat="3"] .nl-p2 { opacity: .5; }
    .pd-nl .nl-c2, .pd-nl .nl-c3, .pd-nl .nl-loop, .pd-nl .nl-pulse, .pd-nl .nl-reject { opacity: 0; }
    .pd-nl .nl-c2, .pd-nl .nl-c3 { transform: translateY(40px); }
    .pd-nl[data-beat="1"] :is(.nl-c2, .nl-loop), .pd-nl[data-beat="2"] :is(.nl-c2, .nl-c3, .nl-loop, .nl-pulse),
    .pd-nl[data-beat="3"] :is(.nl-c2, .nl-c3) { opacity: 0; transform: translateY(40px); }
    .pd-nl .nl-spin { transform-box: view-box; transform-origin: 800px 320px; }
    .pd-nl.active[data-beat="1"] .nl-spin, .pd-nl.active[data-beat="2"] .nl-spin { animation: nl-spin 6s linear infinite; }
    @keyframes nl-spin { to { transform: rotate(360deg); } }
    .pd-nl .nl-half { transition: transform 1s cubic-bezier(.2,.8,.25,1), opacity .8s ease; }
    .pd-nl[data-beat="3"] .nl-loop { opacity: 1; }
    .pd-nl[data-beat="3"] .nl-half-a { transform: translate(260px, -150px) rotate(50deg); opacity: 0; }
    .pd-nl[data-beat="3"] .nl-half-b { transform: translate(-260px, 150px) rotate(50deg); opacity: 0; }
    .pd-nl .nl-empty { opacity: 0; transition: opacity .6s ease .7s; }
    .pd-nl[data-beat="3"] .nl-empty { opacity: 1; }
    .pd-nl .nl-stuck { opacity: 0; transition: opacity .6s ease 1s; }
    .pd-nl[data-beat="3"] .nl-stuck { opacity: 1; }
    .pd-nl[data-beat="3"] .nl-c1 .nl-c1-body { opacity: 0; }
    .pd-nl .nl-c1-body { transition: opacity .5s ease; }
    .pd-nl .nl-half { transform-box: view-box; transform-origin: 800px 320px; }
    .pd-nl[data-beat="3"] .nl-found { opacity: 0; }
    .pd-nl .nl-trail { stroke-dasharray: 1; stroke-dashoffset: 0; transition: stroke-dashoffset 1.3s ease, opacity .6s ease; }
    .pd-nl[data-beat="0"] .nl-trail, .pd-nl[data-beat="1"] .nl-trail { stroke-dashoffset: 1; }
    .pd-nl[data-beat="3"] .nl-trail { opacity: 0; }
    .pd-nl[data-beat="3"] .nl-emerge { opacity: .25; }
    .pd-nl .nl-emerge { transition: opacity .8s ease; }
    .pd-nl .nl-pulse circle { transform-box: fill-box; transform-origin: center; }
    .pd-nl.active[data-beat="2"] .nl-pulse .ring { animation: nl-pulse 1.8s ease-out infinite; }
    @keyframes nl-pulse { from { transform: scale(.4); opacity: 1; } to { transform: scale(2.4); opacity: 0; } }
    .pd-nl .nl-reject { transform-box: fill-box; transform-origin: center; transform: scale(1.5);
      transition: opacity .35s ease 1.1s, transform .5s cubic-bezier(.3,1.5,.5,1) 1.1s; }
    .pd-nl[data-beat="3"] .nl-reject { opacity: 1; transform: scale(1); }
    .pd-nl .nl-verdict { position: relative; min-height: 104px; border-left: 8px solid var(--pd-path);
      background: var(--pd-panel); border-radius: 0 14px 14px 0; padding: 16px 28px; box-sizing: border-box; overflow: hidden; }
    .pd-nl .nl-verdict > p { display: none; font: 500 31px/1.3 var(--sans); max-width: none; }
    .pd-nl .nl-verdict b { color: var(--pd-path); font: 750 24px/1 var(--mono); letter-spacing: .05em; margin-right: 14px; }
    .pd-nl[data-beat="3"] .nl-verdict { border-left-color: var(--pd-lock); }
    .pd-nl[data-beat="3"] .nl-verdict b { color: var(--pd-lock); }
    .pd-nl[data-beat="0"] .nl-v0, .pd-nl[data-beat="1"] .nl-v1, .pd-nl[data-beat="2"] .nl-v2, .pd-nl[data-beat="3"] .nl-v3 {
      display: block; animation: nl-in .6s cubic-bezier(.2,.8,.25,1) both; }
    @keyframes nl-in { from { transform: translateY(46px); opacity: 0; } to { transform: none; opacity: 1; } }
    .pd-nl.cr-still *, html.motion-off .pd-nl * { animation: none !important; transition: none !important; }
    @media (prefers-reduced-motion: reduce) { .pd-nl * { animation: none !important; transition: none !important; } }
  `,
  build({ h, s, stepper, uid, url, frame }) {
    let seed = 20090401;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const smooth = (pts) => {
      let d = `M${pts[0][0]} ${pts[0][1]}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
        const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
      }
      return d;
    };
    const star = (x, y, r, color, w = 3, extra = {}) => s("path", {
      d: [0, 60, 120].map(a => {
        const dx = r * Math.cos(a * Math.PI / 180), dy = r * Math.sin(a * Math.PI / 180);
        return `M${(x - dx).toFixed(1)} ${(y - dy).toFixed(1)} L${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`;
      }).join(" "),
      stroke: color, "stroke-width": w, "stroke-linecap": "round", fill: "none", ...extra,
    });
    const t = (x, y, str, size, cls = "", extra = {}) => s("text", { x, y, class: cls, "font-size": size, ...extra }, str);
    const m = (x, y, str, size = 21, cls = "", extra = {}) => t(x, y, str, size, `nl-m ${cls}`, extra);

    const top = [[40, 64], [480, 108], [560, 190], [640, 118], [720, 236], [800, 168], [880, 262], [960, 236], [1040, 286], [1100, 296], [1640, 296]];
    const bot = [[1640, 356], [1100, 356], [1040, 376], [960, 414], [880, 382], [800, 470], [720, 404], [640, 522], [560, 452], [480, 530], [40, 546]];
    const bandD = smooth(top) + " L" + smooth(bot).slice(1) + " Z";
    const pathPts = [[480, 320], [560, 410], [640, 238], [720, 360], [800, 250], [880, 342], [960, 292], [1040, 336], [1100, 326]];
    const pathD = smooth(pathPts);
    const trailD = smooth(pathPts.slice().reverse());

    const p1Stars = [], p2Stars = [];
    for (let i = 0; i < 48; i++) p1Stars.push(star(70 + rnd() * 390, 90 + rnd() * 440, 10, "var(--pd-option)", 3));
    for (let i = 0; i < 30; i++) {
      const x = 500 + rnd() * 580, y = 70 + rnd() * 470;
      p2Stars.push(star(x, y, 9, "var(--pd-option)", 3, { opacity: (x > 900 ? .45 : .8).toString() }));
    }
    const lockStars = [];
    for (let x = 1130; x <= 1620; x += 54) lockStars.push(star(x, 326, 10, "var(--pd-path)", 3));

    const loopArc = (a0, a1, cls) => {
      const r = 150, cx = 800, cy = 320, rad = a => a * Math.PI / 180;
      const x0 = cx + r * Math.cos(rad(a0)), y0 = cy + r * Math.sin(rad(a0));
      const x1 = cx + r * Math.cos(rad(a1)), y1 = cy + r * Math.sin(rad(a1));
      return s("g", { class: `nl-half ${cls}` }, s("path", {
        d: `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`,
        fill: "none", stroke: "var(--pd-path)", "stroke-width": 9, "stroke-linecap": "round", "marker-end": url("tip"),
      }));
    };

    const art = s("svg", {
      class: "nl-art", viewBox: "0 0 1680 610", role: "img", "data-cr-chart": "",
      "aria-label": "Figure 1 of the paper redrawn and read backwards: a coral lock-in corridor on the right, a self-reinforcing loop over the narrowing formation phase, and the trigger at the critical juncture on the left.",
    },
      s("defs", {},
        s("marker", { id: uid("tip"), viewBox: "0 0 10 10", refX: 5, refY: 5, markerWidth: 3.4, markerHeight: 3.4, orient: "auto" },
          s("path", { d: "M0 0 L10 5 0 10 Z", fill: "var(--pd-path)" })),
        s("marker", { id: uid("blk"), viewBox: "0 0 10 10", refX: 5, refY: 5, markerWidth: 4, markerHeight: 4, orient: "auto" },
          s("path", { d: "M5 0 V10", stroke: "var(--pd-lock)", "stroke-width": 3 })),
        s("radialGradient", { id: uid("glow") },
          s("stop", { offset: 0, "stop-color": "var(--pd-option)", "stop-opacity": .55 }),
          s("stop", { offset: 1, "stop-color": "var(--pd-option)", "stop-opacity": 0 }))),
      s("path", { d: "M30 566 H1650", stroke: "var(--pd-rule)", "stroke-width": 3, "marker-end": "" }),
      s("path", { d: "M1636 558 L1652 566 1636 574", fill: "none", stroke: "var(--pd-rule)", "stroke-width": 3 }),
      m(1662, 572, "t", 22, "mut"),
      m(30, 600, "SCOPE OF ACTION ↕ · TIME →", 18, "mut"),
      s("path", { d: "M480 46 V566 M1100 46 V566", stroke: "var(--pd-rule)", "stroke-width": 2, "stroke-dasharray": "6 8" }),
      m(480, 598, "CRITICAL JUNCTURE", 19, "mut", { "text-anchor": "middle" }),
      m(1100, 598, "LOCK-IN", 19, "mut", { "text-anchor": "middle" }),
      m(250, 30, "PHASE I · PREFORMATION", 20, "mut", { "text-anchor": "middle" }),
      m(790, 30, "PHASE II · FORMATION", 20, "mut", { "text-anchor": "middle" }),
      m(1370, 30, "PHASE III · LOCK-IN", 20, "lck", { "text-anchor": "middle" }),
      s("path", { d: bandD, fill: "var(--pd-panel-2)", opacity: .9 }),
      s("g", { class: "nl-head", "aria-hidden": "true" },
        s("rect", { x: -150, y: 46, width: 300, height: 520, fill: "var(--pd-blue)", opacity: .11 }),
        s("rect", { x: -150, y: 46, width: 300, height: 6, fill: "var(--pd-blue)" }),
        s("path", { d: "M-150 49 L-128 38 V60 Z", fill: "var(--pd-blue)" })),
      s("g", { class: "nl-region nl-p1" }, ...p1Stars),
      s("g", { class: "nl-region nl-p2" }, ...p2Stars,
        s("path", { class: "nl-emerge", d: pathD, fill: "none", stroke: "var(--pd-path)", "stroke-width": 6, "stroke-dasharray": "2 12", "stroke-linecap": "round" })),
      s("g", { class: "nl-region nl-p3" },
        s("rect", { x: 1100, y: 290, width: 540, height: 72, rx: 8, fill: "var(--pd-lock)", opacity: .22 }),
        s("path", { d: "M1100 290 H1640 M1100 362 H1640", stroke: "var(--pd-lock)", "stroke-width": 4 }),
        s("path", { d: "M1100 326 H1640", stroke: "var(--pd-path)", "stroke-width": 6 }),
        ...lockStars,
        s("circle", { cx: 1430, cy: 150, r: 70, fill: url("glow") }),
        star(1430, 150, 30, "var(--pd-option)", 6),
        s("path", { d: "M1430 284 V196", stroke: "var(--pd-lock)", "stroke-width": 4, "stroke-dasharray": "8 8", "marker-end": url("blk") }),
        m(1475, 128, "SUPERIOR", 21, "opt"),
        m(1475, 156, "ALTERNATIVE", 21, "opt"),
        t(1475, 186, "out of reach", 22, "mut"),
        s("g", { class: "nl-card nl-c1" },
          m(1120, 420, "① LOCK-IN", 28, "lck", { "font-weight": 800 }),
          s("g", { class: "nl-c1-body" },
            t(1120, 458, "A rigid pattern persists while", 25),
            t(1120, 490, "a better option can't be pursued", 25)),
          s("g", { class: "nl-stuck" },
            t(1120, 458, "Still stuck: inertia? sunk cost?", 25, "lck"),
            t(1120, 490, "Real, but not a path.", 25)))),
      s("circle", { class: "nl-empty", cx: 800, cy: 320, r: 150, fill: "none", stroke: "var(--pd-lock)", "stroke-width": 5, "stroke-dasharray": "14 16" }),
      s("g", { class: "nl-loop" },
        s("g", { class: "nl-spin" },
          loopArc(-80, 80, "nl-half-a"),
          loopArc(100, 260, "nl-half-b")),
        s("circle", { cx: 800, cy: 320, r: 104, fill: "var(--pd-bg)", opacity: .86 }),
        s("g", { class: "nl-found" },
          m(800, 302, "SELF-", 23, "amb", { "text-anchor": "middle" }),
          m(800, 330, "REINFORCING", 23, "amb", { "text-anchor": "middle" }),
          m(800, 358, "LOOP", 23, "amb", { "text-anchor": "middle" }))),
      s("g", { class: "nl-card nl-c2" },
        s("rect", { x: 610, y: 70, width: 380, height: 48, rx: 10, fill: "var(--pd-bg)", stroke: "var(--pd-path)", "stroke-width": 2 }),
        m(800, 103, "② LOOP · which one?", 25, "amb", { "text-anchor": "middle", "font-weight": 800 }),
        s("rect", { x: 540, y: 496, width: 520, height: 50, rx: 10, fill: "var(--pd-bg)" }),
        t(800, 520, "coordination · complementarity", 22, "", { "text-anchor": "middle" }),
        t(800, 544, "learning · adaptive expectations", 22, "", { "text-anchor": "middle" })),
      s("path", { class: "nl-trail", d: trailD, pathLength: 1, fill: "none", stroke: "var(--pd-path)", "stroke-width": 7, "stroke-linecap": "round", "data-cr-chart-mark": "" }),
      s("g", { class: "nl-pulse" },
        s("circle", { class: "ring", cx: 480, cy: 320, r: 26, fill: "none", stroke: "var(--pd-path)", "stroke-width": 5 }),
        s("circle", { cx: 480, cy: 320, r: 13, fill: "var(--pd-path)" })),
      s("g", { class: "nl-card nl-c3" },
        s("rect", { x: 60, y: 392, width: 392, height: 142, rx: 12, fill: "var(--pd-bg)", stroke: "var(--pd-path)", "stroke-width": 2 }),
        m(82, 430, "③ TRIGGER", 28, "amb", { "font-weight": 800 }),
        t(82, 466, "Find the event and the juncture", 24),
        t(82, 496, "where the loop first turned:", 24),
        t(82, 524, "chronologies, time series", 24, "mut")),
      s("g", { class: "nl-reject" },
        m(800, 262, "NO LOOP FOUND", 24, "lck", { "text-anchor": "middle" }),
        s("rect", { x: 676, y: 286, width: 248, height: 104, rx: 10, fill: "var(--pd-lock)" }),
        m(800, 330, "PATH CLAIM", 32, "", { "text-anchor": "middle", "font-weight": 850, style: "fill: var(--pd-bg)" }),
        m(800, 372, "REJECTED", 32, "", { "text-anchor": "middle", "font-weight": 850, style: "fill: var(--pd-bg)" })));

    const verdict = h("div", { class: "nl-verdict", "aria-live": "off" },
      h("p", { class: "nl-v0" }, h("b", {}, "TEST ①"), "Start at the end: show the pattern persists and a superior alternative it cannot pursue. That only ", h("em", {}, "asserts"), " a path."),
      h("p", { class: "nl-v1" }, h("b", {}, "TEST ②"), "The decisive one: name the self-reinforcing mechanism at work, the use that makes more use pay."),
      h("p", { class: "nl-v2" }, h("b", {}, "TEST ③"), "Trace back to the trigger and the critical juncture where that loop began. That takes longitudinal data, not a snapshot."),
      h("p", { class: "nl-v3" }, h("b", {}, "NO LOOP?"), "“The presumption of an existing organizational path cannot be substantiated and has to be rejected.” So ask: where is the loop?"));

    const stage = h("div", { class: "nl-stage" }, art, verdict);
    const el = frame("Test any “we’re path dependent” claim", "No loop, no path.",
      "A stuck practice is path dependent only if a self-reinforcing loop is at work. To test it, read Figure 1 backwards.", stage,
      h("span", {}, "Sydow, Schreyögg & Koch (2009) · the test, a rough guideline: PDF p. 16 · Figure 1 redrawn: p. 4"));
    el.classList.add("pd-nl");

    const descriptions = [
      "Test one: the coral lock-in corridor on the right persists while a superior teal alternative above it stays out of reach. That alone only asserts a path.",
      "The reading head moves back to the formation phase and an amber self-reinforcing loop spins over it. Test two: name the mechanism at work: coordination, complementarity, learning or adaptive expectations.",
      "The head moves back to the critical juncture; the amber path traces from the lock-in to the trigger, which pulses. Test three: find the triggering event, using longitudinal data.",
      "Suppose test two finds no loop: the loop splits apart and fades, the traced path disappears and a stamp reads Path claim rejected. The practice is still stuck, but it is not path dependence.",
    ];
    return {
      el, group: "finale",
      notes: "What: The paper's research test reverses Figure 1: prove lock-in with a superior alternative, find the self-reinforcing loop, then trace the trigger.\nWhy: Without a loop at work, the authors say the path presumption has to be rejected; that turns the hook's buzzword into a test.\nWhen: Close the talk here; leave the last frame up while asking the room where their loop is.",
      ...stepper(3, {
        el,
        describe: descriptions.slice(1),
        onStep(i) {
          el.dataset.beat = String(i);
          art.setAttribute("aria-label", descriptions[i]);
        },
      }),
    };
  },
});
