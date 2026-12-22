window.CracktroDeck.slide({
  id: "four-loops",
  scope: true,
  css: `
    .fl-root .pd-stage { display: grid; grid-template-rows: minmax(0, 1fr) auto; gap: 16px; }
    .fl-grid { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 16px 22px; min-height: 0; }
    .fl-card { display: grid; grid-template-columns: 330px 1fr; grid-template-rows: auto 1fr; column-gap: 16px; padding: 10px 20px 10px 8px; border-radius: 16px;
      background: var(--pd-panel); border: 2px solid var(--pd-rule); min-height: 0; transition: border-color .45s ease; }
    .fl-card > * { transition: opacity .5s ease, transform .5s ease; }
    .fl-card h3 { grid-column: 2; margin: 6px 0 8px; font: 800 30px/1.05 var(--display); letter-spacing: -.02em; white-space: nowrap; }
    .fl-card h3 .fl-n { font: 700 19px/1 var(--mono); color: var(--pd-muted); margin-right: 10px; vertical-align: 6px; }
    .fl-card > svg { grid-column: 1; grid-row: 1 / 3; display: block; width: 100%; height: 100%; min-height: 0; }
    .fl-text { grid-column: 2; display: grid; align-content: start; gap: 10px; }
    .fl-text p { margin: 0; }
    .fl-mech { font-size: 22px; line-height: 1.22; }
    .fl-chain { font: 650 18px/1.3 var(--mono); color: var(--pd-path); }
    .fl-ring-road { fill: none; stroke: var(--pd-panel-2); stroke-width: 44; }
    .fl-fb { fill: none; stroke: var(--pd-path); stroke-width: 3.5; stroke-linecap: round; }
    .fl-orbit { transform-box: view-box; transform-origin: 200px 100px; }
    .fl-rep { transform-box: view-box; transform-origin: 330px 148px; }
    .fl-card:not([data-on]) { background: transparent; border-style: dashed; }
    .fl-card:not([data-on]) > * { opacity: 0; transform: translateY(12px); visibility: hidden; }
    .fl-card[data-now] { border-color: var(--pd-path); }
    .fl-lbl { fill: var(--pd-muted); font: 600 18px/1 var(--mono); }
    .fl-lbl.fl-ink { fill: var(--pd-ink); }
    .fl-lbl.fl-amb { fill: var(--pd-path); }
    .fl-lbl.fl-teal { fill: var(--pd-option); }
    .fl-lbl.fl-bad { fill: var(--pd-lock); }
    .fl-road { fill: var(--pd-panel-2); }
    .fl-mid { stroke: var(--pd-muted); stroke-width: 3; stroke-dasharray: 16 12; }
    .fl-car { transform-box: fill-box; }
    .fl-car.fl-amb rect { fill: var(--pd-path); }
    .fl-car.fl-teal rect { fill: var(--pd-option); }
    .fl-car .fl-win { fill: var(--pd-bg) !important; opacity: .55; }
    .fl-gear { stroke: var(--pd-bg); stroke-width: 2; transform-box: fill-box; transform-origin: center; }
    .fl-gear.fl-amb { fill: var(--pd-path); }
    .fl-gear.fl-teal { fill: none; stroke: var(--pd-option); stroke-width: 3; stroke-dasharray: 6 5; }
    .fl-hole { fill: var(--pd-panel); }
    .fl-axis { stroke: var(--pd-rule); stroke-width: 2; fill: none; }
    .fl-curve { fill: none; stroke: var(--pd-path); stroke-width: 6; stroke-linecap: round; }
    .fl-track { fill: none; stroke: var(--pd-rule); stroke-width: 5; stroke-linecap: round; }
    .fl-gap { stroke: var(--pd-lock); stroke-width: 3; fill: none; transform-box: fill-box; transform-origin: bottom; }
    .fl-dot-a { fill: var(--pd-path); }
    .fl-dot-t { fill: var(--pd-option); }
    .fl-x { stroke: var(--pd-lock); stroke-width: 5; stroke-linecap: round; }
    .fl-root.active .fl-card[data-on] .fl-orbit { animation: fl-ccw 5s linear 2 both; }
    .fl-root.active .fl-card[data-on] .fl-rep { animation: fl-ccw 1.2s linear 2.2s 3 both; }
    .fl-root.active .fl-card[data-on] .fl-late { animation: fl-in .5s ease both; animation-delay: var(--d, 2.6s); }
    .fl-root.active .fl-card[data-on] .fl-spin-cw { animation: fl-cw 6s linear 2 both; }
    .fl-root.active .fl-card[data-on] .fl-spin-ccw { animation: fl-ccw 4.5s linear 2.667 both; }
    .fl-root.active .fl-card[data-on] .fl-probe { animation: fl-probe 1.6s ease-in-out 1.2s 2 both; }
    .fl-root.active .fl-card[data-on] .fl-draw { stroke-dasharray: 1; animation: fl-draw var(--t, 2.4s) ease-in-out both; }
    .fl-root.active .fl-card[data-on] .fl-gap { animation: fl-grow .7s ease 2.4s both; }
    @keyframes fl-in { from { opacity: 0; } }
    @keyframes fl-cw { to { transform: rotate(360deg); } }
    @keyframes fl-ccw { to { transform: rotate(-360deg); } }
    @keyframes fl-probe { 50% { transform: translateX(-26px); } }
    @keyframes fl-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes fl-grow { from { transform: scaleY(0); } }
    .fl-context { display: grid; grid-template-columns: auto 1fr; gap: 26px; align-items: center; padding: 8px 24px;
      border: 2px dashed var(--pd-imprint); border-radius: 16px; background: color-mix(in srgb, var(--pd-imprint) 12%, transparent);
      transition: opacity .45s ease, transform .45s ease; }
    .fl-root:not([data-step="4"]) .fl-context { opacity: 0; transform: translateY(16px); visibility: hidden; }
    .fl-context svg { width: 70px; height: 54px; }
    .fl-context p { margin: 0; font-size: 26px; line-height: 1.25; }
    .fl-context b { color: var(--pd-imprint); font-weight: 800; }
    html.motion-off .fl-root *, .fl-root.cr-still * { animation-duration: 0s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; transition-duration: 0s !important; }
    @media (prefers-reduced-motion: reduce) { .fl-root * { animation-duration: 0s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; transition-duration: 0s !important; } }
  `,
  build({ h, s, stepper, uid, url, frame }) {
    const svg = (label, ...kids) => s("svg", { viewBox: "0 0 400 206", preserveAspectRatio: "xMidYMid meet", role: "img", "aria-label": label },
      s("defs", {}, s("marker", { id: uid("fltip"), viewBox: "0 0 10 10", refX: 6, refY: 5, markerWidth: 14, markerHeight: 14, orient: "auto", markerUnits: "userSpaceOnUse" },
        s("path", { d: "M0 0 L10 5 L0 10 Z", fill: "var(--pd-path)" }))), ...kids);
    const t = (x, y, str, cls = "", anchor = "start", extra = {}) => s("text", { x, y, class: `fl-lbl ${cls}`, "text-anchor": anchor, ...extra }, str);

    const RC = [200, 100];
    const car = (r, deg, cls, dir = 1) => {
      const a = deg * Math.PI / 180, x = RC[0] + r * Math.cos(a), y = RC[1] + r * Math.sin(a);
      const rot = Math.atan2(-Math.cos(a) * dir, Math.sin(a) * dir) * 180 / Math.PI;
      return s("g", { class: `fl-car ${cls}`, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)})` },
        s("rect", { x: -13, y: -7, width: 26, height: 14, rx: 4 }),
        s("rect", { class: "fl-win", x: 3, y: -4, width: 7, height: 8, rx: 2 }));
    };
    const coordination = svg("Coordination as a roundabout: amber cars circle the ring together, all keeping right; a lone teal car drives the wrong way and gets a red cross. Every driver who keeps right makes keeping right safer.",
      s("circle", { class: "fl-ring-road", cx: RC[0], cy: RC[1], r: 74 }),
      s("circle", { class: "fl-mid", cx: RC[0], cy: RC[1], r: 74, fill: "none" }),
      s("g", { class: "fl-orbit" }, ...[0, 45, 90, 135, 180, 225, 270, 315].map(d => car(84, d, "fl-amb"))),
      car(64, 300, "fl-teal", -1),
      s("g", { class: "fl-late", style: "--d:2.4s" }, s("path", { class: "fl-x", d: "M244 22 l16 16 M260 22 l-16 16" })),
      t(200, 98, "keep", "fl-amb", "middle", { style: "font-size:20px" }), t(200, 120, "right", "fl-amb", "middle", { style: "font-size:20px" }),
      t(4, 60, "more"), t(4, 82, "keep"), t(4, 104, "right"),
      t(396, 60, "safer", "", "end"), t(396, 82, "to keep", "", "end"), t(396, 104, "right", "", "end"),
      t(396, 170, "wrong way", "fl-bad", "end"), t(396, 192, "pays", "fl-bad", "end"));

    const gear = (cx, cy, pr, n, cls, phase = 0, spin = "") => {
      const step = 2 * Math.PI / n, ro = pr + 8, ri = pr - 8, pts = [];
      for (let i = 0; i < n; i++) {
        const a = i * step;
        pts.push([ri, a], [ro, a + .25 * step], [ro, a + .5 * step], [ri, a + .75 * step]);
      }
      const d = pts.map(([r, a], i) => `${i ? "L" : "M"}${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`).join(" ") + "Z";
      return s("g", { transform: `rotate(${phase} ${cx} ${cy})` },
        s("g", { class: spin }, s("path", { class: `fl-gear ${cls}`, d })));
    };
    const complementarity = svg("Complementarity: two amber gears labelled R and D and marketing mesh and turn together; a teal gear with a different tooth pitch probes the pair and cannot mesh. The pair earns more together than apart.",
      gear(104, 102, 48, 12, "fl-amb", -11.25, "fl-spin-cw"),
      gear(188, 102, 36, 9, "fl-amb", 145, "fl-spin-ccw"),
      t(104, 108, "R&D", "fl-ink", "middle", { style: "fill:var(--pd-bg);font-weight:800;font-size:19px" }),
      t(188, 107, "mktg", "fl-ink", "middle", { style: "fill:var(--pd-bg);font-weight:800;font-size:15px" }),
      s("path", { class: "fl-fb", d: "M96 40 Q146 2 192 52", "marker-end": url("fltip") }),
      s("path", { class: "fl-fb", d: "M196 154 Q150 200 100 164", "marker-end": url("fltip") }),
      t(146, 30, "+", "fl-amb", "middle", { style: "font-size:22px;font-weight:800" }),
      t(146, 192, "+", "fl-amb", "middle", { style: "font-size:22px;font-weight:800" }),
      s("g", { class: "fl-probe" }, gear(322, 92, 30, 15, "fl-teal")),
      t(322, 150, "new practice", "fl-teal", "middle"),
      s("g", { class: "fl-late", style: "--d:4.4s" }, s("path", { class: "fl-x", d: "M252 74 l16 16 M268 74 l-16 16" })),
      t(300, 194, "K(x+y) > K(x)+K(y)", "fl-amb", "middle"));

    const learning = svg("Learning: a unit-cost curve falls with each repetition of the routine; a teal dot marks where any new option starts, at the top; a coral bracket shows the start-over gap.",
      s("path", { class: "fl-axis", d: "M44 10 V160 H386" }),
      t(30, 86, "unit cost", "", "middle", { transform: "rotate(-90 30 86)" }),
      t(290, 180, "time →", "", "end"),
      s("path", { class: "fl-curve fl-draw", pathLength: 1, d: "M58 24 C110 110 200 142 330 148" }),
      s("circle", { class: "fl-dot-a fl-late", style: "--d:2.2s", cx: 330, cy: 148, r: 9 }),
      s("g", { class: "fl-late", style: "--d:2.2s" }, s("g", { class: "fl-rep" }, s("path", { class: "fl-fb", d: "M350 148 A20 20 0 1 1 344 134", "marker-end": url("fltip") }))),
      t(330, 116, "repeat", "fl-amb fl-late", "middle", { style: "--d:2.2s" }),
      s("circle", { class: "fl-dot-t", cx: 58, cy: 24, r: 9 }),
      t(76, 30, "any new option starts here", "fl-teal"),
      s("path", { class: "fl-gap", d: "M356 26 H366 V146 H356" }),
      t(348, 62, "start", "fl-bad fl-late", "end", { style: "--d:2.8s" }),
      t(348, 82, "over", "fl-bad fl-late", "end", { style: "--d:2.8s" }),
      t(214, 202, "exploitation drives out exploration", "", "middle"));

    const spiral = (cx, cy, r0, r1, turns) => {
      const n = 160, pts = [];
      for (let i = 0; i <= n; i++) {
        const f = i / n, a = -Math.PI / 2 + f * turns * 2 * Math.PI, r = r0 + (r1 - r0) * f;
        pts.push(`${i ? "L" : "M"}${(cx + 1.5 * r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`);
      }
      return pts.join(" ");
    };
    const sp = spiral(200, 103, 74, 9, 2.6);
    const expectations = svg("Adaptive expectations: McGregor's Theory X spiral. Assume shirking, tighten control, staff go passive, and managers say see, which deepens the assumption; an amber line traces the spiral inward until it locks at the centre.",
      s("path", { class: "fl-track", d: sp }),
      s("path", { class: "fl-curve fl-draw", style: "--t:3.4s", pathLength: 1, d: sp }),
      s("circle", { class: "fl-dot-a fl-late", style: "--d:3.3s", cx: 200, cy: 103, r: 8 }),
      t(200, 20, "assume shirking", "fl-ink", "middle"),
      t(320, 108, "control", "fl-ink"),
      t(200, 200, "staff go passive", "fl-ink", "middle"),
      t(80, 108, "“see?”", "fl-ink", "end"),
      t(396, 34, "Theory X", "fl-amb", "end"));

    const loops = [
      { name: "Coordination", art: coordination, mech: "The more who follow a rule, the cheaper everyone’s interaction.", chain: "more drivers → safer → more drivers" },
      { name: "Complementarity", art: complementarity, mech: "Interlocking practices earn a joint surplus; a lone change misfits.", chain: "fit → joint surplus → tighter fit" },
      { name: "Learning", art: learning, mech: "Each repetition makes the routine cheaper; an alternative starts over.", chain: "repeat → cheaper → repeat" },
      { name: "Adaptive expectations", art: expectations, mech: "People adopt what they expect others to adopt, and are proved right.", chain: "expect → adopt → confirmed → expect" },
    ];
    const cards = loops.map((L, i) => h("div", { class: "fl-card", "data-loop": i },
      h("h3", {}, h("span", { class: "fl-n" }, `0${i + 1}`), L.name),
      L.art,
      h("div", { class: "fl-text" },
        h("p", { class: "fl-mech" }, L.mech),
        h("p", { class: "fl-chain" }, "↻ ", L.chain))));
    const context = h("div", { class: "fl-context" },
      s("svg", { viewBox: "0 0 92 72", "aria-hidden": "true" },
        s("path", { d: "M20 52 A26 26 0 1 1 72 52", fill: "none", stroke: "var(--pd-imprint)", "stroke-width": 6, "stroke-linecap": "round", "stroke-dasharray": "10 9" })),
      h("p", {}, h("b", {}, "Not a fifth loop: "), "ambiguity, complexity and power are ",
        h("b", {}, "enhancing contexts"), ", neither necessary nor sufficient for a path."));
    const stage = h("div", { style: "display:contents" }, h("div", { class: "fl-grid" }, cards), context);
    const el = frame("Self-reinforcing mechanisms · PDF pp. 10–13", "Four loops turn a choice into a path",
      "More use makes a practice more attractive, so fewer options stay alive.",
      stage,
      h("span", {}, "Sydow, Schreyögg & Koch (2009) · mechanisms PDF pp. 10–13 · context PDF p. 13 · software echoes: our analogies"));
    el.classList.add("fl-root");
    const describe = [
      "Complementarity: the R and D and marketing gears mesh and turn, with feedback arrows circling them; a teal gear with a different pitch probes and cannot mesh.",
      "Learning: the unit-cost curve falls with repetition and a repeat loop spins at the incumbent; any new option starts at the top, and a coral bracket marks the start-over gap.",
      "Adaptive expectations: the Theory X spiral traces inward from assume shirking to control, passivity and see, until it locks at the centre.",
      "Enhancing contexts appear as an open, dashed arc: ambiguity, complexity and power make paths likelier but are not loops and are neither necessary nor sufficient.",
    ];
    return {
      el, group: "loops",
      notes: "What: Four self-reinforcing loops, each drawn as its own machine: a roundabout where everyone keeps right, meshing gears, a falling cost curve, the Theory X spiral.\nWhy: A path claim needs a named loop; context like ambiguity or power is not one.\nWhen: Step once per loop and tell the paper's example: right-hand traffic, R&D with marketing, March on exploitation, McGregor's Theory X. Then reveal the context strip and ask which loop runs their stuck practice.\nSoftware echoes (our analogies): one shared deploy routine where a new tool reopens every hand-off; a monolith, release train and on-call rota that fit, so swapping one jars the rest; the next feature is always cheapest in the stack you know; everyone's moving to X, so every team moves to X.",
      ...stepper(4, {
        el,
        describe,
        onStep(i) {
          cards.forEach((c, k) => {
            if (k <= Math.min(i, 3)) c.dataset.on = ""; else delete c.dataset.on;
            if (k === Math.min(i, 3) && i < 4) c.dataset.now = ""; else delete c.dataset.now;
          });
        },
      }),
    };
  },
});
